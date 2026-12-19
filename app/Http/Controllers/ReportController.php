<?php

namespace App\Http\Controllers;

use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        abort_unless($request->user()->isAdmin(), 403);

        $totalTickets = Ticket::query()->count();
        $activeTickets = Ticket::query()->whereIn('status', TicketStatus::activeValues())->count();
        $closedTickets = Ticket::query()->where('status', TicketStatus::Closed->value)->count();
        $overdueTickets = Ticket::query()
            ->whereIn('status', TicketStatus::activeValues())
            ->where('sla_due_at', '<', now())
            ->count();

        // Single grouped query per breakdown (no loops of queries).
        $statusCounts = Ticket::query()
            ->select('status', DB::raw('COUNT(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status');

        $byStatus = array_map(
            fn (TicketStatus $status): array => [
                'key' => $status->value,
                'label' => $status->label(),
                'count' => (int) ($statusCounts[$status->value] ?? 0),
            ],
            TicketStatus::cases(),
        );

        $priorityCounts = Ticket::query()
            ->select('priority', DB::raw('COUNT(*) as total'))
            ->groupBy('priority')
            ->pluck('total', 'priority');

        $byPriority = array_map(
            fn (TicketPriority $priority): array => [
                'key' => $priority->value,
                'label' => $priority->label(),
                'count' => (int) ($priorityCounts[$priority->value] ?? 0),
            ],
            TicketPriority::cases(),
        );

        // 30-day Created vs Closed series using 2 grouped SQL queries instead of 60+.
        $windowStart = Carbon::today()->subDays(29);

        $createdPerDay = Ticket::query()
            ->selectRaw('DATE(created_at) as day, COUNT(*) as total')
            ->where('created_at', '>=', $windowStart->copy()->startOfDay())
            ->groupBy('day')
            ->pluck('total', 'day');

        $closedPerDay = Ticket::query()
            ->selectRaw('DATE(closed_at) as day, COUNT(*) as total')
            ->whereNotNull('closed_at')
            ->where('closed_at', '>=', $windowStart->copy()->startOfDay())
            ->groupBy('day')
            ->pluck('total', 'day');

        $timeline = [];
        for ($i = 0; $i < 30; $i++) {
            $date = $windowStart->copy()->addDays($i);
            $key = $date->format('Y-m-d');
            $timeline[] = [
                'date' => $date->format('M d'),
                'iso' => $key,
                'created' => (int) ($createdPerDay[$key] ?? 0),
                'closed' => (int) ($closedPerDay[$key] ?? 0),
            ];
        }

        // Average resolution time across closed tickets (portable across SQLite/Postgres/MySQL).
        $closedDurations = Ticket::query()
            ->whereNotNull('closed_at')
            ->get(['created_at', 'closed_at'])
            ->map(fn (Ticket $t): float => max(0.0, $t->created_at->diffInMinutes($t->closed_at) / 60));

        $avgResolutionHours = $closedDurations->isNotEmpty()
            ? round($closedDurations->avg(), 1)
            : 0.0;

        // Top Technicians leaderboard (guarded against null assignee_id).
        $closedByAssignee = Ticket::query()
            ->select('assignee_id', DB::raw('COUNT(*) as resolved_count'))
            ->whereNotNull('closed_at')
            ->whereNotNull('assignee_id')
            ->groupBy('assignee_id')
            ->orderByDesc('resolved_count')
            ->limit(10)
            ->get();

        $assigneeIds = $closedByAssignee->pluck('assignee_id')->all();
        $staffMap = User::query()
            ->whereIn('id', $assigneeIds)
            ->get(['id', 'name', 'email', 'role'])
            ->keyBy('id');

        $activeByAssignee = Ticket::query()
            ->select('assignee_id', DB::raw('COUNT(*) as active_count'))
            ->whereIn('assignee_id', $assigneeIds)
            ->whereIn('status', TicketStatus::activeValues())
            ->groupBy('assignee_id')
            ->pluck('active_count', 'assignee_id');

        $topTechnicians = $closedByAssignee
            ->map(function ($row) use ($staffMap, $activeByAssignee): ?array {
                $user = $staffMap->get($row->assignee_id);
                if (! $user) {
                    return null;
                }

                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'role' => $user->role->label(),
                    'closed_count' => (int) $row->resolved_count,
                    'active_count' => (int) ($activeByAssignee[$user->id] ?? 0),
                ];
            })
            ->filter()
            ->values();

        return Inertia::render('Reports/Index', [
            'kpis' => [
                'total' => $totalTickets,
                'active' => $activeTickets,
                'closed' => $closedTickets,
                'overdue' => $overdueTickets,
                'avg_resolution_hours' => $avgResolutionHours,
            ],
            'by_status' => $byStatus,
            'by_priority' => $byPriority,
            'timeline' => $timeline,
            'top_technicians' => $topTechnicians,
        ]);
    }
}
