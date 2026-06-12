<?php

namespace Database\Factories;

use App\Enums\PostVisibility;
use App\Models\Post;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Post>
 */
class PostFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $createdAt = fake()->dateTimeBetween('-180 days');

        return [
            'user_id' => User::factory(),
            'body' => fake()->paragraph(),
            'visibility' => PostVisibility::Public,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ];
    }

    /**
     * Mark the post private (author-only visibility).
     */
    public function private(): static
    {
        return $this->state(fn (array $attributes) => [
            'visibility' => PostVisibility::Private,
        ]);
    }
}
