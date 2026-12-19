<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

class CommentPosted implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets;

    public function __construct(
        public readonly int $ticketId,
        public readonly string $ticketTitle,
        public readonly int $commentId,
        public readonly bool $isInternal,
        public readonly string $action,
        public readonly int $actorId,
        public readonly string $actorName,
    ) {}

    /**
     * Internal notes broadcast ONLY on the staff-restricted channel so clients never receive them.
     *
     * @return list<PrivateChannel>
     */
    public function broadcastOn(): array
    {
        if ($this->isInternal) {
            return [
                new PrivateChannel("tickets.{$this->ticketId}.staff"),
            ];
        }

        return [
            new PrivateChannel("tickets.{$this->ticketId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'comment.posted';
    }

    /**
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'ticket_id' => $this->ticketId,
            'title' => $this->ticketTitle,
            'comment_id' => $this->commentId,
            'is_internal' => $this->isInternal,
            'action' => $this->action,
            'actor_id' => $this->actorId,
            'actor_name' => $this->actorName,
            'occurred_at' => now()->toIso8601String(),
        ];
    }
}
