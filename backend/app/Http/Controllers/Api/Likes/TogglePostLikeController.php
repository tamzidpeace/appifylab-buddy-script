<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Likes;

use App\Models\Post;
use App\Services\LikeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class TogglePostLikeController
{
    public function __construct(private readonly LikeService $likeService) {}

    /**
     * Idempotent like/unlike toggle returning post-toggle state + fresh count;
     * gated by post visibility (404 on another user's private post).
     */
    public function __invoke(Request $request, Post $post): JsonResponse
    {
        abort_unless($request->user()->can('view', $post), 404);

        return response()->json($this->likeService->toggle($request->user(), $post));
    }
}
