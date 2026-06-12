<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Contracts\RepositoryContract;
use BadMethodCallException;
use Exception;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * @template TModel of Model
 */
abstract class BaseRepository implements RepositoryContract
{
    /** @var array<int, string|Scope<Model>> */
    protected array $excludeGlobalScopes = [];

    /**
     * @param  array<string, mixed>  $searchParams
     * @param  TModel|null  $model
     */
    public function __construct(protected array $searchParams, protected ?Model $model) {}

    /**
     * Retrieve a model by its primary key.
     *
     * @param  array<string>  $columns
     * @return TModel
     */
    public function find(int|string $id, array $columns = ['*']): Model
    {
        return $this->model
            ->query()
            ->when(count($this->excludeGlobalScopes), fn (Builder $query) => $query->withoutGlobalScopes($this->excludeGlobalScopes))
            ->filter($this->searchParams)
            ->findOrFail($id, $columns);
    }

    /**
     * Get all records from the database.
     *
     * @param  array<string>  $columns
     * @param  array<string, mixed>  $filter
     * @return Collection<int, TModel>
     */
    public function all(array $columns = ['*'], array $filter = []): Collection
    {
        return $this->model
            ->query()
            ->when(count($this->excludeGlobalScopes), fn (Builder $query) => $query->withoutGlobalScopes($this->excludeGlobalScopes))
            ->filter($this->searchParams)
            ->get($columns);
    }

    /**
     * Retrieve a paginated list of records from the database.
     *
     * @param  array<string>  $columns
     * @return LengthAwarePaginator<int, TModel>
     */
    public function paginate(int $perPage = 25, array $columns = ['*']): LengthAwarePaginator
    {
        return $this->model
            ->query()
            ->when(count($this->excludeGlobalScopes), fn (Builder $query) => $query->withoutGlobalScopes($this->excludeGlobalScopes))
            ->filter($this->searchParams)
            ->paginate($perPage, $columns);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return TModel|null
     */
    public function create(array $data): ?Model
    {
        return $this->model->query()->create($data);
    }

    /**
     * Update a model in the database.
     *
     * @param  array<string, mixed>  $data
     * @return TModel|null
     */
    public function update(int $id, array $data): ?Model
    {
        $model = $this->model
            ->query()
            ->when(count($this->excludeGlobalScopes), fn (Builder $query) => $query->withoutGlobalScopes($this->excludeGlobalScopes))
            ->findOrFail($id);

        if (! $model->update($data)) {
            return null;
        }

        return $model->refresh();
    }

    /**
     * Delete a model from the database.
     */
    public function delete(int $id): bool
    {
        return (bool) $this->model
            ->query()
            ->when(count($this->excludeGlobalScopes), fn (Builder $query) => $query->withoutGlobalScopes($this->excludeGlobalScopes))
            ->findOrFail($id)
            ->delete();
    }

    /**
     * Proxy undefined calls to repository methods, guarding against a missing model.
     *
     * @param  array<int, mixed>  $arguments
     *
     * @throws Exception
     */
    public function __call(string $method, array $arguments): mixed
    {
        if (is_null($this->model)) {
            throw new Exception('Model not defined when the class initiated!');
        }

        if (! method_exists($this, $method)) {
            throw new BadMethodCallException;
        }

        return call_user_func_array([$this, $method], $arguments);
    }

    /**
     * Remove global scopes from subsequent queries.
     *
     * @param  array<int, string|Scope<Model>>  $scopes
     * @return static
     */
    public function withoutGlobalScopes(array $scopes): self
    {
        $this->excludeGlobalScopes = [...$this->excludeGlobalScopes, ...$scopes];

        return $this;
    }

    /**
     * @param  string|Scope<Model>  $scope
     * @return static
     */
    public function withoutGlobalScope(string|Scope $scope): self
    {
        $this->excludeGlobalScopes[] = $scope;

        return $this;
    }
}
