<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\PostVisibility;
use App\Models\Post;
use App\Models\User;

final class PostPolicy
{
    /**
     * A post is visible to everyone when public, and only to its author when private.
     */
    public function view(User $user, Post $post): bool
    {
        return $post->visibility === PostVisibility::Public || $post->user_id === $user->id;
    }

    /**
     * Only the author may delete a post.
     */
    public function delete(User $user, Post $post): bool
    {
        return $post->user_id === $user->id;
    }
}
