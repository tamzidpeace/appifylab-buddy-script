<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Likes;

use App\Models\Comment;
use App\Services\LikeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ToggleCommentLikeController
{
    public function __construct(private readonly LikeService $likeService) {}

    /**
     * Like/unlike toggle on a comment, gated through its post's visibility.
     */
    public function __invoke(Request $request, Comment $comment): JsonResponse
    {
        $comment->loadMissing('post');
        abort_unless($request->user()->can('view', $comment->post), 404);

        return response()->json($this->likeService->toggle($request->user(), $comment));
    }
}
