<?php

declare(strict_types=1);

namespace App\Contracts;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection as SupportCollection;

interface LikeContract extends RepositoryContract
{
    /**
     * Insert a like idempotently; returns affected rows (1 on first like, 0 on duplicate).
     */
    public function add(int $userId, string $likeableType, int $likeableId): int;

    /**
     * Remove a like; returns affected rows (1 when one existed, 0 otherwise).
     */
    public function remove(int $userId, string $likeableType, int $likeableId): int;

    /**
     * Batch-hydrate liked_by_me + likers_preview onto a page of posts or comments.
     *
     * @template TModel of Model
     *
     * @param  Collection<int, TModel>  $models
     */
    public function attachState(Collection $models, string $likeableType, int $viewerId): void;

    /**
     * "Who liked" listing, newest first, keyset-paginated.
     *
     * @return array{users: SupportCollection<int, \stdClass>, next_cursor: string|null}
     */
    public function likersPage(string $likeableType, int $likeableId, ?string $cursor): array;

    /**
     * Remove every like pointing at the given targets of one type (delete cleanup).
     *
     * @param  array<int, int>  $likeableIds
     */
    public function deleteForLikeable(string $likeableType, array $likeableIds): void;
}
