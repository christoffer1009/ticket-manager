<?php

namespace App\Http\Requests;

use App\Models\Comment;
use App\Models\Ticket;
use Illuminate\Foundation\Http\FormRequest;

class StoreCommentRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Ticket|null $ticket */
        $ticket = $this->route('ticket');
        if ($ticket === null || $this->user() === null) {
            return false;
        }

        if (! $this->user()->can('create', [Comment::class, $ticket])) {
            return false;
        }

        if ($this->boolean('is_internal') && ! $this->user()->can('createInternal', [Comment::class, $ticket])) {
            return false;
        }

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'body' => ['required', 'string', 'min:1', 'max:4000'],
            'is_internal' => ['sometimes', 'boolean'],
        ];
    }
}
