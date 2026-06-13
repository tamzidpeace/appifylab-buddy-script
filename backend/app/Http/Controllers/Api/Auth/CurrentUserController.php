<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Auth;

use App\Http\Resources\AuthUserResource;
use Illuminate\Http\Request;

final class CurrentUserController
{
    /**
     * Return the session's user; 401 when there is no session.
     */
    public function __invoke(Request $request): AuthUserResource
    {
        return AuthUserResource::make($request->user());
    }
}
