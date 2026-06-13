<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Polymorphic likes (post or comment) with a unique index blocking double-likes and a target index for "who liked".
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
