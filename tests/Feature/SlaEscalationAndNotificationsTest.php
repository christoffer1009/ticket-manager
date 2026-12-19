<?php

use App\Enums\TicketActivityAction;
use App\Enums\TicketStatus;
use App\Events\TicketChanged;
use App\Events\UserNotificationReceived;
use App\Models\Ticket;
use App\Models\User;
use App\Notifications\TicketInAppNotification;
use App\Notifications\TicketUpdatedNotification;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;

describe('Idempotent SLA Escalation, In-App Notifications & Request Correlation ID', function () {
    test('tickets:check-sla escalates overdue active tickets once and is strictly idempotent', function () {
        Event::fake([TicketChanged::class, UserNotificationReceived::class]);
        Notification::fake();

        $admin = User::factory()->admin()->create();
        $tech = User::factory()->technician()->create();
        $client = User::factory()->client()->create();

        $overdueActive = Ticket::factory()
            ->for($client, 'requester')
            ->assignedTo($tech)
            ->overdue()
            ->create();

        // Non-overdue active ticket should not be escalated.
        $withinSla = Ticket::factory()
            ->for($client, 'requester')
            ->create(['status' => TicketStatus::Open, 'sla_due_at' => now()->addHours(10)]);

        // Closed ticket with past SLA should not be escalated.
        $closedPastSla = Ticket::factory()
            ->for($client, 'requester')
            ->closed($tech)
            ->create(['sla_due_at' => now()->subDays(2)]);

        // First run escalates exactly 1 ticket.
        $this->artisan('tickets:check-sla')
            ->expectsOutputToContain('Escalated 1 ticket(s).')
            ->assertSuccessful();

        expect($overdueActive->refresh()->sla_breached_notified_at)->not->toBeNull()
            ->and($withinSla->refresh()->sla_breached_notified_at)->toBeNull()
            ->and($closedPastSla->refresh()->sla_breached_notified_at)->toBeNull()
            ->and($overdueActive->activities()->where('action', TicketActivityAction::SlaBreached)->count())->toBe(1);

        Notification::assertSentTo($admin, TicketInAppNotification::class);
        Notification::assertSentTo($tech, TicketInAppNotification::class);
        Notification::assertSentTo($admin, TicketUpdatedNotification::class);
        Notification::assertNotSentTo($client, TicketInAppNotification::class);

        Event::assertDispatched(TicketChanged::class, 1);
        Event::assertDispatched(UserNotificationReceived::class, 2);

        // Second run is strictly idempotent: escalates 0 tickets and writes 0 duplicate activities.
        $this->artisan('tickets:check-sla')
            ->expectsOutputToContain('Escalated 0 ticket(s).')
            ->assertSuccessful();

        expect($overdueActive->activities()->where('action', TicketActivityAction::SlaBreached)->count())->toBe(1);
        Event::assertDispatched(TicketChanged::class, 1);
    });

    test('in-app notification read endpoints enforce ownership and clear unread counts', function () {
        $admin = User::factory()->admin()->create();
        $otherUser = User::factory()->client()->create();
        $ticket = Ticket::factory()->create();

        $admin->notifyNow(new TicketInAppNotification($ticket, 'First alert', 'assigned'));
        $admin->notifyNow(new TicketInAppNotification($ticket, 'Second alert', 'sla_breached'));

        $firstNotification = $admin->notifications()->firstOrFail();

        // Another user cannot mark admin's notification as read (IDOR blocked).
        $this->actingAs($otherUser)
            ->patch(route('notifications.read', $firstNotification))
            ->assertForbidden();

        // Owner marks one notification as read.
        $this->actingAs($admin)
            ->patch(route('notifications.read', $firstNotification))
            ->assertRedirect();

        expect($admin->unreadNotifications()->count())->toBe(1);

        // Owner marks all remaining notifications as read.
        $this->actingAs($admin)
            ->post(route('notifications.readAll'))
            ->assertRedirect();

        expect($admin->unreadNotifications()->count())->toBe(0);
    });

    test('RequestContextMiddleware sets and propagates X-Request-Id correlation header', function () {
        // Generates a UUID when header is absent.
        $generated = $this->get('/health')->assertOk();
        $requestId = $generated->headers->get('X-Request-Id');
        expect($requestId)->toBeString()->not->toBeEmpty();

        // Preserves valid caller-supplied correlation ID.
        $this->withHeaders(['X-Request-Id' => 'trace-req-12345678'])
            ->get('/health')
            ->assertOk()
            ->assertHeader('X-Request-Id', 'trace-req-12345678');

        // Rejects malformed header values and replaces with a fresh UUID.
        $sanitized = $this->withHeaders(['X-Request-Id' => "bad\nheader value"])
            ->get('/health')
            ->assertOk();
        expect($sanitized->headers->get('X-Request-Id'))->not->toBe("bad\nheader value");
    });
});
