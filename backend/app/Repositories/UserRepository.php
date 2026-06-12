<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Contracts\UserContract;
use App\Models\User;

/**
 * @extends BaseRepository<User>
 */
class UserRepository extends BaseRepository implements UserContract
{
    public function __construct(array $searchParams, ?User $model)
    {
        parent::__construct($searchParams, $model);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): ?User
    {
        return $this->model->query()->create($data);
    }
}
