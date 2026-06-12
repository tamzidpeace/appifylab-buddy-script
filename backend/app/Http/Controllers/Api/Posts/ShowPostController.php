<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Posts;

use App\Http\Resources\PostResource;
use App\Models\Post;
use App\Services\FeedService;
use Illuminate\Http\Request;

final class ShowPostController
{
    public function __construct(private readonly FeedService $feedService) {}

    /**
     * Policy-gated show — another user's private post 404s (existence is never
     * confirmed), per the contract.
     */
    public function __invoke(Request $request, Post $post): PostResource
    {
        abort_unless($request->user()->can('view', $post), 404);

        return PostResource::make($this->feedService->hydrate($post, $request->user()));
    }
}
