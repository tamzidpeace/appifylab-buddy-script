<?php

declare(strict_types=1);

namespace App\Data;

final readonly class RegisterData
{
    public function __construct(
        public string $first_name,
        public string $last_name,
        public string $email,
        public string $password,
    ) {}

    /**
     * Build from a validated request payload.
     *
     * @param  array<string, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        return new self(
            first_name: (string) $data['first_name'],
            last_name: (string) $data['last_name'],
            email: (string) $data['email'],
            password: (string) $data['password'],
        );
    }
}
