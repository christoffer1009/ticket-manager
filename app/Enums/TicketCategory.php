<?php

namespace App\Enums;

enum TicketCategory: string
{
    case Bug = 'bug';
    case Access = 'access';
    case Billing = 'billing';
    case Feature = 'feature';
    case Infrastructure = 'infrastructure';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::Bug => 'Bug Report',
            self::Access => 'Access & Permissions',
            self::Billing => 'Billing',
            self::Feature => 'Feature Request',
            self::Infrastructure => 'Infrastructure',
            self::Other => 'Other',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $category): array => [
                'value' => $category->value,
                'label' => $category->label(),
            ],
            self::cases(),
        );
    }
}
