<?php

namespace Database\Seeders;

use App\Enums\TicketActivityAction;
use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Models\Comment;
use App\Models\Ticket;
use App\Models\TicketActivity;
use App\Models\User;
use App\Notifications\TicketInAppNotification;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('password');

        $admin = User::updateOrCreate(
            ['email' => 'admin@ticketmanager.test'],
            ['name' => 'Elena Rostova', 'role' => UserRole::Admin, 'password' => $password],
        );

        $tech1 = User::updateOrCreate(
            ['email' => 'tech@ticketmanager.test'],
            ['name' => 'Lucas Mendes', 'role' => UserRole::Technician, 'password' => $password],
        );

        $tech2 = User::updateOrCreate(
            ['email' => 'ana.tech@ticketmanager.test'],
            ['name' => 'Ana Clara Silva', 'role' => UserRole::Technician, 'password' => $password],
        );

        $client1 = User::updateOrCreate(
            ['email' => 'client@ticketmanager.test'],
            ['name' => 'Rafael Costa', 'role' => UserRole::Client, 'password' => $password],
        );

        $client2 = User::updateOrCreate(
            ['email' => 'marina@acme.test'],
            ['name' => 'Marina Oliveira', 'role' => UserRole::Client, 'password' => $password],
        );

        // Idempotent guard: do not duplicate demo tickets on repeated seeding.
        if (Ticket::query()->exists()) {
            return;
        }

        $samples = [
            [
                'title' => 'SSO login returns 403 after password rotation',
                'description' => "Users authenticating via SAML SSO receive HTTP 403 immediately after rotating their directory password.\n\nReproduced across Chrome and Firefox on the production workspace.",
                'status' => TicketStatus::InProgress,
                'priority' => TicketPriority::Critical,
                'category' => TicketCategory::Access,
                'requester' => $client1,
                'assignee' => $tech1,
                'days_ago' => 1,
                'sla_offset_hours' => -2,
            ],
            [
                'title' => 'Invoice PDF export cuts off line items on page 2',
                'description' => 'When an invoice exceeds 18 line items, the generated PDF truncates the subtotal block instead of breaking cleanly to a second page.',
                'status' => TicketStatus::Open,
                'priority' => TicketPriority::High,
                'category' => TicketCategory::Billing,
                'requester' => $client1,
                'assignee' => null,
                'days_ago' => 2,
                'sla_offset_hours' => 5,
            ],
            [
                'title' => 'Provision read-only Postgres replica credentials for analytics',
                'description' => 'The BI team needs a dedicated read-only user restricted to the reporting schema for nightly Metabase syncs.',
                'status' => TicketStatus::InProgress,
                'priority' => TicketPriority::Medium,
                'category' => TicketCategory::Infrastructure,
                'requester' => $client2,
                'assignee' => $tech2,
                'days_ago' => 4,
                'sla_offset_hours' => 12,
            ],
            [
                'title' => 'Add CSV export to monthly usage breakdown',
                'description' => 'Finance asked for a one-click CSV download of per-seat usage so they can reconcile cost centers at month end.',
                'status' => TicketStatus::Open,
                'priority' => TicketPriority::Low,
                'category' => TicketCategory::Feature,
                'requester' => $client2,
                'assignee' => null,
                'days_ago' => 5,
                'sla_offset_hours' => 48,
            ],
            [
                'title' => 'Webhook retries duplicate order confirmation events',
                'description' => 'Our endpoint timed out once at 10s and received three overlapping POST deliveries without an idempotency key header.',
                'status' => TicketStatus::Resolved,
                'priority' => TicketPriority::High,
                'category' => TicketCategory::Bug,
                'requester' => $client1,
                'assignee' => $tech1,
                'days_ago' => 6,
                'sla_offset_hours' => 8,
            ],
        ];

        foreach ($samples as $item) {
            $createdAt = now()->subDays($item['days_ago']);
            $ticket = Ticket::create([
                'title' => $item['title'],
                'description' => $item['description'],
                'status' => $item['status'],
                'priority' => $item['priority'],
                'category' => $item['category'],
                'requester_id' => $item['requester']->id,
                'assignee_id' => $item['assignee']?->id,
                'sla_due_at' => now()->addHours($item['sla_offset_hours']),
                'closed_at' => null,
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);

            TicketActivity::create([
                'ticket_id' => $ticket->id,
                'actor_id' => $item['requester']->id,
                'action' => TicketActivityAction::Created,
                'metadata' => ['priority' => $item['priority']->value, 'category' => $item['category']->value],
                'created_at' => $createdAt,
            ]);

            if ($item['assignee']) {
                TicketActivity::create([
                    'ticket_id' => $ticket->id,
                    'actor_id' => $admin->id,
                    'action' => TicketActivityAction::Assigned,
                    'metadata' => ['assignee_name' => $item['assignee']->name],
                    'created_at' => $createdAt->copy()->addHours(1),
                ]);

                Comment::create([
                    'ticket_id' => $ticket->id,
                    'author_id' => $item['assignee']->id,
                    'body' => 'Investigating this now — I have reproduced the issue in staging and will share an update shortly.',
                    'is_internal' => false,
                    'created_at' => $createdAt->copy()->addHours(2),
                ]);

                Comment::create([
                    'ticket_id' => $ticket->id,
                    'author_id' => $item['assignee']->id,
                    'body' => 'Internal note: checked upstream logs; token cache TTL looks stale after directory rotation.',
                    'is_internal' => true,
                    'created_at' => $createdAt->copy()->addHours(2)->addMinutes(15),
                ]);
            }
        }

        // Seed 20 historical closed tickets over the last 28 days for rich 30-day reports.
        $staffPool = [$tech1, $tech2, $admin];
        $clientPool = [$client1, $client2];
        $priorities = TicketPriority::cases();
        $categories = TicketCategory::cases();
        $historicalTitles = [
            'Reset 2FA authenticator after device replacement',
            'Staging webhook deliveries delayed by 15 minutes',
            'Update VAT tax ID on monthly billing receipts',
            'Grant read-only S3 bucket access to finance analyst',
            'Audit export CSV missing UTF-8 BOM in Excel',
            'OAuth callback mismatch on custom subdomain',
            'Slow pagination on activity log exceeding 50k rows',
            'Deprovision departed contractor VPN certificate',
            'Dark mode contrast issue on notification dropdown',
            'Automated invoice email bounced for new domain',
            'Increase API burst rate limit for nightly ERP sync',
            'TLS certificate renewal warning on EU edge node',
            'Role change does not invalidate stale session cache',
            'Add filter by cost center on usage summary page',
            'Database connection pool exhaustion during report job',
            'Password reset token link expired prematurely',
            'Clarify pro-rata seat charge on annual upgrade',
            'Enable SCIM group sync with Okta directory',
            'Timezone mismatch on scheduled SLA escalation alert',
            'Fix broken keyboard focus trap inside confirmation dialog',
        ];

        foreach ($historicalTitles as $index => $historicalTitle) {
            $i = $index + 1;
            $daysAgo = ($i % 26) + 2;
            $createdAt = now()->subDays($daysAgo)->subHours(($i * 3) % 12 + 1);
            $resolutionHours = (($i * 7) % 30) + 2;
            $closedAt = $createdAt->copy()->addHours($resolutionHours);
            if ($closedAt->isFuture()) {
                $closedAt = now()->subMinutes(30);
            }

            $priority = $priorities[$index % count($priorities)];
            $assignee = $staffPool[$index % count($staffPool)];
            $requester = $clientPool[$index % count($clientPool)];

            $ticket = Ticket::create([
                'title' => $historicalTitle,
                'description' => 'Resolved support case logged during the past 30 days. Verified root cause, deployed fix, and confirmed resolution with the requester.',
                'status' => TicketStatus::Closed,
                'priority' => $priority,
                'category' => $categories[$index % count($categories)],
                'requester_id' => $requester->id,
                'assignee_id' => $assignee->id,
                'sla_due_at' => $createdAt->copy()->addHours($priority->slaHours()),
                'closed_at' => $closedAt,
                'created_at' => $createdAt,
                'updated_at' => $closedAt,
            ]);

            TicketActivity::create([
                'ticket_id' => $ticket->id,
                'actor_id' => $requester->id,
                'action' => TicketActivityAction::Created,
                'metadata' => ['priority' => $priority->value],
                'created_at' => $createdAt,
            ]);

            TicketActivity::create([
                'ticket_id' => $ticket->id,
                'actor_id' => $assignee->id,
                'action' => TicketActivityAction::StatusChanged,
                'metadata' => ['from' => TicketStatus::Open->value, 'to' => TicketStatus::Closed->value],
                'created_at' => $closedAt,
            ]);
        }

        // Trigger one initial SLA escalation for the overdue demo ticket (#1) so Admin/Tech see a live bell notification.
        $firstOverdue = Ticket::query()->where('sla_due_at', '<', now())->first();
        if ($firstOverdue !== null) {
            $firstOverdue->update(['sla_breached_notified_at' => now()->subMinutes(15)]);
            TicketActivity::create([
                'ticket_id' => $firstOverdue->id,
                'actor_id' => null,
                'action' => TicketActivityAction::SlaBreached,
                'metadata' => ['priority' => $firstOverdue->priority->value],
                'created_at' => now()->subMinutes(15),
            ]);
            $admin->notifyNow(new TicketInAppNotification(
                $firstOverdue,
                "SLA breached on Ticket #{$firstOverdue->id} (Critical priority)",
                'sla_breached',
            ));
            $tech1->notifyNow(new TicketInAppNotification(
                $firstOverdue,
                "SLA breached on Ticket #{$firstOverdue->id} (Critical priority)",
                'sla_breached',
            ));
        }
    }
}
