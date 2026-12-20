<?php

declare(strict_types=1);

namespace App\Domain\Port;

/** Current-user port: user id + roles only (SKILL.md §9 leak note). */
interface CurrentUserPort
{
    public function userId(): string;

    public function hasRole(string $role): bool;
}
