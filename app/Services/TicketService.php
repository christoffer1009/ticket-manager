<?php

namespace App\Services;

use App\Enums\TicketActivityAction;
use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Events\CommentPosted;
use App\Events\TicketChanged;
use App\Events\UserNotificationReceived;
use App\Models\Comment;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use App\Notifications\TicketInAppNotification;
use App\Notifications\TicketUpdatedNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;
use Throwable;

class TicketService
{
    /**
     * @param  array{title: string, description: string, priority: string, category: string}  $data
     */
    public function create(User $requester, array $data, ?User $assignee = null): Ticket
    {
        $ticket = DB::transaction(function () use ($requester, $data, $assignee): Ticket {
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
            }

            return $ticket;
        });

        if ($assignee !== null && $assignee->id !== $requester->id) {
            $this->notifyUser($assignee, $ticket, "Ticket #{$ticket->id} was assigned to you.", 'assigned');
        }

        $this->safeDispatch(new TicketChanged(
            ticketId: $ticket->id,
            ticketTitle: $ticket->title,
            requesterId: $ticket->requester_id,
            changeType: 'created',
            summary: "{$requester->name} opened Ticket #{$ticket->id}",
            actorId: $requester->id,
            actorName: $requester->name,
        ));

        return $ticket;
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

        $previousStatus = $ticket->status;
        $previousAssigneeId = $ticket->assignee_id;

