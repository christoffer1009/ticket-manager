<?php

use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Models\Ticket;
use App\Models\User;

function makeRoleUser(UserRole $role): User
{
    return User::factory()->create(['role' => $role]);
}

describe('Ticket RBAC Matrix (Role x Action)', function () {
    test('viewing another client ticket enforces role boundaries', function (UserRole $role, int $expectedStatus) {
        $owner = makeRoleUser(UserRole::Client);
        $actor = makeRoleUser($role);
        $ticket = Ticket::factory()->for($owner, 'requester')->create();

        $this->actingAs($actor)
            ->get(route('tickets.show', $ticket))
            ->assertStatus($expectedStatus);
    })->with([
        'admin can view any ticket' => [UserRole::Admin, 200],
        'technician can view any ticket' => [UserRole::Technician, 200],
        'other client gets 403 (IDOR blocked)' => [UserRole::Client, 403],
    ]);

    test('client can view their own ticket', function () {
        $client = makeRoleUser(UserRole::Client);
        $ticket = Ticket::factory()->for($client, 'requester')->create();

        $this->actingAs($client)
            ->get(route('tickets.show', $ticket))
            ->assertOk();
    });

    test('updating a ticket enforces admin or assigned-technician policy', function (string $scenario, int $expectedStatus) {
        $client = makeRoleUser(UserRole::Client);
        $assignedTech = makeRoleUser(UserRole::Technician);
        $otherTech = makeRoleUser(UserRole::Technician);
        $admin = makeRoleUser(UserRole::Admin);

        $ticket = Ticket::factory()
            ->for($client, 'requester')
            ->assignedTo($assignedTech)
            ->create();

        $actor = match ($scenario) {
            'admin' => $admin,
            'assigned_tech' => $assignedTech,
            'other_tech' => $otherTech,
            'requester_client' => $client,
        };

        $response = $this->actingAs($actor)->put(route('tickets.update', $ticket), [
            'title' => 'Updated ticket title',
            'description' => 'Updated ticket description with enough detail.',
            'status' => TicketStatus::InProgress->value,
            'priority' => TicketPriority::High->value,
            'category' => TicketCategory::Bug->value,
        ]);

        $response->assertStatus($expectedStatus);
    })->with([
        'admin can update any ticket' => ['admin', 302],
        'assigned technician can update' => ['assigned_tech', 302],
        'other technician cannot update' => ['other_tech', 403],
        'requester client cannot update' => ['requester_client', 403],
    ]);

    test('deleting a ticket is strictly admin-only', function (UserRole $role, int $expectedStatus) {
        $actor = makeRoleUser($role);
        $ticket = Ticket::factory()->create();

        $this->actingAs($actor)
            ->delete(route('tickets.destroy', $ticket))
            ->assertStatus($expectedStatus);
    })->with([
        'admin can delete' => [UserRole::Admin, 302],
        'technician gets 403' => [UserRole::Technician, 403],
        'client gets 403' => [UserRole::Client, 403],
    ]);

    test('assign-to-me rules prevent stealing already assigned tickets by technicians', function () {
        $admin = makeRoleUser(UserRole::Admin);
        $tech1 = makeRoleUser(UserRole::Technician);
        $tech2 = makeRoleUser(UserRole::Technician);
        $client = makeRoleUser(UserRole::Client);

        $unassigned = Ticket::factory()->create(['assignee_id' => null]);

        // Client cannot self-assign.
        $this->actingAs($client)
            ->post(route('tickets.assignToMe', $unassigned))
            ->assertForbidden();

        // Technician can claim unassigned ticket.
        $this->actingAs($tech1)
            ->post(route('tickets.assignToMe', $unassigned))
            ->assertRedirect();
        expect($unassigned->refresh()->assignee_id)->toBe($tech1->id);

        // Another technician cannot steal an already assigned ticket.
        $this->actingAs($tech2)
            ->post(route('tickets.assignToMe', $unassigned))
            ->assertForbidden();

        // Admin can still take over assignment.
        $this->actingAs($admin)
            ->post(route('tickets.assignToMe', $unassigned))
            ->assertRedirect();
        expect($unassigned->refresh()->assignee_id)->toBe($admin->id);
    });

    test('assign-to-other is admin-only and rejects non-staff assignees', function () {
        $admin = makeRoleUser(UserRole::Admin);
        $tech = makeRoleUser(UserRole::Technician);
        $client = makeRoleUser(UserRole::Client);
        $ticket = Ticket::factory()->create();

        // Non-admin blocked.
        $this->actingAs($tech)
            ->post(route('tickets.assignToOther', $ticket), ['assignee_id' => $tech->id])
            ->assertForbidden();

        // Admin cannot assign ticket to a client.
        $this->actingAs($admin)
            ->post(route('tickets.assignToOther', $ticket), ['assignee_id' => $client->id])
            ->assertSessionHasErrors('assignee_id');

        // Admin can assign ticket to a technician.
        $this->actingAs($admin)
            ->post(route('tickets.assignToOther', $ticket), ['assignee_id' => $tech->id])
            ->assertRedirect();
        expect($ticket->refresh()->assignee_id)->toBe($tech->id);
    });

    test('reports and user management endpoints are strictly admin-only', function (UserRole $role, int $expectedStatus) {
        $actor = makeRoleUser($role);

        $this->actingAs($actor)->get(route('reports.index'))->assertStatus($expectedStatus);
        $this->actingAs($actor)->get(route('users.index'))->assertStatus($expectedStatus);
    })->with([
        'admin allowed' => [UserRole::Admin, 200],
        'technician forbidden' => [UserRole::Technician, 403],
        'client forbidden' => [UserRole::Client, 403],
    ]);

    test('admin can promote a client to technician but cannot demote themselves', function () {
        $admin = makeRoleUser(UserRole::Admin);
        $client = makeRoleUser(UserRole::Client);

        $this->actingAs($admin)
            ->patch(route('users.updateRole', $client), ['role' => UserRole::Technician->value])
            ->assertRedirect();
        expect($client->refresh()->role)->toBe(UserRole::Technician);

        $this->actingAs($admin)
            ->patch(route('users.updateRole', $admin), ['role' => UserRole::Client->value])
            ->assertForbidden();
        expect($admin->refresh()->role)->toBe(UserRole::Admin);
    });
});
