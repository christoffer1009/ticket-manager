<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

class TicketChanged implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets;

    public function __construct(
        public readonly int $ticketId,
        public readonly string $ticketTitle,
        public readonly int $requesterId,
        public readonly string $changeType,
        public readonly string $summary,
        public readonly int $actorId,
        public readonly string $actorName,
    ) {}

    /**
     * @return list<PrivateChannel>
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('staff.tickets'),
            new PrivateChannel("client.{$this->requesterId}.tickets"),
            new PrivateChannel("tickets.{$this->ticketId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'ticket.changed';
    }

    /**
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'ticket_id' => $this->ticketId,
            'title' => $this->ticketTitle,
            'change_type' => $this->changeType,
            'summary' => $this->summary,
            'actor_id' => $this->actorId,
            'actor_name' => $this->actorName,
            'occurred_at' => now()->toIso8601String(),
        ];
    }
}
