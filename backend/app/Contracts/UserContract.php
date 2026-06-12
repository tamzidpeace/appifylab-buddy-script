<?php

declare(strict_types=1);

namespace App\Contracts;

use App\Models\User;

interface UserContract extends RepositoryContract
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): ?User;
}
