<?php

declare(strict_types=1);

namespace App\Contracts;

use App\Models\Comment;
use Illuminate\Database\Eloquent\Collection;

interface CommentContract extends RepositoryContract
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): ?Comment;

    /**
     * Top-level comments keyset-paginated newest-first, replies nested in full oldest-first.
     *
     * @return array{comments: Collection<int, Comment>, next_cursor: string|null}
     */
    public function topLevelPage(int $postId, ?string $cursor): array;

    public function findTopLevelParent(int $postId, int $parentId): ?Comment;

    /**
     * @return array<int, int>
     */
    public function idsForPost(int $postId): array;

    public function adjustLikeCount(int $id, int $delta): void;

    public function freshLikeCount(int $id): int;
}
