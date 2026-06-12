<?php

namespace App\Models;

use App\Enums\PostVisibility;
use App\Models\Concerns\Filterable;
use Carbon\CarbonImmutable;
use Database\Factories\PostFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Spatie\Image\Enums\Fit;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/**
 * @property int $id
 * @property int $user_id
 * @property string|null $body
 * @property PostVisibility $visibility
 * @property int $like_count
 * @property int $comment_count
 * @property CarbonImmutable $created_at
 * @property CarbonImmutable $updated_at
 * @property-read User $author
 */
#[Fillable(['user_id', 'body', 'visibility'])]
class Post extends Model implements HasMedia
{
    /** @use HasFactory<PostFactory> */
    use Filterable, HasFactory, InteractsWithMedia;

    /**
     * The single image attached to a post (Media Library). Stored on the default
     * filesystem disk — MinIO/s3 in the running stack, local in tests — so the
     * browser-facing URL honours the AWS_URL split (PLAN.md §3). Adding a new image
     * replaces the previous one.
     */
    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('image')
            ->singleFile()
            ->useDisk(config('filesystems.default'))
            ->acceptsMimeTypes(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    }

    /**
     * Feed-sized derivative (≤1600px wide), generated on the Horizon queue and losslessly
     * optimized. Replaces the bespoke resize job; the original is always kept, and
     * PostResource serves this conversion with an original-URL fallback until it lands.
     */
    public function registerMediaConversions(?Media $media = null): void
    {
        if ($media?->mime_type === 'image/gif') {
            return;
        }

        $this->addMediaConversion('display')
            ->performOnCollections('image')
            ->fit(Fit::Max, 1600, 1600)
            ->optimize();
    }

    /**
     * The author of the post.
     *
     * @return BelongsTo<User, $this>
     */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * All comments on the post (top-level and replies).
     *
     * @return HasMany<Comment, $this>
     */
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    /**
     * Likes on the post (polymorphic, morph alias "post").
     *
     * @return MorphMany<Like, $this>
     */
    public function likes(): MorphMany
    {
        return $this->morphMany(Like::class, 'likeable');
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'visibility' => PostVisibility::class,
            'like_count' => 'integer',
            'comment_count' => 'integer',
            'created_at' => 'immutable_datetime',
            'updated_at' => 'immutable_datetime',
        ];
    }
}
