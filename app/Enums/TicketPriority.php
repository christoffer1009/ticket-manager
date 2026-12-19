<?php

namespace App\Enums;

enum TicketPriority: string
{
    case Low = 'low';
    case Medium = 'medium';
    case High = 'high';
    case Critical = 'critical';

    public function label(): string
    {
        return match ($this) {
            self::Low => 'Low',
            self::Medium => 'Medium',
            self::High => 'High',
            self::Critical => 'Critical',
        };
    }

    /**
     * Resolution SLA target in hours.
     */
    public function slaHours(): int
    {
        return match ($this) {
            self::Critical => 4,
            self::High => 8,
            self::Medium => 24,
            self::Low => 72,
        };
    }

    /**
     * @return list<array{value: string, label: string, sla_hours: int}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $priority): array => [
                'value' => $priority->value,
                'label' => $priority->label(),
                'sla_hours' => $priority->slaHours(),
            ],
            self::cases(),
        );
    }
}
