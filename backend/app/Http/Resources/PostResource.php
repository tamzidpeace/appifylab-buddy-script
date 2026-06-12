<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Enums\PostVisibility;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/**
 * Post shape from the frozen contract (PLAN.md §7). Expects author + media loaded and
 * liked_by_me / likers_preview attached by AttachLikeState (or set explicitly on
 * create) — strict mode throws loudly if a code path forgets.
 *
 * @property-read int $id
 * @property-read User $author
 * @property-read string|null $body
 * @property-read PostVisibility $visibility
 * @property-read int $like_count
 * @property-read int $comment_count
 * @property-read bool $liked_by_me
 * @property-read list<\stdClass> $likers_preview
 * @property-read CarbonImmutable $created_at
 *
 * @method Media|null getFirstMedia(string $collectionName = 'default')
 */
final class PostResource extends JsonResource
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
            'image_url' => $this->getFirstMedia('image')?->getAvailableUrl(['display']),
            'visibility' => $this->visibility->value,
            'like_count' => (int) $this->like_count,
            'comment_count' => (int) $this->comment_count,
            'liked_by_me' => (bool) $this->liked_by_me,
            'likers_preview' => UserResource::collection(collect($this->likers_preview)),
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
