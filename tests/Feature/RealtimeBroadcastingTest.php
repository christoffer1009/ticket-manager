<?php

use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Events\CommentPosted;
use App\Events\TicketChanged;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Event;

describe('Real-Time Broadcasting (Laravel Reverb) & RBAC Channel Isolation', function () {
    test('creating, updating, and deleting a ticket broadcast TicketChanged on staff, requester, and ticket channels', function () {
        Event::fake([TicketChanged::class]);

        $admin = User::factory()->admin()->create();
        $client = User::factory()->client()->create();

        // Create
        $this->actingAs($client)
            ->post(route('tickets.store'), [
                'title' => 'Realtime queue check',
                'description' => 'Verifying ticket creation broadcasts to Reverb channels.',
                'priority' => TicketPriority::High->value,
                'category' => TicketCategory::Bug->value,
            ])
            ->assertRedirect();

        $ticket = Ticket::firstOrFail();

        Event::assertDispatched(TicketChanged::class, function (TicketChanged $event) use ($ticket, $client) {
            $channels = array_map(fn ($ch) => $ch->name, $event->broadcastOn());

            return $event->ticketId === $ticket->id
                && $event->changeType === 'created'
                && $event->actorId === $client->id
                && $channels === [
                    'private-staff.tickets',
                    "private-client.{$client->id}.tickets",
                    "private-tickets.{$ticket->id}",
                ];
        });

        // Update
        $this->actingAs($admin)
            ->put(route('tickets.update', $ticket), [
                'title' => $ticket->title,
                'description' => $ticket->description,
                'status' => TicketStatus::InProgress->value,
                'priority' => $ticket->priority->value,
                'category' => $ticket->category->value,
            ])
            ->assertRedirect();

        Event::assertDispatched(TicketChanged::class, fn (TicketChanged $e) => $e->changeType === 'updated' && $e->actorId === $admin->id);

        // Delete
        $this->actingAs($admin)
            ->delete(route('tickets.destroy', $ticket))
            ->assertRedirect();

        Event::assertDispatched(TicketChanged::class, fn (TicketChanged $e) => $e->changeType === 'deleted' && $e->ticketId === $ticket->id);
    });

    test('public comments broadcast on tickets.{id}, while internal notes broadcast ONLY on tickets.{id}.staff', function () {
        Event::fake([CommentPosted::class]);

        $tech = User::factory()->technician()->create();
        $client = User::factory()->client()->create();
        $ticket = Ticket::factory()->for($client, 'requester')->create();

        // Public reply -> shared ticket channel
        $this->actingAs($tech)
            ->post(route('comments.store', $ticket), [
                'body' => 'Public update for customer',
                'is_internal' => false,
            ])
            ->assertRedirect();

        Event::assertDispatched(CommentPosted::class, function (CommentPosted $event) use ($ticket) {
            $channels = array_map(fn ($ch) => $ch->name, $event->broadcastOn());

            return $event->isInternal === false
                && $channels === ["private-tickets.{$ticket->id}"];
        });

        // Internal note -> staff-only channel (NEVER shared ticket channel)
        $this->actingAs($tech)
            ->post(route('comments.store', $ticket), [
                'body' => 'Confidential staff debugging note',
                'is_internal' => true,
            ])
            ->assertRedirect();

        Event::assertDispatched(CommentPosted::class, function (CommentPosted $event) use ($ticket) {
            $channels = array_map(fn ($ch) => $ch->name, $event->broadcastOn());

            return $event->isInternal === true
                && $channels === ["private-tickets.{$ticket->id}.staff"]
                && ! in_array("private-tickets.{$ticket->id}", $channels, true);
        });
    });

    test('broadcasting channel authorization enforces RBAC boundaries on /broadcasting/auth', function () {
        config()->set('broadcasting.default', 'reverb');
        config()->set('broadcasting.connections.reverb.key', 'test-key');
        config()->set('broadcasting.connections.reverb.secret', 'test-secret');
        config()->set('broadcasting.connections.reverb.app_id', 'test-app');
        Broadcast::purge();
        require base_path('routes/channels.php');

        $admin = User::factory()->admin()->create();
        $tech = User::factory()->technician()->create();
        $owner = User::factory()->client()->create();
        $otherClient = User::factory()->client()->create();
        $ticket = Ticket::factory()->for($owner, 'requester')->create();

        // staff.tickets: staff allowed, client denied
        $this->actingAs($tech)
            ->post('/broadcasting/auth', ['channel_name' => 'private-staff.tickets', 'socket_id' => '1234.5678'])
            ->assertOk();
        $this->actingAs($owner)
            ->post('/broadcasting/auth', ['channel_name' => 'private-staff.tickets', 'socket_id' => '1234.5678'])
            ->assertForbidden();

        // client.{id}.tickets: own client allowed, other client denied
        $this->actingAs($owner)
            ->post('/broadcasting/auth', ['channel_name' => "private-client.{$owner->id}.tickets", 'socket_id' => '1234.5678'])
            ->assertOk();
        $this->actingAs($otherClient)
            ->post('/broadcasting/auth', ['channel_name' => "private-client.{$owner->id}.tickets", 'socket_id' => '1234.5678'])
            ->assertForbidden();

        // tickets.{id}: owner & staff allowed, other client denied
        $this->actingAs($owner)
            ->post('/broadcasting/auth', ['channel_name' => "private-tickets.{$ticket->id}", 'socket_id' => '1234.5678'])
            ->assertOk();
        $this->actingAs($otherClient)
            ->post('/broadcasting/auth', ['channel_name' => "private-tickets.{$ticket->id}", 'socket_id' => '1234.5678'])
            ->assertForbidden();

        // tickets.{id}.staff: staff allowed, EVEN the ticket's own requester client denied
        $this->actingAs($admin)
            ->post('/broadcasting/auth', ['channel_name' => "private-tickets.{$ticket->id}.staff", 'socket_id' => '1234.5678'])
            ->assertOk();
        $this->actingAs($owner)
            ->post('/broadcasting/auth', ['channel_name' => "private-tickets.{$ticket->id}.staff", 'socket_id' => '1234.5678'])
            ->assertForbidden();

        // presence-tickets.{id}.presence: staff allowed with member metadata, clients denied
        $this->actingAs($tech)
            ->post('/broadcasting/auth', ['channel_name' => "presence-tickets.{$ticket->id}.presence", 'socket_id' => '1234.5678'])
            ->assertOk()
            ->assertJsonPath('channel_data', fn (string $json) => str_contains($json, $tech->name));
        $this->actingAs($owner)
            ->post('/broadcasting/auth', ['channel_name' => "presence-tickets.{$ticket->id}.presence", 'socket_id' => '1234.5678'])
            ->assertForbidden();

        // private-users.{id}: owner allowed, other users denied
        $this->actingAs($owner)
            ->post('/broadcasting/auth', ['channel_name' => "private-users.{$owner->id}", 'socket_id' => '1234.5678'])
            ->assertOk();
        $this->actingAs($otherClient)
            ->post('/broadcasting/auth', ['channel_name' => "private-users.{$owner->id}", 'socket_id' => '1234.5678'])
            ->assertForbidden();
    });
});
