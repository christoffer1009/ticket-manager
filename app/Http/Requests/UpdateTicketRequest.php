<?php

namespace App\Http\Requests;

use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Models\Ticket;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTicketRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Ticket|null $ticket */
        $ticket = $this->route('ticket');

        return $ticket !== null && $this->user()?->can('update', $ticket) === true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Ticket $ticket */
        $ticket = $this->route('ticket');

        $rules = [
            'title' => ['required', 'string', 'min:4', 'max:160'],
            'description' => ['required', 'string', 'min:10', 'max:5000'],
            'priority' => ['required', Rule::enum(TicketPriority::class)],
            'category' => ['required', Rule::enum(TicketCategory::class)],
            'status' => [
                'required',
                Rule::enum(TicketStatus::class),
                function (string $attribute, mixed $value, Closure $fail) use ($ticket): void {
                    $next = TicketStatus::tryFrom((string) $value);
                    if ($next !== null && ! $ticket->status->canTransitionTo($next)) {
                        $allowed = implode(', ', array_map(fn (TicketStatus $s) => $s->label(), $ticket->status->allowedTransitions()));
                        $fail("Cannot transition from {$ticket->status->label()} to {$next->label()}. Allowed: {$allowed}.");
                    }
                },
            ],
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
