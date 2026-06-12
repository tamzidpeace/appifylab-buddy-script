<?php

declare(strict_types=1);

namespace App\Contracts;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Pagination\LengthAwarePaginator;

interface RepositoryContract
{
    /**
     * @param  array<string>  $columns
     */
    public function find(int|string $id, array $columns = ['*']): Model;

    /**
     * @param  array<string>  $columns
     * @param  array<string, mixed>  $filter
     * @return Collection<int, Model>
     */
    public function all(array $columns = ['*'], array $filter = []): Collection;

    /**
     * @param  array<string>  $columns
     * @return LengthAwarePaginator<int, Model>
     */
    public function paginate(int $perPage = 25, array $columns = ['*']): LengthAwarePaginator;

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): ?Model;

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(int $id, array $data): ?Model;

    public function delete(int $id): bool;

    /**
     * @param  array<int, mixed>  $arguments
     */
    public function __call(string $method, array $arguments): mixed;
}
