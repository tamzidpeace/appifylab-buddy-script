<?php

declare(strict_types=1);

namespace App\Data;

use App\Enums\PostVisibility;
use Illuminate\Http\UploadedFile;

final readonly class CreatePostData
{
    public function __construct(
        public ?string $body,
        public ?UploadedFile $image,
        public PostVisibility $visibility,
    ) {}

    /**
     * Build from a validated request payload.
     *
     * @param  array<string, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        $image = $data['image'] ?? null;

        return new self(
            body: isset($data['body']) ? (string) $data['body'] : null,
            image: $image instanceof UploadedFile ? $image : null,
            visibility: PostVisibility::from((string) $data['visibility']),
        );
    }
}
