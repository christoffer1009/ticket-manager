<?php

use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('staff.tickets', function (User $user): bool {
    return $user->isStaff();
});

Broadcast::channel('client.{userId}.tickets', function (User $user, int $userId): bool {
    return (int) $user->id === $userId;
});

Broadcast::channel('users.{userId}', function (User $user, int $userId): bool {
    return (int) $user->id === $userId;
});

Broadcast::channel('tickets.{ticket}', function (User $user, Ticket $ticket): bool {
    return $user->can('view', $ticket);
});

Broadcast::channel('tickets.{ticket}.staff', function (User $user, Ticket $ticket): bool {
    return $user->isStaff();
});

Broadcast::channel('tickets.{ticket}.presence', function (User $user, Ticket $ticket): array|false {
    if (! $user->isStaff()) {
        return false;
    }

    return [
        'id' => $user->id,
        'name' => $user->name,
        'role' => $user->role->label(),
    ];
});
