<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public user shape from the frozen contract (PLAN.md §7) — works over a User model or
 * a plain row exposing id / first_name / last_name / avatar_path. Never serializes the
 * model directly, so hidden fields can't leak.
 *
 * @property-read int $id
 * @property-read string $first_name
 * @property-read string $last_name
 * @property-read string|null $avatar_path
 */
final class UserResource extends JsonResource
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
        ];
    }
}
