<?php

declare(strict_types=1);

namespace App\Contracts;

use App\Models\Post;
use Illuminate\Database\Eloquent\Collection;

interface PostContract extends RepositoryContract
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): ?Post;

    /**
     * Keyset feed page: public posts + the viewer's own private posts, newest first.
     *
     * @return array{posts: Collection<int, Post>, next_cursor: string|null}
     */
    public function feedPage(int $viewerId, ?string $cursor): array;

    public function adjustLikeCount(int $id, int $delta): void;

    public function adjustCommentCount(int $id, int $delta): void;

    public function freshLikeCount(int $id): int;
}
