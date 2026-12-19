<?php

use App\Models\Comment;
use App\Models\Ticket;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

describe('Comment RBAC & Internal Notes Matrix', function () {
    test('client cannot comment on another client ticket (regression for 2024 CommentPolicy bypass)', function () {
        $owner = User::factory()->client()->create();
        $intruder = User::factory()->client()->create();
        $ticket = Ticket::factory()->for($owner, 'requester')->create();

        $this->actingAs($intruder)
            ->post(route('comments.store', $ticket), ['body' => 'Unauthorized comment'])
            ->assertForbidden();

        expect(Comment::count())->toBe(0);
    });

    test('requester client, technician, and admin can post public comments on a ticket', function (string $role) {
        $owner = User::factory()->client()->create();
        $ticket = Ticket::factory()->for($owner, 'requester')->create();

        $actor = match ($role) {
            'owner' => $owner,
            'technician' => User::factory()->technician()->create(),
            'admin' => User::factory()->admin()->create(),
        };

        $this->actingAs($actor)
            ->post(route('comments.store', $ticket), ['body' => "Reply from {$role}"])
            ->assertRedirect();

        expect($ticket->comments()->count())->toBe(1);
    })->with(['owner', 'technician', 'admin']);

    test('only staff can post and view internal notes', function () {
        $client = User::factory()->client()->create();
        $tech = User::factory()->technician()->create();
        $ticket = Ticket::factory()->for($client, 'requester')->create();

        // Client cannot create an internal note.
        $this->actingAs($client)
            ->post(route('comments.store', $ticket), [
                'body' => 'Trying to spoof internal note',
                'is_internal' => true,
            ])
            ->assertForbidden();

        // Technician creates one internal note and one public reply.
        $this->actingAs($tech)
            ->post(route('comments.store', $ticket), ['body' => 'Secret staff note', 'is_internal' => true])
            ->assertRedirect();
        $this->actingAs($tech)
            ->post(route('comments.store', $ticket), ['body' => 'Public update', 'is_internal' => false])
            ->assertRedirect();

        // Client only sees the public reply and does not see internal_note_added in audit timeline.
        $this->actingAs($client)
            ->get(route('tickets.show', $ticket))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tickets/Show')
                ->has('comments', 1)
                ->where('comments.0.body', 'Public update')
                ->has('activities', 1)
                ->where('activities.0.action', 'commented')
            );

        // Staff sees both comments and both audit timeline entries.
        $this->actingAs($tech)
            ->get(route('tickets.show', $ticket))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tickets/Show')
                ->has('comments', 2)
                ->has('activities', 2)
            );
    });

    test('scoped comment routes reject comment IDs belonging to a different ticket', function () {
        $admin = User::factory()->admin()->create();
        $ticketA = Ticket::factory()->create();
        $ticketB = Ticket::factory()->create();
        $commentOnA = Comment::factory()->for($ticketA)->for($admin, 'author')->create();

        $this->actingAs($admin)
            ->put(route('comments.update', [$ticketB, $commentOnA]), ['body' => 'Cross-ticket edit'])
            ->assertNotFound();

        $this->actingAs($admin)
            ->delete(route('comments.destroy', [$ticketB, $commentOnA]))
            ->assertNotFound();
    });

    test('comment author or admin can edit/delete, other users cannot', function () {
        $author = User::factory()->client()->create();
        $otherTech = User::factory()->technician()->create();
        $admin = User::factory()->admin()->create();
        $ticket = Ticket::factory()->for($author, 'requester')->create();
        $comment = Comment::factory()->for($ticket)->for($author, 'author')->create(['body' => 'Initial']);

        // Other technician cannot edit someone else's comment.
        $this->actingAs($otherTech)
            ->put(route('comments.update', [$ticket, $comment]), ['body' => 'Hijacked'])
            ->assertForbidden();

        // Author can edit their own comment.
        $this->actingAs($author)
            ->put(route('comments.update', [$ticket, $comment]), ['body' => 'Edited by author'])
            ->assertRedirect();
        expect($comment->refresh()->body)->toBe('Edited by author');

        // Admin can delete any comment.
        $this->actingAs($admin)
            ->delete(route('comments.destroy', [$ticket, $comment]))
            ->assertRedirect();
        expect(Comment::find($comment->id))->toBeNull();
    });
});
