<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Posts with denormalized counters. The partial index serves the public feed arm,
     * the author index serves the "my own posts" arm; the CHECK constraint guards
     * visibility at the DB level without a native PG enum (PLAN.md §6).
     */
    public function up(): void
    {
        Schema::create('posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('body')->nullable();
            $table->string('visibility')->default('public');
            $table->integer('like_count')->default(0);
            $table->integer('comment_count')->default(0);
            $table->timestampsTz();
        });

        DB::statement("ALTER TABLE posts ADD CONSTRAINT posts_visibility_check CHECK (visibility IN ('public', 'private'))");
        DB::statement("CREATE INDEX posts_public_feed_idx ON posts (created_at DESC, id DESC) WHERE visibility = 'public'");
        DB::statement('CREATE INDEX posts_author_feed_idx ON posts (user_id, created_at DESC, id DESC)');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('posts');
    }
};
