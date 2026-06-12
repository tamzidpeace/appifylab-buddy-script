<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Comments;

use App\Http\Requests\StoreCommentRequest;
use App\Http\Resources\CommentResource;
use App\Models\Post;
use App\Services\CommentService;
use Illuminate\Http\JsonResponse;

final class StoreCommentController
{
    public function __construct(private readonly CommentService $commentService) {}

    /**
     * Comment or 1-level reply on a visible post (404 on another user's private post,
     * 422 when the parent isn't a top-level comment of the same post).
     */
    public function __invoke(StoreCommentRequest $request, Post $post): JsonResponse
    {
        abort_unless($request->user()->can('view', $post), 404);

        $comment = $this->commentService->create($request->user(), $post, $request->toDto());

        return CommentResource::make($comment)->response()->setStatusCode(201);
    }
}
