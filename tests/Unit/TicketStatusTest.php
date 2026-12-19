<?php

use App\Enums\TicketPriority;
use App\Enums\TicketStatus;

test('ticket status state machine allows valid transitions', function (TicketStatus $from, TicketStatus $to) {
    expect($from->canTransitionTo($to))->toBeTrue();
})->with([
    'open -> open (no-op)' => [TicketStatus::Open, TicketStatus::Open],
    'open -> in_progress' => [TicketStatus::Open, TicketStatus::InProgress],
    'open -> resolved' => [TicketStatus::Open, TicketStatus::Resolved],
    'open -> closed' => [TicketStatus::Open, TicketStatus::Closed],
    'in_progress -> open' => [TicketStatus::InProgress, TicketStatus::Open],
    'in_progress -> resolved' => [TicketStatus::InProgress, TicketStatus::Resolved],
    'in_progress -> closed' => [TicketStatus::InProgress, TicketStatus::Closed],
    'resolved -> in_progress' => [TicketStatus::Resolved, TicketStatus::InProgress],
    'resolved -> closed' => [TicketStatus::Resolved, TicketStatus::Closed],
    'closed -> open (reopen)' => [TicketStatus::Closed, TicketStatus::Open],
]);

test('ticket status state machine rejects invalid transitions', function (TicketStatus $from, TicketStatus $to) {
    expect($from->canTransitionTo($to))->toBeFalse();
})->with([
    'resolved -> open directly' => [TicketStatus::Resolved, TicketStatus::Open],
    'closed -> in_progress directly' => [TicketStatus::Closed, TicketStatus::InProgress],
    'closed -> resolved directly' => [TicketStatus::Closed, TicketStatus::Resolved],
]);

test('ticket priorities define deterministic SLA hours', function () {
    expect(TicketPriority::Critical->slaHours())->toBe(4)
        ->and(TicketPriority::High->slaHours())->toBe(8)
        ->and(TicketPriority::Medium->slaHours())->toBe(24)
        ->and(TicketPriority::Low->slaHours())->toBe(72);
});
