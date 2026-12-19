<?php

namespace Database\Factories;

use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Ticket>
 */
class TicketFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $priority = fake()->randomElement(TicketPriority::cases());
        $createdAt = fake()->dateTimeBetween('-28 days', 'now');

        return [
            'title' => fake()->sentence(6),
            'description' => fake()->paragraphs(2, true),
            'status' => TicketStatus::Open,
            'priority' => $priority,
            'category' => fake()->randomElement(TicketCategory::cases()),
            'requester_id' => User::factory()->client(),
            'assignee_id' => null,
            'sla_due_at' => (clone $createdAt)->modify("+{$priority->slaHours()} hours"),
            'closed_at' => null,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ];
    }

    public function assignedTo(User $staff): static
    {
        return $this->state(fn () => [
            'assignee_id' => $staff->id,
        ]);
    }

    public function inProgress(?User $staff = null): static
    {
        return $this->state(fn () => [
            'status' => TicketStatus::InProgress,
            'assignee_id' => $staff?->id ?? User::factory()->technician(),
            'closed_at' => null,
        ]);
    }

    public function resolved(?User $staff = null): static
    {
        return $this->state(fn () => [
            'status' => TicketStatus::Resolved,
            'assignee_id' => $staff?->id ?? User::factory()->technician(),
            'closed_at' => null,
        ]);
    }

    public function closed(?User $staff = null): static
    {
        return $this->state(function (array $attributes) use ($staff) {
            $createdAt = $attributes['created_at'] ?? now()->subDays(3);
            $closedAt = now()->between($createdAt, now())
                ? fake()->dateTimeBetween($createdAt, 'now')
                : now();

            return [
                'status' => TicketStatus::Closed,
                'assignee_id' => $staff?->id ?? User::factory()->technician(),
                'closed_at' => $closedAt,
            ];
        });
    }

    public function overdue(): static
    {
        return $this->state(fn () => [
            'status' => TicketStatus::Open,
            'sla_due_at' => now()->subHours(6),
            'closed_at' => null,
        ]);
    }
}
