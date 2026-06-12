<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Auth;

use App\Http\Requests\RegisterRequest;
use App\Http\Resources\AuthUserResource;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

final class RegisterController
{
    public function __construct(private readonly AuthService $authService) {}

    /**
     * Create the account, log it straight into the session (Sanctum SPA cookie mode)
     * and regenerate the session id against fixation.
     */
    public function __invoke(RegisterRequest $request): JsonResponse
    {
        $user = $this->authService->register($request->toDto());

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return AuthUserResource::make($user)->response()->setStatusCode(201);
    }
}
