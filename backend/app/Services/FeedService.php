<?php

declare(strict_types=1);

namespace App\Services;

use App\Contracts\LikeContract;
use App\Contracts\PostContract;
use App\Models\Post;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class FeedService
{
    public function __construct(
        protected PostContract $postRepository,
        protected LikeContract $likeRepository,
    ) {}

    /**
     * One feed page for the viewer: the repository builds the keyset UNION ALL page, then
     * like state (liked_by_me + likers_preview) is batch-hydrated over it.
     *
     * @return array{posts: Collection<int, Post>, next_cursor: string|null}
     */
    public function feed(User $viewer, ?string $cursor): array
    {
        $page = $this->postRepository->feedPage($viewer->id, $cursor);

        $this->likeRepository->attachState($page['posts'], 'post', $viewer->id);

        return $page;
    }

    /**
     * Hydrate like state onto a single already-authorized post (the show endpoint).
     */
    public function hydrate(Post $post, User $viewer): Post
    {
        $post->loadMissing('author', 'media');

        /** @var Collection<int, Post> $models */
        $models = new Collection([$post]);
        $this->likeRepository->attachState($models, 'post', $viewer->id);

        return $post;
    }
}
