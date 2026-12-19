<?php

namespace App\Http\Controllers;

use App\Enums\TicketActivityAction;
use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Http\Requests\AssignTicketRequest;
use App\Http\Requests\StoreTicketRequest;
use App\Http\Requests\UpdateTicketRequest;
use App\Models\Comment;
use App\Models\Ticket;
use App\Models\User;
use App\Services\TicketService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TicketController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly TicketService $ticketService,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $filters = $request->only(['search', 'status', 'priority', 'category', 'assignment']);

        $tickets = Ticket::query()
            ->visibleTo($user)
            ->filter($filters, $user)
            ->with([
                'requester:id,name,email,role',
                'assignee:id,name,email,role',
            ])
            ->withCount(['comments' => fn ($query) => $query->visibleTo($user)])
            ->latest('created_at')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Ticket $ticket): array => [
                'id' => $ticket->id,
                'title' => $ticket->title,
                'status' => $ticket->status->value,
                'status_label' => $ticket->status->label(),
                'priority' => $ticket->priority->value,
                'priority_label' => $ticket->priority->label(),
                'category' => $ticket->category->value,
                'category_label' => $ticket->category->label(),
                'requester' => $ticket->requester ? [
                    'id' => $ticket->requester->id,
                    'name' => $ticket->requester->name,
                ] : null,
                'assignee' => $ticket->assignee ? [
                    'id' => $ticket->assignee->id,
                    'name' => $ticket->assignee->name,
                ] : null,
                'comments_count' => $ticket->comments_count,
                'is_overdue' => $ticket->isOverdue(),
                'sla_due_at' => $ticket->sla_due_at?->toIso8601String(),
                'created_at' => $ticket->created_at?->toIso8601String(),
            ]);

        $summary = [
            'total' => Ticket::query()->visibleTo($user)->count(),
            'active' => Ticket::query()->visibleTo($user)->whereIn('status', TicketStatus::activeValues())->count(),
            'overdue' => Ticket::query()
                ->visibleTo($user)
                ->whereIn('status', TicketStatus::activeValues())
                ->where('sla_due_at', '<', now())
                ->count(),
            'unassigned' => $user->isStaff()
                ? Ticket::query()->whereIn('status', TicketStatus::activeValues())->whereNull('assignee_id')->count()
                : 0,
        ];

        return Inertia::render('Tickets/Index', [
            'tickets' => $tickets,
            'filters' => $filters,
            'summary' => $summary,
            'options' => [
                'statuses' => TicketStatus::options(),
                'priorities' => TicketPriority::options(),
                'categories' => TicketCategory::options(),
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        $this->authorize('create', Ticket::class);

        $staff = $request->user()->isAdmin()
            ? User::query()->staff()->orderBy('name')->get(['id', 'name', 'role'])
                ->map(fn (User $u) => ['id' => $u->id, 'name' => $u->name, 'role' => $u->role->label()])
                ->values()
            : [];

        return Inertia::render('Tickets/Create', [
            'options' => [
                'priorities' => TicketPriority::options(),
                'categories' => TicketCategory::options(),
                'staff' => $staff,
            ],
        ]);
    }

    public function store(StoreTicketRequest $request): RedirectResponse
    {
        $this->authorize('create', Ticket::class);

        $validated = $request->validated();
        $assignee = ($request->user()->isAdmin() && ! empty($validated['assignee_id']))
            ? User::find($validated['assignee_id'])
            : null;

        $ticket = $this->ticketService->create($request->user(), $validated, $assignee);

        return redirect()
            ->route('tickets.show', $ticket)
            ->with('success', "Ticket #{$ticket->id} created successfully.");
    }

    public function show(Request $request, Ticket $ticket): Response
    {
        $this->authorize('view', $ticket);

        $user = $request->user();

        $ticket->load([
            'requester:id,name,email,role',
            'assignee:id,name,email,role',
            'activities' => fn ($query) => $query
                ->when(! $user->isStaff(), fn ($q) => $q->where('action', '!=', TicketActivityAction::InternalNoteAdded->value))
                ->with('actor:id,name,role')
                ->latest('created_at')
                ->limit(30),
        ]);

        $comments = $ticket->comments()
            ->visibleTo($user)
            ->with('author:id,name,role')
            ->oldest('created_at')
            ->get()
            ->map(fn (Comment $comment): array => [
                'id' => $comment->id,
                'body' => $comment->body,
                'is_internal' => $comment->is_internal,
                'created_at' => $comment->created_at?->toIso8601String(),
                'updated_at' => $comment->updated_at?->toIso8601String(),
                'author' => [
                    'id' => $comment->author->id,
                    'name' => $comment->author->name,
                    'role' => $comment->author->role->value,
                    'role_label' => $comment->author->role->label(),
                ],
                'can' => [
                    'update' => $user->can('update', $comment),
                    'delete' => $user->can('delete', $comment),
                ],
            ]);

        $staff = $user->isAdmin()
            ? User::query()->staff()->orderBy('name')->get(['id', 'name', 'role'])
                ->map(fn (User $u) => ['id' => $u->id, 'name' => $u->name, 'role' => $u->role->label()])
                ->values()
            : [];

        $allowedStatuses = array_map(
            fn (TicketStatus $status): array => [
                'value' => $status->value,
                'label' => $status->label(),
            ],
            [$ticket->status, ...$ticket->status->allowedTransitions()],
        );

        return Inertia::render('Tickets/Show', [
            'ticket' => [
                'id' => $ticket->id,
                'title' => $ticket->title,
                'description' => $ticket->description,
                'status' => $ticket->status->value,
                'status_label' => $ticket->status->label(),
                'priority' => $ticket->priority->value,
                'priority_label' => $ticket->priority->label(),
                'category' => $ticket->category->value,
                'category_label' => $ticket->category->label(),
                'is_overdue' => $ticket->isOverdue(),
                'sla_due_at' => $ticket->sla_due_at?->toIso8601String(),
                'closed_at' => $ticket->closed_at?->toIso8601String(),
                'created_at' => $ticket->created_at?->toIso8601String(),
                'updated_at' => $ticket->updated_at?->toIso8601String(),
                'requester' => [
                    'id' => $ticket->requester->id,
                    'name' => $ticket->requester->name,
                    'email' => $ticket->requester->email,
                ],
                'assignee' => $ticket->assignee ? [
                    'id' => $ticket->assignee->id,
                    'name' => $ticket->assignee->name,
                    'email' => $ticket->assignee->email,
                ] : null,
            ],
            'comments' => $comments,
            'activities' => $ticket->activities->map(fn ($activity): array => [
                'id' => $activity->id,
                'action' => $activity->action->value,
                'action_label' => $activity->action->label(),
                'actor_name' => $activity->actor?->name ?? 'System',
                'metadata' => $activity->metadata,
                'created_at' => $activity->created_at?->toIso8601String(),
            ]),
            'allowed_statuses' => $allowedStatuses,
            'staff' => $staff,
            'can' => [
                'update' => $user->can('update', $ticket),
                'delete' => $user->can('delete', $ticket),
                'assign_to_self' => $user->can('assignToSelf', $ticket),
                'assign_to_other' => $user->can('assignToOther', $ticket),
                'comment' => $user->can('create', [Comment::class, $ticket]),
                'comment_internal' => $user->can('createInternal', [Comment::class, $ticket]),
            ],
        ]);
    }

    public function edit(Request $request, Ticket $ticket): Response
    {
        $this->authorize('update', $ticket);

        $allowedStatuses = array_map(
            fn (TicketStatus $status): array => [
                'value' => $status->value,
                'label' => $status->label(),
            ],
            [$ticket->status, ...$ticket->status->allowedTransitions()],
        );

        $staff = $request->user()->isAdmin()
            ? User::query()->staff()->orderBy('name')->get(['id', 'name', 'role'])
                ->map(fn (User $u) => ['id' => $u->id, 'name' => $u->name, 'role' => $u->role->label()])
                ->values()
            : [];

        return Inertia::render('Tickets/Edit', [
            'ticket' => [
                'id' => $ticket->id,
                'title' => $ticket->title,
                'description' => $ticket->description,
                'status' => $ticket->status->value,
                'priority' => $ticket->priority->value,
                'category' => $ticket->category->value,
                'assignee_id' => $ticket->assignee_id,
            ],
            'options' => [
                'statuses' => $allowedStatuses,
                'priorities' => TicketPriority::options(),
                'categories' => TicketCategory::options(),
                'staff' => $staff,
            ],
        ]);
    }

    public function update(UpdateTicketRequest $request, Ticket $ticket): RedirectResponse
    {
        $this->ticketService->update($ticket, $request->user(), $request->validated());

        return redirect()
            ->route('tickets.show', $ticket)
            ->with('success', "Ticket #{$ticket->id} updated.");
    }

    public function destroy(Request $request, Ticket $ticket): RedirectResponse
    {
        $this->authorize('delete', $ticket);

        $id = $ticket->id;
        $this->ticketService->delete($ticket, $request->user());

        return redirect()
            ->route('tickets.index')
            ->with('success', "Ticket #{$id} deleted.");
    }

    public function assignToMe(Request $request, Ticket $ticket): RedirectResponse
    {
        $this->authorize('assignToSelf', $ticket);

        $this->ticketService->assign($ticket, $request->user(), $request->user());

        return redirect()
            ->route('tickets.show', $ticket)
            ->with('success', 'Ticket assigned to you.');
    }

    public function assignToOther(AssignTicketRequest $request, Ticket $ticket): RedirectResponse
    {
        $assigneeId = $request->validated('assignee_id');
        $assignee = $assigneeId ? User::find($assigneeId) : null;

        $this->ticketService->assign($ticket, $request->user(), $assignee);

        $message = $assignee
            ? "Ticket assigned to {$assignee->name}."
            : 'Ticket unassigned.';

        return redirect()
            ->route('tickets.show', $ticket)
            ->with('success', $message);
    }
}
