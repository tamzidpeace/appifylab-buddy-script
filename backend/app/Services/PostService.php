<?php

declare(strict_types=1);

namespace App\Services;

use App\Contracts\CommentContract;
use App\Contracts\LikeContract;
use App\Contracts\PostContract;
use App\Data\CreatePostData;
use App\Models\Post;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PostService
{
    public function __construct(
        protected PostContract $postRepository,
        protected CommentContract $commentRepository,
        protected LikeContract $likeRepository,
    ) {}

    /**
     * Create the post, attach the optional image, and return it with media loaded and empty like state.
     */
    public function create(User $user, CreatePostData $data): Post
    {
        $post = $this->postRepository->create([
            'user_id' => $user->id,
            'body' => $data->body,
            'visibility' => $data->visibility,
        ]);

        if ($post === null) {
            throw new RuntimeException('Failed to create the post.');
        }

        if ($data->image !== null) {
            $post->addMedia($data->image)->toMediaCollection('image');
        }

        $post = $post->refresh();
        $post->load('media');
        $post->setRelation('author', $user);
        $post->setAttribute('liked_by_me', false);
        $post->setAttribute('likers_preview', []);

        return $post;
    }

    /**
     * Delete the post with its likes and its comments' likes in one transaction; comments cascade and media is purged on deletion.
     */
    public function delete(Post $post): void
    {
        DB::transaction(function () use ($post) {
            $commentIds = $this->commentRepository->idsForPost($post->id);

            $this->likeRepository->deleteForLikeable('post', [$post->id]);
            $this->likeRepository->deleteForLikeable('comment', $commentIds);

            $this->postRepository->delete($post->id);
        });
    }
}
