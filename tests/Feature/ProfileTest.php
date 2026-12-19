<?php

use App\Models\Ticket;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('profile page renders Profile/Edit Inertia component cleanly', function () {
    $user = User::factory()->client()->create();

    $this->actingAs($user)
        ->get('/profile')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Profile/Edit'));
});

test('profile information can be updated', function () {
    $user = User::factory()->client()->create();

    $this->actingAs($user)
        ->patch('/profile', [
            'name' => 'Updated Name',
            'email' => 'updated@example.com',
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect('/profile');

    $user->refresh();
    expect($user->name)->toBe('Updated Name')
        ->and($user->email)->toBe('updated@example.com');
});

test('user with existing tickets can delete their account cleanly without FK failure', function () {
    $user = User::factory()->client()->create();
    Ticket::factory()->for($user, 'requester')->create();

    $this->actingAs($user)
        ->delete('/profile', ['password' => 'password'])
        ->assertSessionHasNoErrors()
        ->assertRedirect('/login');

    $this->assertGuest();
    expect(User::find($user->id))->toBeNull();
});
