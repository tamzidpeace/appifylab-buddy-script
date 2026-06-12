<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Data\CreatePostData;
use App\Enums\PostVisibility;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class StorePostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * A post needs a body or an image (or both); uploads are mime- and size-capped
     * before they ever reach storage (PLAN.md §5).
     *
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'body' => ['nullable', 'string', 'max:5000', 'required_without:image'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            'visibility' => ['required', Rule::enum(PostVisibility::class)],
        ];
    }

    public function toDto(): CreatePostData
    {
        return CreatePostData::fromArray($this->validated());
    }
}
