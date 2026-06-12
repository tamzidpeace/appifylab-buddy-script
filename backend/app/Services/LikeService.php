<?php

declare(strict_types=1);

namespace App\Services;

use App\Contracts\CommentContract;
use App\Contracts\LikeContract;
use App\Contracts\PostContract;
use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class LikeService
{
    public function __construct(
        protected LikeContract $likeRepository,
        protected PostContract $postRepository,
        protected CommentContract $commentRepository,
    ) {}

    /**
     * Race-safe, Postgres-correct toggle (PLAN.md §6): add = INSERT ... ON CONFLICT DO
     * NOTHING, remove = plain DELETE, and the denormalized counter moves only when the
     * affected-rows count is exactly 1 — the insert/delete is the serialization point, so
     * repeat or concurrent calls can never double-count. The whole toggle is one
     * transaction; the matching post/comment repository owns the counter column.
     *
     * @return array{liked: bool, like_count: int}
     */
    public function toggle(User $user, Post|Comment $likeable): array
    {
        $type = $likeable->getMorphClass();
        $id = (int) $likeable->getKey();
        $counterRepository = $likeable instanceof Post ? $this->postRepository : $this->commentRepository;

        return DB::transaction(function () use ($user, $type, $id, $counterRepository) {
            if ($this->likeRepository->add($user->id, $type, $id) === 1) {
                $liked = true;
                $counterRepository->adjustLikeCount($id, 1);
            } else {
                $liked = false;
                if ($this->likeRepository->remove($user->id, $type, $id) === 1) {
                    $counterRepository->adjustLikeCount($id, -1);
                }
            }

            return ['liked' => $liked, 'like_count' => $counterRepository->freshLikeCount($id)];
        });
    }
}
