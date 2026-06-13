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
     * Toggle a like and adjust the counter only when a row was actually inserted or deleted, in one transaction.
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
