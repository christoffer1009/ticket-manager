<?php

use App\Enums\UserRole;
use App\Models\User;

test('registration screen can be rendered', function () {
    $this->get('/register')->assertOk();
});

test('new users can register and are always assigned the client role (regression for 2024 privilege escalation)', function (string $attemptedRole) {
    $response = $this->post('/register', [
        'name' => 'New User',
        'email' => "user-{$attemptedRole}@example.com",
        'password' => 'password',
        'password_confirmation' => 'password',
        'role' => $attemptedRole,
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('tickets.index', absolute: false));

    $user = User::where('email', "user-{$attemptedRole}@example.com")->firstOrFail();
    expect($user->role)->toBe(UserRole::Client);
})->with(['client', 'technician', 'admin']);
