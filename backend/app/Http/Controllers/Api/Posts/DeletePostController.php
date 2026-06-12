<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Posts;

use App\Models\Post;
use App\Services\PostService;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

final class DeletePostController
{
    public function __construct(private readonly PostService $postService) {}

    /**
     * Author-only delete (403 otherwise, enforced by PostPolicy server-side).
     */
    public function __invoke(Post $post): Response
    {
        Gate::authorize('delete', $post);

        $this->postService->delete($post);

        return response()->noContent();
    }
}
