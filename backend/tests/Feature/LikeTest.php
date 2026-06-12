<?php

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Support\Facades\DB;

it('toggles a post like with exactly-once counters', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create();

    $this->actingAs($user)->postJson("/api/posts/{$post->id}/like")
        ->assertOk()
        ->assertJson(['liked' => true, 'like_count' => 1]);
    expect($post->refresh()->like_count)->toBe(1)
        ->and($post->likes()->count())->toBe(1);

    $this->actingAs($user)->postJson("/api/posts/{$post->id}/like")
        ->assertOk()
        ->assertJson(['liked' => false, 'like_count' => 0]);
    expect($post->refresh()->like_count)->toBe(0)
        ->and($post->likes()->count())->toBe(0);

    $this->actingAs($user)->postJson("/api/posts/{$post->id}/like")
        ->assertOk()
        ->assertJson(['liked' => true, 'like_count' => 1]);
});

it('keeps the counter in lockstep with rows when a duplicate like sneaks in', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create();

    $this->actingAs($user)->postJson("/api/posts/{$post->id}/like")->assertOk();

    $duplicate = DB::table('likes')->insertOrIgnore([
        'user_id' => $user->id,
        'likeable_type' => 'post',
        'likeable_id' => $post->id,
        'created_at' => now(),
    ]);

    expect($duplicate)->toBe(0)
        ->and($post->likes()->count())->toBe(1)
        ->and($post->refresh()->like_count)->toBe(1);
});

it('toggles a comment like with exactly-once counters', function () {
    $user = User::factory()->create();
    $comment = Comment::factory()->create();

    $this->actingAs($user)->postJson("/api/comments/{$comment->id}/like")
        ->assertOk()
        ->assertJson(['liked' => true, 'like_count' => 1]);
    expect($comment->refresh()->like_count)->toBe(1);

    $this->actingAs($user)->postJson("/api/comments/{$comment->id}/like")
        ->assertOk()
        ->assertJson(['liked' => false, 'like_count' => 0]);
    expect($comment->refresh()->like_count)->toBe(0);
});

it('hydrates liked_by_me and likers_preview per viewer in the feed', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $post = Post::factory()->for($bob, 'author')->create();

    $this->actingAs($alice)->postJson("/api/posts/{$post->id}/like")->assertOk();

    $aliceRow = collect($this->actingAs($alice)->getJson('/api/posts')->json('data'))->firstWhere('id', $post->id);
    expect($aliceRow['liked_by_me'])->toBeTrue()
        ->and(collect($aliceRow['likers_preview'])->pluck('id'))->toContain($alice->id);

    $bobRow = collect($this->actingAs($bob)->getJson('/api/posts')->json('data'))->firstWhere('id', $post->id);
    expect($bobRow['liked_by_me'])->toBeFalse()
        ->and(collect($bobRow['likers_preview'])->pluck('id'))->toContain($alice->id);
});

it('lists likers newest-first with cursor pagination', function () {
    $post = Post::factory()->create();
    $users = User::factory(25)->create();

    foreach ($users as $user) {
        $this->actingAs($user)->postJson("/api/posts/{$post->id}/like")->assertOk();
    }

    $first = $this->actingAs($users->first())->getJson("/api/posts/{$post->id}/likers")->assertOk()->json();
    expect($first['data'])->toHaveCount(20)
        ->and($first['next_cursor'])->not->toBeNull();

    $second = $this->actingAs($users->first())->getJson("/api/posts/{$post->id}/likers?cursor=".$first['next_cursor'])->json();
    expect($second['data'])->toHaveCount(5)
        ->and($second['next_cursor'])->toBeNull();

    $ids = collect([...$first['data'], ...$second['data']])->pluck('id');
    expect($ids->duplicates())->toBeEmpty()
        ->and($ids->sort()->values()->all())->toBe($users->pluck('id')->sort()->values()->all());
});
