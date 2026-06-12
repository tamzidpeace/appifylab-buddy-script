<?php

declare(strict_types=1);

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

final class ReconcileCounters extends Command
{
    protected $signature = 'counters:reconcile';

    protected $description = 'Recompute denormalized like/comment counters from source-of-truth rows';

    /**
     * Drift backstop for the write-time counter updates (PLAN.md §6): full
     * correlated-subquery rewrite — fine at demo scale, the chunked variant for real
     * scale is an ARCHITECTURE.md note. Also the seeder's final step, since chunked
     * bulk inserts bypass the increment path.
     */
    public function handle(): int
    {
        DB::statement(<<<'SQL'
            UPDATE posts SET
                like_count = (
                    SELECT COUNT(*) FROM likes
                    WHERE likes.likeable_type = 'post' AND likes.likeable_id = posts.id
                ),
                comment_count = (
                    SELECT COUNT(*) FROM comments WHERE comments.post_id = posts.id
                )
        SQL);

        DB::statement(<<<'SQL'
            UPDATE comments SET
                like_count = (
                    SELECT COUNT(*) FROM likes
                    WHERE likes.likeable_type = 'comment' AND likes.likeable_id = comments.id
                )
        SQL);

        $this->info('Counters reconciled.');

        return self::SUCCESS;
    }
}
