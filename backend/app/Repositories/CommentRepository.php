<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Contracts\CommentContract;
use App\Models\Comment;
use App\Support\Cursor;
use Illuminate\Database\Eloquent\Collection;

/**
 * @extends BaseRepository<Comment>
 */
class CommentRepository extends BaseRepository implements CommentContract
{
    private const PAGE_SIZE = 10;

    public function __construct(array $searchParams, ?Comment $model)
    {
        parent::__construct($searchParams, $model);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): ?Comment
    {
        return $this->model->query()->create($data);
    }

    /**
     * Top-level comments keyset-paginated newest-first; replies fetched in one batched
     * query and nested in full, oldest-first under their parent (PLAN.md §6 ordering).
     *
     * @return array{comments: Collection<int, Comment>, next_cursor: string|null}
     */
    public function topLevelPage(int $postId, ?string $cursor): array
    {
        $after = Cursor::decode($cursor);

        $query = $this->model
            ->query()
            ->with('author')
            ->where('post_id', $postId)
            ->whereNull('parent_id')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(self::PAGE_SIZE + 1);

        if ($after !== null) {
            $query->whereRaw('(created_at, id) < (?::timestamptz, ?::bigint)', [$after['ts'], $after['id']]);
        }

        $comments = $query->get();

        $nextCursor = null;
        if ($comments->count() > self::PAGE_SIZE) {
            $comments = $comments->slice(0, self::PAGE_SIZE)->values();
            $last = $comments->last();
            $nextCursor = Cursor::encode((string) $last->getRawOriginal('created_at'), (int) $last->getKey());
        }

        $replies = $comments->isEmpty()
            ? new Collection
            : $this->model
                ->query()
                ->with('author')
                ->where('post_id', $postId)
                ->whereIn('parent_id', $comments->modelKeys())
                ->orderBy('created_at')
                ->orderBy('id')
                ->get();

        $byParent = $replies->groupBy('parent_id');
        foreach ($comments as $comment) {
            $comment->setRelation('replies', ($byParent->get($comment->getKey()) ?? new Collection)->values());
        }
        foreach ($replies as $reply) {
            $reply->setRelation('replies', new Collection);
        }

        return ['comments' => $comments, 'next_cursor' => $nextCursor];
    }

    public function findTopLevelParent(int $postId, int $parentId): ?Comment
    {
        $parent = $this->model
            ->query()
            ->whereKey($parentId)
            ->where('post_id', $postId)
            ->first();

        if ($parent === null || $parent->parent_id !== null) {
            return null;
        }

        return $parent;
    }

    /**
     * @return array<int, int>
     */
    public function idsForPost(int $postId): array
    {
        return $this->model
            ->query()
            ->where('post_id', $postId)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    public function adjustLikeCount(int $id, int $delta): void
    {
        $query = $this->model->query()->whereKey($id);

        $delta >= 0
            ? $query->increment('like_count', $delta)
            : $query->decrement('like_count', -$delta);
    }

    public function freshLikeCount(int $id): int
    {
        return (int) $this->model->query()->whereKey($id)->value('like_count');
    }
}
