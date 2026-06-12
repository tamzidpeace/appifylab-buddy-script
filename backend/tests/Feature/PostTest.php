<?php

use App\Models\Comment;
use App\Models\Like;
use App\Models\Post;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

it('creates a text post', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->postJson('/api/posts', [
        'body' => 'Hello feed!',
        'visibility' => 'public',
    ])
        ->assertCreated()
        ->assertJsonPath('body', 'Hello feed!')
        ->assertJsonPath('visibility', 'public')
        ->assertJsonPath('author.id', $user->id)
        ->assertJsonPath('liked_by_me', false)
        ->assertJsonPath('like_count', 0)
        ->assertJsonPath('image_url', null);

    expect(Post::query()->where('user_id', $user->id)->where('body', 'Hello feed!')->exists())->toBeTrue();
});

it('creates a private image post and attaches it to the media library', function () {
    Storage::fake();
    $user = User::factory()->create();

    $response = $this->actingAs($user)
        ->withHeader('Accept', 'application/json')
        ->post('/api/posts', [
            'body' => 'With a picture',
            'image' => UploadedFile::fake()->image('photo.jpg', 1200, 800),
            'visibility' => 'private',
        ]);

    $response->assertCreated()
        ->assertJsonPath('visibility', 'private');
    expect($response->json('image_url'))->toBeString()->not->toBe('');

    $post = Post::query()->firstOrFail();
    expect($post->getMedia('image'))->toHaveCount(1)
        ->and($post->getFirstMedia('image')->getPath())->not->toBeNull();
    Storage::assertExists($post->getFirstMedia('image')->getPathRelativeToRoot());
});

it('rejects a post with neither body nor image', function () {
    $this->actingAs(User::factory()->create())
        ->postJson('/api/posts', ['visibility' => 'public'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('body');
});

it('rejects an invalid visibility value', function () {
    $this->actingAs(User::factory()->create())
        ->postJson('/api/posts', ['body' => 'hi', 'visibility' => 'friends'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('visibility');
});

it('lets the author delete a post and cleans up comments, likes and the image', function () {
    Storage::fake();
    $author = User::factory()->create();
    $fan = User::factory()->create();

    $post = Post::factory()->for($author, 'author')->create();
    $post->addMedia(UploadedFile::fake()->image('photo.jpg'))->toMediaCollection('image');
    $mediaPath = $post->getFirstMedia('image')->getPathRelativeToRoot();
    $comment = Comment::factory()->for($post, 'post')->for($fan, 'author')->create();

    $this->actingAs($fan)->postJson("/api/posts/{$post->id}/like")->assertOk();
    $this->actingAs($fan)->postJson("/api/comments/{$comment->id}/like")->assertOk();

    $this->actingAs($author)->deleteJson("/api/posts/{$post->id}")->assertNoContent();

    expect(Post::query()->whereKey($post->id)->exists())->toBeFalse()
        ->and(Comment::query()->where('post_id', $post->id)->exists())->toBeFalse()
        ->and(Like::query()->count())->toBe(0)
        ->and(Media::query()->count())->toBe(0);
    Storage::assertMissing($mediaPath);
});

it('forbids deleting someone else\'s post', function () {
    $author = User::factory()->create();
    $intruder = User::factory()->create();
    $post = Post::factory()->for($author, 'author')->create();

    $this->actingAs($intruder)->deleteJson("/api/posts/{$post->id}")->assertForbidden();

    expect(Post::query()->whereKey($post->id)->exists())->toBeTrue();
});
