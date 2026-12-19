<?php

use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('clients only see their own tickets and not_closed filter works for clients', function () {
    $clientA = User::factory()->client()->create();
    $clientB = User::factory()->client()->create();

    Ticket::factory()->for($clientA, 'requester')->create(['title' => 'Open A', 'status' => TicketStatus::Open]);
    Ticket::factory()->for($clientA, 'requester')->closed()->create(['title' => 'Closed A']);
    Ticket::factory()->for($clientB, 'requester')->create(['title' => 'Open B', 'status' => TicketStatus::Open]);

    $this->actingAs($clientA)
        ->get(route('tickets.index', ['status' => 'not_closed']))
        ->assertInertia(fn (Assert $page) => $page
            ->component('Tickets/Index')
            ->has('tickets.data', 1)
            ->where('tickets.data.0.title', 'Open A')
        );
});

test('pagination preserves active filter query strings', function () {
    $admin = User::factory()->admin()->create();
    Ticket::factory()->count(15)->create(['priority' => TicketPriority::Critical]);

    $this->actingAs($admin)
        ->get(route('tickets.index', ['priority' => TicketPriority::Critical->value]))
        ->assertInertia(fn (Assert $page) => $page
            ->component('Tickets/Index')
            ->where('tickets.total', 15)
            ->where('tickets.links.2.url', fn (?string $url) => str_contains((string) $url, 'priority=critical'))
        );
});

test('reports page handles empty database and unassigned closed tickets without crashing', function () {
    $admin = User::factory()->admin()->create();

    // Empty database check.
    $this->actingAs($admin)
        ->get(route('reports.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Reports/Index')
            ->where('kpis.total', 0)
            ->where('kpis.avg_resolution_hours', 0)
            ->has('timeline', 30)
            ->has('top_technicians', 0)
        );

    // Closed ticket with NULL assignee_id (regression for 2024 null dereference crash).
    $tech = User::factory()->technician()->create(['name' => 'Lucas Tech']);
    Ticket::factory()->create([
        'status' => TicketStatus::Closed,
        'assignee_id' => null,
        'closed_at' => now()->subHours(2),
    ]);
    Ticket::factory()->closed($tech)->count(2)->create();

    $this->actingAs($admin)
        ->get(route('reports.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Reports/Index')
            ->where('kpis.total', 3)
            ->where('kpis.closed', 3)
            ->has('top_technicians', 1)
            ->where('top_technicians.0.name', 'Lucas Tech')
            ->where('top_technicians.0.closed_count', 2)
        );
});
