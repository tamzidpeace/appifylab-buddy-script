<?php

declare(strict_types=1);

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Passthrough filter scope so BaseRepository's generic find/all/paginate stay identical
 * to st-inventory-pos. This app's hot reads use keyset cursors (feed, comments, likers)
 * rather than the generic query-string filters, so the default is a no-op; a model can
 * override scopeFilter to apply request-driven constraints on its index endpoints.
 */
trait Filterable
{
    /**
     * @template TModelScope of Model
     *
     * @param  Builder<TModelScope>  $query
     * @param  array<string, mixed>  $params
     * @return Builder<TModelScope>
     */
    public function scopeFilter(Builder $query, array $params): Builder
    {
        return $query;
    }
}
