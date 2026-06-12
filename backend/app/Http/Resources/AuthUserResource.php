<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The authenticated user's own shape — public fields plus email, returned only by the
 * auth endpoints (register / login / GET /user).
 *
 * @property-read int $id
 * @property-read string $first_name
 * @property-read string $last_name
 * @property-read string|null $avatar_path
 * @property-read string $email
 */
final class AuthUserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->id,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'avatar' => $this->avatar_path,
            'email' => $this->email,
        ];
    }
}
