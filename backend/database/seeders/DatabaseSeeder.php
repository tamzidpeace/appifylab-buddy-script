<?php

namespace Database\Seeders;

use App\Enums\PostVisibility;
use App\Models\Post;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Throwable;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    private const POSTS = 10_000;

    private const POST_CHUNK = 500;

    private const COMMENTED_POSTS = 1_500;

    private const POST_LIKE_PAIRS = 45_000;

    private const COMMENT_LIKE_PAIRS = 6_000;

    private const SHOWCASE_IMAGE_POSTS = 24;

    /** @var list<string> Template avatars served by the SPA (PLAN.md §6 avatar provenance). */
    private const AVATARS = [
        '/assets/images/people1.png',
        '/assets/images/people2.png',
        '/assets/images/people3.png',
        '/assets/images/card_ppl1.png',
        '/assets/images/card_ppl2.png',
        '/assets/images/card_ppl3.png',
        '/assets/images/card_ppl4.png',
        '/assets/images/chat_profile.png',
        '/assets/images/chat_profile1.png',
        '/assets/images/profile-1.png',
    ];

    /**
     * Demo-scale dataset proving the read path (PLAN.md §10): ~10k posts with comments,
     * replies and likes — all via chunked bulk inserts that bypass the write-time counter
     * increments, so the final step reconciles counters through the same command the
     * scheduler runs nightly (doubles as on-camera proof that path works). A handful of
     * the newest posts then get a real image via Media Library.
     */
    public function run(): void
    {
        $userIds = $this->seedUsers();
        $postIds = $this->seedPosts($userIds);
        $commentIds = $this->seedComments($userIds, $postIds);
        $this->seedLikes($userIds, $postIds, $commentIds);

        Artisan::call('counters:reconcile');
        $this->command->info('Counters reconciled (counters:reconcile).');

        $this->seedShowcaseImages();
    }

    /**
     * Two known demo accounts + 58 fakes, all "password", template avatars round-robin.
     *
     * @return list<int>
     */
    private function seedUsers(): array
    {
        User::factory()->create([
            'first_name' => 'Alice',
            'last_name' => 'Rahman',
            'email' => 'alice@example.com',
            'avatar_path' => '/assets/images/profile.png',
        ]);

        User::factory()->create([
            'first_name' => 'Bob',
            'last_name' => 'Chowdhury',
            'email' => 'bob@example.com',
            'avatar_path' => '/assets/images/people1.png',
        ]);

        User::factory(58)
            ->sequence(fn ($sequence) => ['avatar_path' => self::AVATARS[$sequence->index % count(self::AVATARS)]])
            ->create();

        $this->command->info('Users seeded (alice@example.com / bob@example.com, password: "password").');

        return User::query()->pluck('id')->map(fn ($id) => (int) $id)->all();
    }

    /**
     * ~10k posts in chunked bulk inserts (never 10k create() calls), ~10% private,
     * created_at spread over the last 180 days. Images are attached separately via Media
     * Library in seedShowcaseImages().
     *
     * @param  list<int>  $userIds
     * @return list<int>
     */
    private function seedPosts(array $userIds): array
    {
        $now = Carbon::now();

        for ($offset = 0; $offset < self::POSTS; $offset += self::POST_CHUNK) {
            $rows = [];
            for ($i = 0; $i < self::POST_CHUNK; $i++) {
                $createdAt = $now->copy()
                    ->subSeconds(random_int(0, 180 * 24 * 60 * 60))
                    ->format('Y-m-d H:i:sP');

                $rows[] = [
                    'user_id' => $userIds[array_rand($userIds)],
                    'body' => fake()->paragraph(random_int(1, 4)),
                    'visibility' => random_int(1, 100) <= 10
                        ? PostVisibility::Private->value
                        : PostVisibility::Public->value,
                    'like_count' => 0,
                    'comment_count' => 0,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ];
            }
            DB::table('posts')->insert($rows);
        }

        $this->command->info(number_format(self::POSTS).' posts seeded.');

        return DB::table('posts')->pluck('id')->map(fn ($id) => (int) $id)->all();
    }

    /**
     * Top-level comments on a random ~15% of posts (1-3 each), then 1-2 replies under
     * ~35% of those — replies always reference a top-level parent of the same post.
     *
     * @param  list<int>  $userIds
     * @param  list<int>  $postIds
     * @return list<int>
     */
    private function seedComments(array $userIds, array $postIds): array
    {
        $sampled = collect($postIds)->shuffle()->take(self::COMMENTED_POSTS);
        $postTimes = DB::table('posts')
            ->whereIn('id', $sampled)
            ->pluck('created_at', 'id');

        $topLevel = [];
        foreach ($postTimes as $postId => $postCreatedAt) {
            $count = random_int(1, 3);
            for ($i = 0; $i < $count; $i++) {
                $createdAt = Carbon::parse((string) $postCreatedAt)
                    ->addMinutes(random_int(5, 7 * 24 * 60))
                    ->format('Y-m-d H:i:sP');

                $topLevel[] = [
                    'post_id' => (int) $postId,
                    'user_id' => $userIds[array_rand($userIds)],
                    'parent_id' => null,
                    'body' => fake()->sentence(random_int(6, 14)),
                    'like_count' => 0,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ];
            }
        }
        foreach (array_chunk($topLevel, 1_000) as $chunk) {
            DB::table('comments')->insert($chunk);
        }

        $parents = DB::table('comments')
            ->whereNull('parent_id')
            ->get(['id', 'post_id', 'created_at']);

        $replies = [];
        foreach ($parents as $parent) {
            if (random_int(1, 100) > 35) {
                continue;
            }
            $count = random_int(1, 2);
            for ($i = 0; $i < $count; $i++) {
                $createdAt = Carbon::parse((string) $parent->created_at)
                    ->addMinutes(random_int(2, 48 * 60))
                    ->format('Y-m-d H:i:sP');

                $replies[] = [
                    'post_id' => (int) $parent->post_id,
                    'user_id' => $userIds[array_rand($userIds)],
                    'parent_id' => (int) $parent->id,
                    'body' => fake()->sentence(random_int(4, 10)),
                    'like_count' => 0,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ];
            }
        }
        foreach (array_chunk($replies, 1_000) as $chunk) {
            DB::table('comments')->insert($chunk);
        }

        $this->command->info(number_format(count($topLevel)).' comments + '.number_format(count($replies)).' replies seeded.');

        return DB::table('comments')->pluck('id')->map(fn ($id) => (int) $id)->all();
    }

    /**
     * Random (user, target) like pairs bulk-inserted with insertOrIgnore — duplicate
     * pairs hit the unique index and are dropped, exactly like the runtime toggle path.
     *
     * @param  list<int>  $userIds
     * @param  list<int>  $postIds
     * @param  list<int>  $commentIds
     */
    private function seedLikes(array $userIds, array $postIds, array $commentIds): void
    {
        $now = Carbon::now();

        $pairs = [];
        for ($i = 0; $i < self::POST_LIKE_PAIRS; $i++) {
            $pairs[] = [
                'user_id' => $userIds[array_rand($userIds)],
                'likeable_type' => 'post',
                'likeable_id' => $postIds[array_rand($postIds)],
                'created_at' => $now->copy()->subSeconds(random_int(0, 60 * 24 * 60 * 60))->format('Y-m-d H:i:sP'),
            ];
        }
        for ($i = 0; $i < self::COMMENT_LIKE_PAIRS; $i++) {
            $pairs[] = [
                'user_id' => $userIds[array_rand($userIds)],
                'likeable_type' => 'comment',
                'likeable_id' => $commentIds[array_rand($commentIds)],
                'created_at' => $now->copy()->subSeconds(random_int(0, 60 * 24 * 60 * 60))->format('Y-m-d H:i:sP'),
            ];
        }

        foreach (array_chunk($pairs, 2_000) as $chunk) {
            DB::table('likes')->insertOrIgnore($chunk);
        }

        $this->command->info('Likes seeded ('.number_format(count($pairs)).' pairs before dedupe).');
    }

    /**
     * Attach a bundled template image to the newest posts through the same Media Library
     * `image` collection user uploads use (stored on MinIO, conversions on Horizon), so
     * the top of the feed shows real images in the demo. preservingOriginal keeps the
     * bundled asset files intact. Kept small so `migrate:fresh --seed` stays fast — raise
     * SHOWCASE_IMAGE_POSTS for wider coverage.
     */
    private function seedShowcaseImages(): void
    {
        $assets = ['timeline_img.png', 'post_img.png', 'friends_img.png'];

        $posts = Post::query()
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(self::SHOWCASE_IMAGE_POSTS)
            ->get();

        $attached = 0;
        foreach ($posts as $index => $post) {
            $asset = __DIR__.'/assets/'.$assets[$index % count($assets)];
            try {
                $post->addMedia($asset)->preservingOriginal()->toMediaCollection('image');
                $attached++;
            } catch (Throwable $e) {
                $this->command->warn('Object storage unreachable ('.$e->getMessage().') — skipping showcase images.');
                break;
            }
        }

        $this->command->info($attached.' posts given a showcase image (Media Library → MinIO).');
    }
}
