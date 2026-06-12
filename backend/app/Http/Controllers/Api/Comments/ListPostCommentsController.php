<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Comments;

use App\Http\Resources\CommentResource;
use App\Models\Post;
use App\Services\CommentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ListPostCommentsController
{
    public function __construct(private readonly CommentService $commentService) {}

    /**
     * Top-level comments newest-first (cursor-paginated) with replies nested in full,
     * oldest-first; 404 on another user's private post.
     */
    public function __invoke(Request $request, Post $post): JsonResponse
    {
        abort_unless($request->user()->can('view', $post), 404);

        $cursor = $request->query('cursor');
        $page = $this->commentService->page($post, $request->user(), is_string($cursor) ? $cursor : null);

        return response()->json([
            'data' => CommentResource::collection($page['comments']),
            'next_cursor' => $page['next_cursor'],
        ]);
    }
}
