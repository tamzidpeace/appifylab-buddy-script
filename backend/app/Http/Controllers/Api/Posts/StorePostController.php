<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Posts;

use App\Http\Requests\StorePostRequest;
use App\Http\Resources\PostResource;
use App\Services\PostService;
use Illuminate\Http\JsonResponse;

final class StorePostController
{
    public function __construct(private readonly PostService $postService) {}

    /**
     * Create a post (multipart when an image rides along) and return it
     * contract-shaped with empty like state.
     */
    public function __invoke(StorePostRequest $request): JsonResponse
    {
        $post = $this->postService->create($request->user(), $request->toDto());

        return PostResource::make($post)->response()->setStatusCode(201);
    }
}
