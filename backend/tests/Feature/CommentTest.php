<?php

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Carbon\CarbonImmutable;

it('creates a top-level comment and increments comment_count', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create();

    $this->actingAs($user)->postJson("/api/posts/{$post->id}/comments", ['body' => 'Nice post!'])
        ->assertCreated()
        ->assertJsonPath('body', 'Nice post!')
        ->assertJsonPath('parent_id', null)
        ->assertJsonPath('author.id', $user->id)
        ->assertJsonPath('replies', []);

    expect($post->refresh()->comment_count)->toBe(1);
});

it('creates a 1-level reply that also counts toward comment_count', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create();
    $parent = Comment::factory()->for($post, 'post')->create();

    $this->actingAs($user)->postJson("/api/posts/{$post->id}/comments", [
        'body' => 'Replying!',
        'parent_id' => $parent->id,
    ])
        ->assertCreated()
        ->assertJsonPath('parent_id', $parent->id);

    expect($post->refresh()->comment_count)->toBe(1);
});

it('rejects a reply to a reply with 422', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create();
    $parent = Comment::factory()->for($post, 'post')->create();
    $reply = Comment::factory()->for($post, 'post')->create(['parent_id' => $parent->id]);

    $this->actingAs($user)->postJson("/api/posts/{$post->id}/comments", [
        'body' => 'Too deep!',
        'parent_id' => $reply->id,
    ])->assertUnprocessable()->assertJsonValidationErrors('parent_id');
});

it('rejects a parent comment that belongs to another post with 422', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create();
    $foreignParent = Comment::factory()->create();

    $this->actingAs($user)->postJson("/api/posts/{$post->id}/comments", [
        'body' => 'Wrong thread!',
        'parent_id' => $foreignParent->id,
    ])->assertUnprocessable()->assertJsonValidationErrors('parent_id');
});

it('lists top-level comments newest-first with nested oldest-first replies and paginates', function () {
    $viewer = User::factory()->create();
    $post = Post::factory()->create();
    $base = CarbonImmutable::parse('2026-01-01 12:00:00+00');

    $topLevel = collect(range(1, 12))->map(fn (int $i) => Comment::factory()
        ->for($post, 'post')
        ->create(['created_at' => $base->addMinutes($i), 'updated_at' => $base->addMinutes($i)]));

    $newest = $topLevel->last();
    $replies = collect(range(1, 3))->map(fn (int $i) => Comment::factory()
        ->for($post, 'post')
        ->create([
            'parent_id' => $newest->id,
            'created_at' => $base->addHours(1)->addMinutes($i),
            'updated_at' => $base->addHours(1)->addMinutes($i),
        ]));

    $first = $this->actingAs($viewer)->getJson("/api/posts/{$post->id}/comments")->assertOk()->json();
    expect($first['data'])->toHaveCount(10)
        ->and($first['next_cursor'])->not->toBeNull();

    $expectedFirstPage = $topLevel->sortByDesc('created_at')->take(10)->pluck('id')->values()->all();
    expect(collect($first['data'])->pluck('id')->all())->toBe($expectedFirstPage);

    $newestRow = collect($first['data'])->firstWhere('id', $newest->id);
    expect(collect($newestRow['replies'])->pluck('id')->all())->toBe($replies->pluck('id')->all())
        ->and($newestRow['replies'][0]['parent_id'])->toBe($newest->id)
        ->and($newestRow['replies'][0]['replies'])->toBe([]);

    $second = $this->actingAs($viewer)->getJson("/api/posts/{$post->id}/comments?cursor=".$first['next_cursor'])->json();
    expect($second['data'])->toHaveCount(2)
        ->and($second['next_cursor'])->toBeNull();
});

it('lists comment likers', function () {
    $comment = Comment::factory()->create();
    $fans = User::factory(3)->create();

    foreach ($fans as $fan) {
        $this->actingAs($fan)->postJson("/api/comments/{$comment->id}/like")->assertOk();
    }

    $likers = $this->actingAs($fans->first())->getJson("/api/comments/{$comment->id}/likers")->assertOk()->json();
    expect(collect($likers['data'])->pluck('id')->sort()->values()->all())
        ->toBe($fans->pluck('id')->sort()->values()->all());
});
