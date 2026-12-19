<?php

namespace App\Policies;

use App\Models\Comment;
use App\Models\Ticket;
use App\Models\User;

class CommentPolicy
{
    public function create(User $user, Ticket $ticket): bool
    {
        return $user->isStaff() || $ticket->requester_id === $user->id;
    }

    public function createInternal(User $user, Ticket $ticket): bool
    {
        return $user->isStaff();
    }

    public function update(User $user, Comment $comment): bool
    {
        return $user->isAdmin() || $comment->author_id === $user->id;
    }

    public function delete(User $user, Comment $comment): bool
    {
        return $user->isAdmin() || $comment->author_id === $user->id;
    }
}
