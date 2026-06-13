<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Auth;

use App\Services\AuthService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class LogoutController
{
    public function __construct(private readonly AuthService $authService) {}

    /**
     * Kill the session and rotate the CSRF token; returns 204.
     */
    public function __invoke(Request $request): Response
    {
        $this->authService->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
