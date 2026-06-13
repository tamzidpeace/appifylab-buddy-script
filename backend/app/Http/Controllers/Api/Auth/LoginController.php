<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Auth;

use App\Http\Requests\LoginRequest;
use App\Http\Resources\AuthUserResource;
use App\Services\AuthService;
use Illuminate\Validation\ValidationException;

final class LoginController
{
    public function __construct(private readonly AuthService $authService) {}

    /**
     * Session-cookie login; invalid credentials surface as a 422 on the email field, never a user-enumeration hint.
     */
    public function __invoke(LoginRequest $request): AuthUserResource
    {
        $user = $this->authService->attempt($request->credentials());

        if ($user === null) {
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
        }

        $request->session()->regenerate();

        return AuthUserResource::make($user);
    }
}
