<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Contracts\LikeContract;
use App\Models\Like;
use App\Support\Cursor;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection as SupportCollection;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * @extends BaseRepository<Like>
 */
class LikeRepository extends BaseRepository implements LikeContract
{
    private const PREVIEW_SIZE = 3;

    private const LIKERS_PAGE_SIZE = 20;

    public function __construct(array $searchParams, ?Like $model)
    {
        parent::__construct($searchParams, $model);
    }

    public function add(int $userId, string $likeableType, int $likeableId): int
    {
        return DB::table('likes')->insertOrIgnore([
            'user_id' => $userId,
            'likeable_type' => $likeableType,
            'likeable_id' => $likeableId,
            'created_at' => now(),
        ]);
    }

    public function remove(int $userId, string $likeableType, int $likeableId): int
    {
        return DB::table('likes')
            ->where('user_id', $userId)
            ->where('likeable_type', $likeableType)
            ->where('likeable_id', $likeableId)
            ->delete();
    }

    /**
     * Two queries total for a whole page (PLAN.md §6): one unique-index lookup for the
     * viewer's likes, one ROW_NUMBER window over likes_target_idx joined to users for the
     * newest-first avatar-stack preview. Never per row.
     *
     * @template TModel of Model
     *
     * @param  Collection<int, TModel>  $models
     */
    public function attachState(Collection $models, string $likeableType, int $viewerId): void
    {
        if ($models->isEmpty()) {
            return;
        }

        $ids = $models->modelKeys();

        $likedIds = DB::table('likes')
            ->where('user_id', $viewerId)
            ->where('likeable_type', $likeableType)
            ->whereIn('likeable_id', $ids)
            ->pluck('likeable_id')
            ->map(fn ($id) => (int) $id)
            ->flip();

        $ranked = DB::table('likes')
            ->select('likeable_id', 'user_id')
            ->selectRaw('ROW_NUMBER() OVER (PARTITION BY likeable_id ORDER BY created_at DESC, id DESC) AS rn')
            ->where('likeable_type', $likeableType)
            ->whereIn('likeable_id', $ids);

        $previews = DB::query()
            ->fromSub($ranked, 'ranked')
            ->join('users', 'users.id', '=', 'ranked.user_id')
            ->where('ranked.rn', '<=', self::PREVIEW_SIZE)
            ->orderBy('ranked.likeable_id')
            ->orderBy('ranked.rn')
            ->get(['ranked.likeable_id', 'users.id', 'users.first_name', 'users.last_name', 'users.avatar_path'])
            ->groupBy('likeable_id');

        foreach ($models as $model) {
            $key = (int) $model->getKey();
            $model->setAttribute('liked_by_me', $likedIds->has($key));
            $model->setAttribute('likers_preview', ($previews->get($key) ?? collect())->values()->all());
        }
    }

    /**
     * @return array{users: SupportCollection<int, stdClass>, next_cursor: string|null}
     */
    public function likersPage(string $likeableType, int $likeableId, ?string $cursor): array
    {
        $after = Cursor::decode($cursor);

        $query = DB::table('likes')
            ->join('users', 'users.id', '=', 'likes.user_id')
            ->where('likes.likeable_type', $likeableType)
            ->where('likes.likeable_id', $likeableId);

        if ($after !== null) {
            $query->whereRaw('(likes.created_at, likes.id) < (?::timestamptz, ?::bigint)', [$after['ts'], $after['id']]);
        }

        $rows = $query
            ->orderByDesc('likes.created_at')
            ->orderByDesc('likes.id')
            ->limit(self::LIKERS_PAGE_SIZE + 1)
            ->get([
                'users.id',
                'users.first_name',
                'users.last_name',
                'users.avatar_path',
                'likes.created_at as liked_at',
                'likes.id as like_id',
            ]);

        $nextCursor = null;
        if ($rows->count() > self::LIKERS_PAGE_SIZE) {
            $rows = $rows->slice(0, self::LIKERS_PAGE_SIZE)->values();
            $last = $rows->last();
            $nextCursor = Cursor::encode((string) $last->liked_at, (int) $last->like_id);
        }

        return ['users' => $rows, 'next_cursor' => $nextCursor];
    }

    /**
     * @param  array<int, int>  $likeableIds
     */
    public function deleteForLikeable(string $likeableType, array $likeableIds): void
    {
        if ($likeableIds === []) {
            return;
        }

        DB::table('likes')
            ->where('likeable_type', $likeableType)
            ->whereIn('likeable_id', $likeableIds)
            ->delete();
    }
}
