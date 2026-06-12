<?php

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Support\Facades\DB;

it('recomputes drifted post and comment counters from the source rows', function () {
    $post = Post::factory()->create(['like_count' => 99, 'comment_count' => 0]);
    $comment = Comment::factory()->for($post, 'post')->create(['like_count' => 99]);
    $users = User::factory(3)->create();

    foreach ($users as $user) {
        DB::table('likes')->insert([
            'user_id' => $user->id,
            'likeable_type' => 'post',
            'likeable_id' => $post->id,
            'created_at' => now(),
        ]);
    }
    DB::table('likes')->insert([
        'user_id' => $users->first()->id,
        'likeable_type' => 'comment',
        'likeable_id' => $comment->id,
        'created_at' => now(),
    ]);

    $this->artisan('counters:reconcile')->assertSuccessful();

    expect($post->refresh()->like_count)->toBe(3)
        ->and($post->comment_count)->toBe(1)
        ->and($comment->refresh()->like_count)->toBe(1);
});

it('zeroes counters that have no backing rows', function () {
    $post = Post::factory()->create(['like_count' => 42, 'comment_count' => 7]);

    $this->artisan('counters:reconcile')->assertSuccessful();

    expect($post->refresh()->like_count)->toBe(0)
        ->and($post->comment_count)->toBe(0);
});
