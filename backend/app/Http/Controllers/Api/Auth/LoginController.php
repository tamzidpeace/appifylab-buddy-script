<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Auth;

use App\Http\Requests\LoginRequest;
use App\Http\Resources\AuthUserResource;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

final class LoginController
{
    /**
     * Session-cookie login; invalid credentials surface as a 422 on the email field
     * (the shape the SPA's error handling expects), never a user-enumeration hint.
     */
    public function __invoke(LoginRequest $request): AuthUserResource
    {
        if (! Auth::guard('web')->attempt($request->credentials())) {
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
        }

        $request->session()->regenerate();

        return AuthUserResource::make(Auth::guard('web')->user());
    }
}
