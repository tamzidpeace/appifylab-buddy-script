<?php

use App\Http\Controllers\Api\Auth\CurrentUserController;
use App\Http\Controllers\Api\Comments\ListPostCommentsController;
use App\Http\Controllers\Api\Comments\StoreCommentController;
use App\Http\Controllers\Api\Likes\CommentLikersController;
use App\Http\Controllers\Api\Likes\PostLikersController;
use App\Http\Controllers\Api\Likes\ToggleCommentLikeController;
use App\Http\Controllers\Api\Likes\TogglePostLikeController;
use App\Http\Controllers\Api\Posts\DeletePostController;
use App\Http\Controllers\Api\Posts\ListPostsController;
use App\Http\Controllers\Api\Posts\ShowPostController;
use App\Http\Controllers\Api\Posts\StorePostController;
use Illuminate\Support\Facades\Route;

/*
 * The frozen API contract's data routes (PLAN.md §7) — one route per single-action
 * controller. The session-bound auth routes (register / login / logout) live in
 * routes/web.php so they ride the web group's session + CSRF stack while keeping
 * their /api/* paths — the canonical Sanctum SPA cookie-mode shape.
 */

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', CurrentUserController::class);

    Route::get('/posts', ListPostsController::class);
    Route::post('/posts', StorePostController::class)->middleware('throttle:writes');
    Route::get('/posts/{post}', ShowPostController::class);
    Route::delete('/posts/{post}', DeletePostController::class);

    Route::post('/posts/{post}/like', TogglePostLikeController::class)->middleware('throttle:likes');
    Route::get('/posts/{post}/likers', PostLikersController::class);

    Route::get('/posts/{post}/comments', ListPostCommentsController::class);
    Route::post('/posts/{post}/comments', StoreCommentController::class)->middleware('throttle:writes');

    Route::post('/comments/{comment}/like', ToggleCommentLikeController::class)->middleware('throttle:likes');
    Route::get('/comments/{comment}/likers', CommentLikersController::class);
});
