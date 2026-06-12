<?php

declare(strict_types=1);

namespace App\Data;

final readonly class CreateCommentData
{
    public function __construct(
        public string $body,
        public ?int $parent_id,
    ) {}

    /**
     * Build from a validated request payload.
     *
     * @param  array<string, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        return new self(
            body: (string) $data['body'],
            parent_id: isset($data['parent_id']) ? (int) $data['parent_id'] : null,
        );
    }
}
