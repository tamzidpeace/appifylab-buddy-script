<?php

declare(strict_types=1);

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * No-op filter scope used by BaseRepository; models may override scopeFilter.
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
