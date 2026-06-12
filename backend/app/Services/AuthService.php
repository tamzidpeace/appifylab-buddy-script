<?php

declare(strict_types=1);

namespace App\Services;

use App\Contracts\UserContract;
use App\Data\RegisterData;
use App\Models\User;
use RuntimeException;

class AuthService
{
    public function __construct(protected UserContract $userRepository) {}

    /**
     * Create the account; the email arrives pre-normalized (lowercased) from the
     * FormRequest and the password is hashed by the model's "hashed" cast. The refresh
     * pulls DB defaults (avatar_path, timestamps) so strict mode never trips downstream.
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
}
