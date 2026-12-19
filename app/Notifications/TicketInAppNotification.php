<?php

namespace App\Notifications;

use App\Models\Ticket;
use Illuminate\Notifications\Notification;

class TicketInAppNotification extends Notification
{
    public function __construct(
        public readonly Ticket $ticket,
        public readonly string $summary,
        public readonly string $category = 'ticket_update',
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'ticket_id' => $this->ticket->id,
            'ticket_title' => $this->ticket->title,
            'summary' => $this->summary,
            'category' => $this->category,
            'priority' => $this->ticket->priority->value,
            'status' => $this->ticket->status->value,
            'url' => "/tickets/{$this->ticket->id}",
        ];
    }
}
