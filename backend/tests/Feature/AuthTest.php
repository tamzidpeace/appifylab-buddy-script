<?php

use App\Models\User;

it('registers an account, lowercases the email and starts a session', function () {
    $response = $this->postJson('/api/register', [
        'first_name' => 'Test',
        'last_name' => 'User',
        'email' => 'NEW@Example.COM',
        'password' => 'secret123',
        'password_confirmation' => 'secret123',
    ]);

    $response->assertCreated()
        ->assertJsonPath('email', 'new@example.com')
        ->assertJsonPath('first_name', 'Test')
        ->assertJsonPath('last_name', 'User')
        ->assertJsonMissingPath('password');

    $this->assertAuthenticated();
    expect(User::query()->where('email', 'new@example.com')->exists())->toBeTrue();
});

it('rejects a duplicate email on register', function () {
    User::factory()->create(['email' => 'taken@example.com']);

    $this->postJson('/api/register', [
        'first_name' => 'Test',
        'last_name' => 'User',
        'email' => 'Taken@Example.com',
        'password' => 'secret123',
        'password_confirmation' => 'secret123',
    ])->assertUnprocessable()->assertJsonValidationErrors('email');
});

it('rejects a mismatched password confirmation on register', function () {
    $this->postJson('/api/register', [
        'first_name' => 'Test',
        'last_name' => 'User',
        'email' => 'new@example.com',
        'password' => 'secret123',
        'password_confirmation' => 'different',
    ])->assertUnprocessable()->assertJsonValidationErrors('password');
});

it('logs in with valid credentials', function () {
    $user = User::factory()->create(['email' => 'alice@example.com']);

    $this->postJson('/api/login', [
        'email' => 'Alice@Example.com',
        'password' => 'password',
    ])->assertOk()->assertJsonPath('email', 'alice@example.com');

    $this->assertAuthenticatedAs($user);
});

it('rejects invalid credentials with a 422 on the email field', function () {
    User::factory()->create(['email' => 'alice@example.com']);

    $this->postJson('/api/login', [
        'email' => 'alice@example.com',
        'password' => 'wrong-password',
    ])->assertUnprocessable()->assertJsonValidationErrors('email');

    $this->assertGuest();
});

it('logs out with a 204 and kills the session', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->postJson('/api/logout')->assertNoContent();

    $this->assertGuest('web');

    app('auth')->forgetGuards();
    $this->getJson('/api/user')->assertUnauthorized();
});

it('returns the session user from /api/user', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('id', $user->id)
        ->assertJsonPath('email', $user->email);
});

it('blocks guests from the feed and the user probe', function () {
    $this->getJson('/api/posts')->assertUnauthorized();
    $this->getJson('/api/user')->assertUnauthorized();
});
