<?php

namespace App\Services;

use App\Enums\TicketActivityAction;
use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Comment;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use App\Notifications\TicketUpdatedNotification;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class TicketService
{
    /**
     * @param  array{title: string, description: string, priority: string, category: string}  $data
     */
    public function create(User $requester, array $data, ?User $assignee = null): Ticket
    {
        return DB::transaction(function () use ($requester, $data, $assignee): Ticket {
            $priority = TicketPriority::from($data['priority']);
            $category = TicketCategory::from($data['category']);

            $ticket = Ticket::create([
                'title' => $data['title'],
                'description' => $data['description'],
                'status' => TicketStatus::Open,
                'priority' => $priority,
                'category' => $category,
                'requester_id' => $requester->id,
                'assignee_id' => $assignee?->id,
                'sla_due_at' => now()->addHours($priority->slaHours()),
                'closed_at' => null,
            ]);

            $this->recordActivity($ticket, $requester, TicketActivityAction::Created, [
                'priority' => $priority->value,
                'category' => $category->value,
            ]);

            if ($assignee !== null) {
                $this->recordActivity($ticket, $requester, TicketActivityAction::Assigned, [
                    'assignee_id' => $assignee->id,
                    'assignee_name' => $assignee->name,
                ]);
                $assignee->notify(new TicketUpdatedNotification($ticket, "Ticket #{$ticket->id} was assigned to you."));
            }

            return $ticket;
        });
    }

    /**
     * @param  array{title: string, description: string, status: string, priority: string, category: string, assignee_id?: int|null}  $data
     */
    public function update(Ticket $ticket, User $actor, array $data): Ticket
    {
        $nextStatus = TicketStatus::from($data['status']);
        $nextPriority = TicketPriority::from($data['priority']);
        $nextCategory = TicketCategory::from($data['category']);

        if (! $ticket->status->canTransitionTo($nextStatus)) {
            throw new InvalidArgumentException(
                "Invalid status transition from {$ticket->status->value} to {$nextStatus->value}."
            );
        }

        return DB::transaction(function () use ($ticket, $actor, $data, $nextStatus, $nextPriority, $nextCategory): Ticket {
            $previousStatus = $ticket->status;
            $previousPriority = $ticket->priority;
            $previousAssigneeId = $ticket->assignee_id;

            // Derive closed_at deterministically from status transitions (never user input).
            $closedAt = $ticket->closed_at;
            if (! $previousStatus->isClosed() && $nextStatus->isClosed()) {
                $closedAt = now();
            } elseif ($previousStatus->isClosed() && ! $nextStatus->isClosed()) {
                $closedAt = null;
            }

            // Recompute SLA deadline if priority changed while ticket is still open/in-progress.
            $slaDueAt = $ticket->sla_due_at;
            if ($previousPriority !== $nextPriority && $nextStatus->isActive()) {
                $slaDueAt = $ticket->created_at->copy()->addHours($nextPriority->slaHours());
            }

            $assigneeId = array_key_exists('assignee_id', $data)
                ? ($data['assignee_id'] ? (int) $data['assignee_id'] : null)
                : $previousAssigneeId;

            $detailsChanged = $ticket->title !== $data['title']
                || $ticket->description !== $data['description']
                || $ticket->category !== $nextCategory;

            $ticket->update([
                'title' => $data['title'],
                'description' => $data['description'],
                'status' => $nextStatus,
                'priority' => $nextPriority,
                'category' => $nextCategory,
                'assignee_id' => $assigneeId,
                'sla_due_at' => $slaDueAt,
                'closed_at' => $closedAt,
            ]);

            if ($previousStatus !== $nextStatus) {
                $this->recordActivity($ticket, $actor, TicketActivityAction::StatusChanged, [
                    'from' => $previousStatus->value,
                    'to' => $nextStatus->value,
                ]);
                if ($ticket->requester_id !== $actor->id) {
                    $ticket->requester->notify(
                        new TicketUpdatedNotification($ticket, "Status changed from {$previousStatus->label()} to {$nextStatus->label()}.")
                    );
                }
            }

            if ($previousPriority !== $nextPriority) {
                $this->recordActivity($ticket, $actor, TicketActivityAction::PriorityChanged, [
                    'from' => $previousPriority->value,
                    'to' => $nextPriority->value,
                ]);
            }

            if ($previousAssigneeId !== $assigneeId) {
                $this->recordAssignmentChange($ticket, $actor, $assigneeId);
            }

            if ($detailsChanged) {
                $this->recordActivity($ticket, $actor, TicketActivityAction::Updated);
            }

            return $ticket->refresh();
        });
    }

    public function assign(Ticket $ticket, User $actor, ?User $assignee): Ticket
    {
        return DB::transaction(function () use ($ticket, $actor, $assignee): Ticket {
            $previousAssigneeId = $ticket->assignee_id;
            $nextAssigneeId = $assignee?->id;

            if ($previousAssigneeId === $nextAssigneeId) {
                return $ticket;
            }

            $ticket->update(['assignee_id' => $nextAssigneeId]);
            $this->recordAssignmentChange($ticket, $actor, $nextAssigneeId);

            return $ticket->refresh();
        });
    }

    public function addComment(Ticket $ticket, User $author, string $body, bool $isInternal = false): Comment
    {
        return DB::transaction(function () use ($ticket, $author, $body, $isInternal): Comment {
            $comment = $ticket->comments()->create([
                'author_id' => $author->id,
                'body' => $body,
                'is_internal' => $isInternal,
            ]);

            $this->recordActivity(
                $ticket,
                $author,
                $isInternal ? TicketActivityAction::InternalNoteAdded : TicketActivityAction::Commented,
                ['comment_id' => $comment->id],
            );

            if (! $isInternal && $ticket->requester_id !== $author->id) {
                $ticket->requester->notify(
                    new TicketUpdatedNotification($ticket, "{$author->name} replied to your ticket.")
                );
            }

            return $comment;
        });
    }

    private function recordAssignmentChange(Ticket $ticket, User $actor, ?int $assigneeId): void
    {
        if ($assigneeId === null) {
            $this->recordActivity($ticket, $actor, TicketActivityAction::Unassigned);

            return;
        }

        $assignee = User::find($assigneeId);
        $this->recordActivity($ticket, $actor, TicketActivityAction::Assigned, [
            'assignee_id' => $assigneeId,
            'assignee_name' => $assignee?->name,
        ]);

        if ($assignee !== null && $assignee->id !== $actor->id) {
            $assignee->notify(
                new TicketUpdatedNotification($ticket, "{$actor->name} assigned Ticket #{$ticket->id} to you.")
            );
        }
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    private function recordActivity(Ticket $ticket, User $actor, TicketActivityAction $action, array $metadata = []): void
    {
        TicketActivity::create([
            'ticket_id' => $ticket->id,
            'actor_id' => $actor->id,
            'action' => $action,
            'metadata' => $metadata ?: null,
        ]);
    }
}
