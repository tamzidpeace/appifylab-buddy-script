<?php

declare(strict_types=1);

namespace App\Services;

use App\Contracts\UserContract;
use App\Data\RegisterData;
use App\Models\User;
use Illuminate\Contracts\Auth\StatefulGuard;
use Illuminate\Support\Facades\Auth;
use RuntimeException;

class AuthService
{
    public function __construct(protected UserContract $userRepository) {}

    /**
     * Create the account and return the refreshed user.
     */
    public function register(RegisterData $data): User
    {
        $user = $this->userRepository->create([
            'first_name' => $data->first_name,
            'last_name' => $data->last_name,
            'email' => $data->email,
            'password' => $data->password,
        ]);

        if ($user === null) {
            throw new RuntimeException('Failed to create the user account.');
        }

        return $user->refresh();
    }

    /**
     * Attempt a session login; returns the user on success, null on bad credentials.
     *
     * @param  array<string, string>  $credentials
     */
    public function attempt(array $credentials): ?User
    {
        if (! $this->guard()->attempt($credentials)) {
            return null;
        }

        $user = $this->guard()->user();

        return $user instanceof User ? $user : null;
    }

    /**
     * Log the given user into the session.
     */
    public function login(User $user): void
    {
        $this->guard()->login($user);
    }

    /**
     * Log the current user out of the session.
     */
    public function logout(): void
    {
        $this->guard()->logout();
    }

    private function guard(): StatefulGuard
    {
        /** @var StatefulGuard $guard */
        $guard = Auth::guard('web');

        return $guard;
    }
}
