<?php

use App\Models\Post;
use App\Models\User;

it('hides other users\' private posts from the feed but shows the viewer\'s own', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();

    $alicePublic = Post::factory()->for($alice, 'author')->create();
    $alicePrivate = Post::factory()->private()->for($alice, 'author')->create();
    $bobPublic = Post::factory()->for($bob, 'author')->create();

    $bobSees = collect($this->actingAs($bob)->getJson('/api/posts')->assertOk()->json('data'))->pluck('id');
    expect($bobSees)->toContain($alicePublic->id, $bobPublic->id)
        ->not->toContain($alicePrivate->id);

    $aliceSees = collect($this->actingAs($alice)->getJson('/api/posts')->assertOk()->json('data'))->pluck('id');
    expect($aliceSees)->toContain($alicePrivate->id, $alicePublic->id, $bobPublic->id);
});

it('404s another user\'s private post on direct fetch but serves it to the author', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $private = Post::factory()->private()->for($alice, 'author')->create();

    $this->actingAs($bob)->getJson("/api/posts/{$private->id}")->assertNotFound();

    $this->actingAs($alice)->getJson("/api/posts/{$private->id}")
        ->assertOk()
        ->assertJsonPath('id', $private->id)
        ->assertJsonPath('visibility', 'private')
        ->assertJsonPath('author.id', $alice->id);
});

it('gates likes, likers and comments of a private post behind the same 404', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $private = Post::factory()->private()->for($alice, 'author')->create();

    $this->actingAs($bob)->postJson("/api/posts/{$private->id}/like")->assertNotFound();
    $this->actingAs($bob)->getJson("/api/posts/{$private->id}/likers")->assertNotFound();
    $this->actingAs($bob)->getJson("/api/posts/{$private->id}/comments")->assertNotFound();
    $this->actingAs($bob)->postJson("/api/posts/{$private->id}/comments", ['body' => 'hi'])->assertNotFound();
});
