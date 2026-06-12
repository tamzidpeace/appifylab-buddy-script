<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Contracts\PostContract;
use App\Models\Post;
use App\Support\Cursor;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

/**
 * @extends BaseRepository<Post>
 */
class PostRepository extends BaseRepository implements PostContract
{
    private const PAGE_SIZE = 10;

    public function __construct(array $searchParams, ?Post $model)
    {
        parent::__construct($searchParams, $model);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): ?Post
    {
        return $this->model->query()->create($data);
    }

    /**
     * Keyset feed as two UNION ALL arms — public posts (partial index) and the viewer's
     * own private posts (author index). A single OR predicate would defeat the partial
     * index, and the private filter on arm 2 stops the viewer's public posts appearing in
     * both arms (PLAN.md §6). Each arm is keyset-limited, merged, then re-limited;
     * cursor = (created_at, id) so latency is constant at any depth.
     *
     * @return array{posts: Collection<int, Post>, next_cursor: string|null}
     */
    public function feedPage(int $viewerId, ?string $cursor): array
    {
        $after = Cursor::decode($cursor);
        $limit = self::PAGE_SIZE + 1;

        $public = DB::table('posts')->where('visibility', 'public');
        $own = DB::table('posts')
            ->where('user_id', $viewerId)
            ->where('visibility', 'private');

        foreach ([$public, $own] as $arm) {
            if ($after !== null) {
                $arm->whereRaw('(created_at, id) < (?::timestamptz, ?::bigint)', [$after['ts'], $after['id']]);
            }
            $arm->orderByDesc('created_at')->orderByDesc('id')->limit($limit);
        }

        $sql = '('.$public->toSql().') UNION ALL ('.$own->toSql().') ORDER BY created_at DESC, id DESC LIMIT ?';
        $rows = collect(DB::select($sql, [...$public->getBindings(), ...$own->getBindings(), $limit]));

        $nextCursor = null;
        if ($rows->count() > self::PAGE_SIZE) {
            $rows = $rows->slice(0, self::PAGE_SIZE)->values();
            $last = $rows->last();
            $nextCursor = Cursor::encode((string) $last->created_at, (int) $last->id);
        }

        /** @var Collection<int, Post> $posts */
        $posts = Post::hydrate($rows->map(fn (object $row) => (array) $row)->all());
        $posts->load('author', 'media');

        return ['posts' => $posts, 'next_cursor' => $nextCursor];
    }

    public function adjustLikeCount(int $id, int $delta): void
    {
        $this->adjustCounter($id, 'like_count', $delta);
    }

    public function adjustCommentCount(int $id, int $delta): void
    {
        $this->adjustCounter($id, 'comment_count', $delta);
    }

    public function freshLikeCount(int $id): int
    {
        return (int) $this->model->query()->whereKey($id)->value('like_count');
    }

    /**
     * Move a denormalized counter via the query builder so updated_at stays untouched
     * (HOT updates, no index churn — PLAN.md §6).
     */
    private function adjustCounter(int $id, string $column, int $delta): void
    {
        $query = $this->model->query()->whereKey($id);

        $delta >= 0
            ? $query->increment($column, $delta)
            : $query->decrement($column, -$delta);
    }
}
