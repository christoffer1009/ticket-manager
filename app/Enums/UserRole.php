<?php

namespace App\Enums;

enum UserRole: string
{
    case Admin = 'admin';
    case Technician = 'technician';
    case Client = 'client';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Admin',
            self::Technician => 'Technician',
            self::Client => 'Client',
        };
    }

    public function isStaff(): bool
    {
        return $this === self::Admin || $this === self::Technician;
    }

    /**
     * @return list<string>
     */
    public static function staffValues(): array
    {
        return [self::Admin->value, self::Technician->value];
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $role): array => [
                'value' => $role->value,
                'label' => $role->label(),
            ],
            self::cases(),
        );
    }
}
