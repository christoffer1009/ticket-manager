<?php

use App\Enums\TicketActivityAction;
use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\User;
use App\Notifications\TicketUpdatedNotification;
use Illuminate\Support\Facades\Notification;

test('creating a ticket initializes open status, SLA deadline, and created audit entry', function () {
    $client = User::factory()->client()->create();

    $this->actingAs($client)
        ->post(route('tickets.store'), [
            'title' => 'Production API returning 502',
            'description' => 'Gateway errors observed on /v1/checkout since 09:00 UTC.',
            'priority' => TicketPriority::Critical->value,
            'category' => TicketCategory::Infrastructure->value,
            // Maliciously attempt to inject closed_at on store.
            'closed_at' => now()->toDateTimeString(),
        ])
        ->assertRedirect();

    $ticket = Ticket::firstOrFail();

    expect($ticket->status)->toBe(TicketStatus::Open)
        ->and($ticket->closed_at)->toBeNull()
        ->and($ticket->sla_due_at)->not->toBeNull()
        ->and((int) round($ticket->created_at->diffInHours($ticket->sla_due_at)))->toBe(4)
        ->and($ticket->activities()->where('action', TicketActivityAction::Created)->exists())->toBeTrue();
});

test('updating a ticket without changing status works cleanly and keeps closed_at null (regression for 2024 undefined $closedAt)', function () {
    $admin = User::factory()->admin()->create();
    $ticket = Ticket::factory()->create(['status' => TicketStatus::Open, 'closed_at' => null]);

    $this->actingAs($admin)
        ->put(route('tickets.update', $ticket), [
            'title' => 'Refined ticket title',
            'description' => 'Updated details without changing workflow status.',
            'status' => TicketStatus::Open->value,
            'priority' => TicketPriority::High->value,
            'category' => TicketCategory::Bug->value,
        ])
        ->assertRedirect();

    $ticket->refresh();
    expect($ticket->title)->toBe('Refined ticket title')
        ->and($ticket->status)->toBe(TicketStatus::Open)
        ->and($ticket->closed_at)->toBeNull();
});

test('closing derives closed_at, reopening clears closed_at, and invalid state transitions are rejected', function () {
    Notification::fake();

    $admin = User::factory()->admin()->create();
    $client = User::factory()->client()->create();
    $ticket = Ticket::factory()->for($client, 'requester')->create(['status' => TicketStatus::Open]);

    // Transition Open -> Closed sets closed_at & notifies requester.
    $this->actingAs($admin)
        ->put(route('tickets.update', $ticket), [
            'title' => $ticket->title,
            'description' => $ticket->description,
            'status' => TicketStatus::Closed->value,
            'priority' => $ticket->priority->value,
            'category' => $ticket->category->value,
        ])
        ->assertRedirect();

    $ticket->refresh();
    expect($ticket->status)->toBe(TicketStatus::Closed)
        ->and($ticket->closed_at)->not->toBeNull();

    Notification::assertSentTo($client, TicketUpdatedNotification::class);

    // Invalid transition Closed -> Resolved is rejected by state machine validation.
    $this->actingAs($admin)
        ->put(route('tickets.update', $ticket), [
            'title' => $ticket->title,
            'description' => $ticket->description,
            'status' => TicketStatus::Resolved->value,
            'priority' => $ticket->priority->value,
            'category' => $ticket->category->value,
        ])
        ->assertSessionHasErrors('status');

    // Valid transition Closed -> Open clears closed_at.
    $this->actingAs($admin)
        ->put(route('tickets.update', $ticket), [
            'title' => $ticket->title,
            'description' => $ticket->description,
            'status' => TicketStatus::Open->value,
            'priority' => $ticket->priority->value,
            'category' => $ticket->category->value,
        ])
        ->assertRedirect();

    expect($ticket->refresh()->status)->toBe(TicketStatus::Open)
        ->and($ticket->closed_at)->toBeNull();
});
