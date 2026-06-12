<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Likes;

use App\Contracts\LikeContract;
use App\Http\Resources\UserResource;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PostLikersController
{
    public function __construct(private readonly LikeContract $likeRepository) {}

    /**
     * "Who liked" for a post, newest first, cursor-paginated; visibility-gated like
     * every other per-post endpoint.
     */
    public function __invoke(Request $request, Post $post): JsonResponse
    {
        abort_unless($request->user()->can('view', $post), 404);

        $cursor = $request->query('cursor');
        $page = $this->likeRepository->likersPage('post', $post->id, is_string($cursor) ? $cursor : null);

        return response()->json([
            'data' => UserResource::collection($page['users']),
            'next_cursor' => $page['next_cursor'],
        ]);
    }
}
