<?php

namespace App\Http\Requests;

use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTicketRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $rules = [
            'title' => ['required', 'string', 'min:4', 'max:160'],
            'description' => ['required', 'string', 'min:10', 'max:5000'],
            'priority' => ['required', Rule::enum(TicketPriority::class)],
            'category' => ['required', Rule::enum(TicketCategory::class)],
        ];

        if ($this->user()?->isAdmin()) {
            $rules['assignee_id'] = [
                'nullable',
                'integer',
                Rule::exists('users', 'id')->whereIn('role', UserRole::staffValues()),
            ];
        }

        return $rules;
    }
}
