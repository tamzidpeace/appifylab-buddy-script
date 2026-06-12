<?php

use App\Models\Post;
use App\Models\User;
use Carbon\CarbonImmutable;

/**
 * Regression-tests the UNION ALL arm predicates (PLAN.md §6): the author's public posts
 * must not duplicate across arms, ties on created_at must break on id, and walking the
 * cursor must produce no duplicates or gaps.
 */
it('paginates the feed newest-first with no duplicates or gaps across pages', function () {
    $me = User::factory()->create();
    $other = User::factory()->create();
    $base = CarbonImmutable::parse('2026-01-01 12:00:00+00');

    $visible = collect();
    foreach (range(1, 4) as $i) {
        $visible->push(Post::factory()->for($me, 'author')->create(['created_at' => $base->subMinutes($i), 'updated_at' => $base->subMinutes($i)]));
    }
    foreach (range(1, 3) as $i) {
        $visible->push(Post::factory()->private()->for($me, 'author')->create(['created_at' => $base->subHours($i), 'updated_at' => $base->subHours($i)]));
    }
    foreach (range(1, 2) as $i) {
        $visible->push(Post::factory()->for($other, 'author')->create(['created_at' => $base->subDays($i), 'updated_at' => $base->subDays($i)]));
    }
    foreach (range(1, 4) as $i) {
        $visible->push(Post::factory()->for($other, 'author')->create(['created_at' => $base, 'updated_at' => $base]));
    }

    $hidden = Post::factory()->private()->count(2)->for($other, 'author')->create(['created_at' => $base, 'updated_at' => $base]);

    $expectedOrder = $visible
        ->sortBy([['created_at', 'desc'], ['id', 'desc']])
        ->pluck('id')
        ->values();

    $first = $this->actingAs($me)->getJson('/api/posts')->assertOk()->json();
    expect($first['data'])->toHaveCount(10)
        ->and($first['next_cursor'])->not->toBeNull();

    $second = $this->actingAs($me)->getJson('/api/posts?cursor='.$first['next_cursor'])->assertOk()->json();
    expect($second['data'])->toHaveCount(3)
        ->and($second['next_cursor'])->toBeNull();

    $returned = collect([...$first['data'], ...$second['data']])->pluck('id');

    expect($returned->all())->toBe($expectedOrder->all())
        ->and($returned->duplicates())->toBeEmpty()
        ->and($returned->intersect($hidden->pluck('id')))->toBeEmpty();
});

it('treats a malformed cursor as the first page instead of erroring', function () {
    $me = User::factory()->create();
    Post::factory()->for($me, 'author')->create();

    $this->actingAs($me)->getJson('/api/posts?cursor=not-a-cursor')
        ->assertOk()
        ->assertJsonCount(1, 'data');
});
