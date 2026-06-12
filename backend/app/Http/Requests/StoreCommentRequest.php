<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Data\CreateCommentData;
use Illuminate\Foundation\Http\FormRequest;

final class StoreCommentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * parent_id is only shape-checked here; the same-post + top-level-parent rule
     * lives in the CreateComment action (422 on violation).
     *
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'body' => ['required', 'string', 'max:2000'],
            'parent_id' => ['nullable', 'integer'],
        ];
    }

    public function toDto(): CreateCommentData
    {
        return CreateCommentData::fromArray($this->validated());
    }
}
