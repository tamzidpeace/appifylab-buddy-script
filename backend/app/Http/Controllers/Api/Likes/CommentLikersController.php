<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Likes;

use App\Contracts\LikeContract;
use App\Http\Resources\UserResource;
use App\Models\Comment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CommentLikersController
{
    public function __construct(private readonly LikeContract $likeRepository) {}

    /**
     * "Who liked" for a comment, newest first, cursor-paginated; gated through its
     * post's visibility.
     */
    public function __invoke(Request $request, Comment $comment): JsonResponse
    {
        $comment->loadMissing('post');
        abort_unless($request->user()->can('view', $comment->post), 404);

        $cursor = $request->query('cursor');
        $page = $this->likeRepository->likersPage('comment', $comment->id, is_string($cursor) ? $cursor : null);

        return response()->json([
            'data' => UserResource::collection($page['users']),
            'next_cursor' => $page['next_cursor'],
        ]);
    }
}
