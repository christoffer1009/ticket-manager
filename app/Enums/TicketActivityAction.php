<?php

namespace App\Enums;

enum TicketActivityAction: string
{
    case Created = 'created';
    case Updated = 'updated';
    case StatusChanged = 'status_changed';
    case PriorityChanged = 'priority_changed';
    case Assigned = 'assigned';
    case Unassigned = 'unassigned';
    case Commented = 'commented';
    case InternalNoteAdded = 'internal_note_added';
    case SlaBreached = 'sla_breached';

    public function label(): string
    {
        return match ($this) {
            self::Created => 'Ticket created',
            self::Updated => 'Details updated',
            self::StatusChanged => 'Status changed',
            self::PriorityChanged => 'Priority changed',
            self::Assigned => 'Ticket assigned',
            self::Unassigned => 'Ticket unassigned',
            self::Commented => 'Comment added',
            self::InternalNoteAdded => 'Internal note added',
            self::SlaBreached => 'SLA breached',
        };
    }
}
