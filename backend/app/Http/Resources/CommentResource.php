<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Comment;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Comment shape from the frozen contract (PLAN.md §7) — replies nested in full
 * (oldest-first, empty array on reply nodes), like state attached by AttachLikeState.
 *
 * @property-read int $id
 * @property-read User $author
 * @property-read string $body
 * @property-read int|null $parent_id
 * @property-read int $like_count
 * @property-read bool $liked_by_me
 * @property-read list<\stdClass> $likers_preview
 * @property-read Collection<int, Comment> $replies
 * @property-read CarbonImmutable $created_at
 */
final class CommentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->id,
            'author' => UserResource::make($this->author),
            'body' => $this->body,
            'parent_id' => $this->parent_id !== null ? (int) $this->parent_id : null,
            'like_count' => (int) $this->like_count,
            'liked_by_me' => (bool) $this->liked_by_me,
            'likers_preview' => UserResource::collection(collect($this->likers_preview)),
            'replies' => self::collection($this->replies),
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
