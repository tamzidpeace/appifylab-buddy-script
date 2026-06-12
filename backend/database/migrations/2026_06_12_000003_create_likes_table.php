<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Polymorphic likes (post | comment, via the enforced morph map). The unique index
     * blocks double-likes at the DB level and — user_id leading — also serves the batched
     * liked_by_me lookup; the target index serves "who liked" with newest-first keyset
     * pagination baked in (PLAN.md §6).
     */
    public function up(): void
    {
        Schema::create('likes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('likeable_type');
            $table->unsignedBigInteger('likeable_id');
            $table->timestampTz('created_at')->useCurrent();

            $table->unique(['user_id', 'likeable_type', 'likeable_id'], 'likes_unique_idx');
        });

        DB::statement('CREATE INDEX likes_target_idx ON likes (likeable_type, likeable_id, created_at DESC, id DESC)');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('likes');
    }
};
