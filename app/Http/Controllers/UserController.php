<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRoleRequest;
use App\Models\User;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    use AuthorizesRequests;

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', User::class);

        $users = User::query()
            ->withCount(['requestedTickets', 'assignedTickets'])
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'created_at'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->value,
                'role_label' => $user->role->label(),
                'requested_tickets_count' => $user->requested_tickets_count,
                'assigned_tickets_count' => $user->assigned_tickets_count,
                'created_at' => $user->created_at?->toIso8601String(),
                'can_update_role' => $request->user()->can('updateRole', $user),
            ]);

        return Inertia::render('Users/Index', [
            'users' => $users,
            'roles' => UserRole::options(),
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => UserRole::from($validated['role']),
        ]);

        return redirect()
            ->route('users.index')
            ->with('success', "Account created for {$user->name} ({$user->role->label()}).");
    }

    public function updateRole(UpdateUserRoleRequest $request, User $user): RedirectResponse
    {
        $role = UserRole::from($request->validated('role'));
        $user->update(['role' => $role]);

        return redirect()
            ->route('users.index')
            ->with('success', "{$user->name} is now {$role->label()}.");
    }
}