        $updated = DB::transaction(function () use ($ticket, $actor, $data, $previousStatus, $previousAssigneeId, $nextStatus, $nextPriority, $nextCategory): Ticket {
            $previousPriority = $ticket->priority;

            // Derive closed_at deterministically from status transitions (never user input).
            $closedAt = $ticket->closed_at;
            if (! $previousStatus->isClosed() && $nextStatus->isClosed()) {
                $closedAt = now();
            } elseif ($previousStatus->isClosed() && ! $nextStatus->isClosed()) {
                $closedAt = null;
            }

            // Recompute SLA deadline if priority changed while ticket is still open/in-progress.
            $slaDueAt = $ticket->sla_due_at;
            $slaBreachedNotifiedAt = $ticket->sla_breached_notified_at;
            if ($previousPriority !== $nextPriority && $nextStatus->isActive()) {
                $slaDueAt = $ticket->created_at->copy()->addHours($nextPriority->slaHours());
                if ($slaDueAt->isFuture()) {
                    $slaBreachedNotifiedAt = null;
                }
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
                'sla_breached_notified_at' => $slaBreachedNotifiedAt,
                'closed_at' => $closedAt,
            ]);

            if ($previousStatus !== $nextStatus) {
                $this->recordActivity($ticket, $actor, TicketActivityAction::StatusChanged, [
                    'from' => $previousStatus->value,
                    'to' => $nextStatus->value,
                ]);
            }

            if ($previousPriority !== $nextPriority) {
                $this->recordActivity($ticket, $actor, TicketActivityAction::PriorityChanged, [
                    'from' => $previousPriority->value,
                    'to' => $nextPriority->value,
                ]);
            }

            if ($previousAssigneeId !== $assigneeId) {
                $this->recordAssignmentActivity($ticket, $actor, $assigneeId);
            }

            if ($detailsChanged) {
                $this->recordActivity($ticket, $actor, TicketActivityAction::Updated);
            }

            return $ticket->refresh();
        });

        if ($previousStatus !== $nextStatus && $updated->requester_id !== $actor->id) {
            $this->notifyUser(
                $updated->requester,
                $updated,
                "Status changed from {$previousStatus->label()} to {$nextStatus->label()}.",
                'status_changed',
            );
        }

        if ($previousAssigneeId !== $updated->assignee_id && $updated->assignee !== null && $updated->assignee->id !== $actor->id) {
            $this->notifyUser(
                $updated->assignee,
                $updated,
                "{$actor->name} assigned Ticket #{$updated->id} to you.",
                'assigned',
            );
        }

        $summary = $previousStatus !== $nextStatus
            ? "{$actor->name} moved Ticket #{$updated->id} to {$nextStatus->label()}"
            : "{$actor->name} updated Ticket #{$updated->id}";

        $this->safeDispatch(new TicketChanged(
            ticketId: $updated->id,
            ticketTitle: $updated->title,
            requesterId: $updated->requester_id,
            changeType: 'updated',
            summary: $summary,
            actorId: $actor->id,
            actorName: $actor->name,
        ));

        return $updated;
    }

    public function assign(Ticket $ticket, User $actor, ?User $assignee): Ticket
    {
        $previousAssigneeId = $ticket->assignee_id;
        $nextAssigneeId = $assignee?->id;

        if ($previousAssigneeId === $nextAssigneeId) {
            return $ticket;
        }

        $updated = DB::transaction(function () use ($ticket, $actor, $nextAssigneeId): Ticket {
            $ticket->update(['assignee_id' => $nextAssigneeId]);
            $this->recordAssignmentActivity($ticket, $actor, $nextAssigneeId);

            return $ticket->refresh();
        });

        if ($assignee !== null && $assignee->id !== $actor->id) {
            $this->notifyUser(
                $assignee,
                $updated,
                "{$actor->name} assigned Ticket #{$updated->id} to you.",
                'assigned',
            );
        }

        $summary = $assignee
            ? "{$actor->name} assigned Ticket #{$updated->id} to {$assignee->name}"
            : "{$actor->name} unassigned Ticket #{$updated->id}";

        $this->safeDispatch(new TicketChanged(
            ticketId: $updated->id,
            ticketTitle: $updated->title,
            requesterId: $updated->requester_id,
            changeType: 'assigned',
            summary: $summary,
            actorId: $actor->id,
            actorName: $actor->name,
        ));

        return $updated;
    }

    public function delete(Ticket $ticket, User $actor): void
    {
        $ticketId = $ticket->id;
        $title = $ticket->title;
        $requesterId = $ticket->requester_id;

        $ticket->delete();

        $this->safeDispatch(new TicketChanged(
            ticketId: $ticketId,
            ticketTitle: $title,
            requesterId: $requesterId,
            changeType: 'deleted',
            summary: "{$actor->name} deleted Ticket #{$ticketId}",
            actorId: $actor->id,
            actorName: $actor->name,
        ));
    }

    public function addComment(Ticket $ticket, User $author, string $body, bool $isInternal = false): Comment
    {
        $comment = DB::transaction(function () use ($ticket, $author, $body, $isInternal): Comment {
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

            return $comment;
        });

        if (! $isInternal && $ticket->requester_id !== $author->id) {
            $this->notifyUser(
                $ticket->requester,
                $ticket,
                "{$author->name} replied to Ticket #{$ticket->id}.",
                'comment',
            );
        }

        if (! $isInternal && $ticket->assignee !== null && $ticket->assignee_id !== $author->id) {
            $this->notifyUser(
                $ticket->assignee,
                $ticket,
                "{$author->name} replied to Ticket #{$ticket->id}.",
                'comment',
            );
        }

        $this->safeDispatch(new CommentPosted(
            ticketId: $ticket->id,
            ticketTitle: $ticket->title,
            commentId: $comment->id,
            isInternal: $isInternal,
            action: 'created',
            actorId: $author->id,
            actorName: $author->name,
        ));

        return $comment;
    }

    public function updateComment(Ticket $ticket, Comment $comment, User $actor, string $body): Comment
    {
        $comment->update(['body' => $body]);

        $this->safeDispatch(new CommentPosted(
            ticketId: $ticket->id,
            ticketTitle: $ticket->title,
            commentId: $comment->id,
            isInternal: $comment->is_internal,
            action: 'updated',
            actorId: $actor->id,
            actorName: $actor->name,
        ));

        return $comment->refresh();
    }

    public function deleteComment(Ticket $ticket, Comment $comment, User $actor): void
    {
        $commentId = $comment->id;
        $isInternal = $comment->is_internal;
        $comment->delete();

        $this->safeDispatch(new CommentPosted(
            ticketId: $ticket->id,
            ticketTitle: $ticket->title,
            commentId: $commentId,
            isInternal: $isInternal,
            action: 'deleted',
            actorId: $actor->id,
            actorName: $actor->name,
        ));
    }

    /**
     * Atomically and idempotently escalates active tickets whose SLA deadline has passed.
     */
    public function escalateBreachedSlas(): int
    {
        $candidates = Ticket::query()
            ->whereIn('status', TicketStatus::activeValues())
            ->where('sla_due_at', '<', now())
            ->whereNull('sla_breached_notified_at')
            ->with('assignee')
            ->get();

        if ($candidates->isEmpty()) {
            return 0;
        }

        $admins = User::query()->where('role', UserRole::Admin->value)->get();
        $escalatedCount = 0;

        foreach ($candidates as $ticket) {
            $claimed = DB::transaction(function () use ($ticket): bool {
                // Atomic conditional update guarantees idempotency even under concurrent schedulers.
                $affected = Ticket::query()
                    ->whereKey($ticket->id)
                    ->whereNull('sla_breached_notified_at')
                    ->update(['sla_breached_notified_at' => now()]);

                if ($affected !== 1) {
                    return false;
                }

                $this->recordActivity($ticket, null, TicketActivityAction::SlaBreached, [
                    'priority' => $ticket->priority->value,
                    'sla_due_at' => $ticket->sla_due_at?->toIso8601String(),
                ]);

                return true;
            });

            if (! $claimed) {
                continue;
            }

            $escalatedCount++;
            $ticket->refresh();

            $recipients = $admins->keyBy('id');
            if ($ticket->assignee !== null) {
                $recipients->put($ticket->assignee->id, $ticket->assignee);
            }

            $summary = "SLA breached on Ticket #{$ticket->id} ({$ticket->priority->label()} priority)";
            foreach ($recipients as $recipient) {
                $this->notifyUser($recipient, $ticket, $summary, 'sla_breached');
            }

            $this->safeDispatch(new TicketChanged(
                ticketId: $ticket->id,
                ticketTitle: $ticket->title,
                requesterId: $ticket->requester_id,
                changeType: 'updated',
                summary: $summary,
                actorId: 0,
                actorName: 'SLA Monitor',
            ));
        }

        return $escalatedCount;
    }

    private function recordAssignmentActivity(Ticket $ticket, User $actor, ?int $assigneeId): void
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
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    private function recordActivity(Ticket $ticket, ?User $actor, TicketActivityAction $action, array $metadata = []): void
    {
        TicketActivity::create([
            'ticket_id' => $ticket->id,
            'actor_id' => $actor?->id,
            'action' => $action,
            'metadata' => $metadata ?: null,
        ]);
    }

    private function notifyUser(User $recipient, Ticket $ticket, string $summary, string $category): void
    {
        // Persist in-app notification immediately so the bell works even without a queue worker.
        $recipient->notifyNow(new TicketInAppNotification($ticket, $summary, $category));

        // Queue email delivery asynchronously using Laravel 13 PHP Attributes (#[Tries], #[Backoff]).
        $recipient->notify(new TicketUpdatedNotification($ticket, $summary));

        // Push lightweight signal to the user's private Reverb notification channel.
        $this->safeDispatch(new UserNotificationReceived(
            userId: $recipient->id,
            ticketId: $ticket->id,
            summary: $summary,
            category: $category,
        ));
    }

    /**
     * Dispatch a broadcast event without letting a temporarily unreachable WebSocket server fail HTTP requests.
     */
    private function safeDispatch(object $event): void
    {
        try {
            event($event);
        } catch (Throwable $exception) {
            Log::warning('Real-time broadcast failed; HTTP mutation succeeded.', [
                'event' => $event::class,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
