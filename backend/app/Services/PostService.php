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
     * Create the post, then attach the optional image to its Media Library collection
     * (stored on MinIO/s3; the queued "display" conversion resizes + optimizes it). The
     * returned model is contract-shaped with empty like state and its media loaded so the
     * resource resolves image_url without a lazy query.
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
     * Polymorphic likes carry no FK (PLAN.md §6), so the post's likes and its comments'
     * likes are removed in the same transaction as the post; comments cascade via their
     * post_id FK, and Media Library purges the image + conversions from disk on model
     * deletion (InteractsWithMedia), so no manual file cleanup is needed.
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
