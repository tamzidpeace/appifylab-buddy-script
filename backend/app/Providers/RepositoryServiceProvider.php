<?php

declare(strict_types=1);

namespace App\Providers;

use App\Contracts\CommentContract;
use App\Contracts\LikeContract;
use App\Contracts\PostContract;
use App\Contracts\UserContract;
use App\Models\Comment;
use App\Models\Like;
use App\Models\Post;
use App\Models\User;
use App\Repositories\CommentRepository;
use App\Repositories\LikeRepository;
use App\Repositories\PostRepository;
use App\Repositories\UserRepository;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Http\Request;
use Illuminate\Support\ServiceProvider;

class RepositoryServiceProvider extends ServiceProvider
{
    /**
     * Bind each repository contract to its implementation, seeding the request params +
     * model instance the BaseRepository constructor expects (st-inventory-pos pattern).
     * Services are concrete classes whose contract dependencies the container auto-wires.
     */
    public function register(): void
    {
        $this->app->bind(UserContract::class, fn (Application $app) => new UserRepository($app->make(Request::class)->all(), $app->make(User::class)));
        $this->app->bind(PostContract::class, fn (Application $app) => new PostRepository($app->make(Request::class)->all(), $app->make(Post::class)));
        $this->app->bind(CommentContract::class, fn (Application $app) => new CommentRepository($app->make(Request::class)->all(), $app->make(Comment::class)));
        $this->app->bind(LikeContract::class, fn (Application $app) => new LikeRepository($app->make(Request::class)->all(), $app->make(Like::class)));
    }
}
