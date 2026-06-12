<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Posts;

use App\Http\Resources\PostResource;
use App\Services\FeedService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ListPostsController
{
    public function __construct(private readonly FeedService $feedService) {}

    /**
     * The feed: public posts + the viewer's own private posts, newest first,
     * cursor-paginated ({data, next_cursor} per the contract).
     */
    public function __invoke(Request $request): JsonResponse
    {
        $cursor = $request->query('cursor');
        $page = $this->feedService->feed($request->user(), is_string($cursor) ? $cursor : null);

        return response()->json([
            'data' => PostResource::collection($page['posts']),
            'next_cursor' => $page['next_cursor'],
        ]);
    }
}
