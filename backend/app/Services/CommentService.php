<?php

declare(strict_types=1);

namespace App\Services;

use App\Contracts\CommentContract;
use App\Contracts\LikeContract;
use App\Contracts\PostContract;
use App\Data\CreateCommentData;
use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CommentService
{
    public function __construct(
        protected CommentContract $commentRepository,
        protected PostContract $postRepository,
        protected LikeContract $likeRepository,
    ) {}

    /**
     * One comment page: the repository returns top-level comments (newest-first) with
     * replies nested (oldest-first); like state is hydrated over parents + replies
     * together in one batch.
     *
     * @return array{comments: Collection<int, Comment>, next_cursor: string|null}
     */
    public function page(Post $post, User $viewer, ?string $cursor): array
    {
        $page = $this->commentRepository->topLevelPage($post->id, $cursor);

        /** @var Collection<int, Comment> $flattened */
        $flattened = new Collection;
        foreach ($page['comments'] as $comment) {
            $flattened->push($comment);
            foreach ($comment->replies as $reply) {
                $flattened->push($reply);
            }
        }

        $this->likeRepository->attachState($flattened, 'comment', $viewer->id);

        return $page;
    }

    /**
     * One reply level max: parent_id must reference a top-level comment of the same post,
     * 422 otherwise (PLAN.md §6). comment_count counts replies too and is incremented in
     * the same transaction.
     */
    public function create(User $user, Post $post, CreateCommentData $data): Comment
    {
        if ($data->parent_id !== null && $this->commentRepository->findTopLevelParent($post->id, $data->parent_id) === null) {
            throw ValidationException::withMessages([
                'parent_id' => 'Replies must target a top-level comment on this post.',
            ]);
        }

        $comment = DB::transaction(function () use ($user, $post, $data) {
            $comment = $this->commentRepository->create([
                'post_id' => $post->id,
                'user_id' => $user->id,
                'parent_id' => $data->parent_id,
                'body' => $data->body,
            ]);

            $this->postRepository->adjustCommentCount($post->id, 1);

            return $comment;
        });

        $comment = $comment->refresh();
        $comment->setRelation('author', $user);
        $comment->setRelation('replies', new Collection);
        $comment->setAttribute('liked_by_me', false);
        $comment->setAttribute('likers_preview', []);

        return $comment;
    }
}
