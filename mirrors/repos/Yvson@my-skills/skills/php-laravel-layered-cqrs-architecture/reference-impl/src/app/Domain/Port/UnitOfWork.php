<?php

declare(strict_types=1);

namespace App\Domain\Port;

/** Transaction boundary (SKILL.md §3): one per use case. */
interface UnitOfWork
{
    public function commit(): void;

    public function rollback(): void;
}
