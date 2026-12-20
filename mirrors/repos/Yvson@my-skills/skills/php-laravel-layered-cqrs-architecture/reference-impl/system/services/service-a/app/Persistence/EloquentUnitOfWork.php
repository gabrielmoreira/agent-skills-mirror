<?php

declare(strict_types=1);

namespace App\Persistence;

use App\Domain\Port\UnitOfWork;
use Illuminate\Support\Facades\DB;

/** Eloquent transaction as Unit of Work (SKILL.md §3): DB::transaction boundary. */
final class EloquentUnitOfWork implements UnitOfWork
{
    public function commit(): void
    {
        // Eloquent commits at transaction end; handlers wrap writes in
        // DB::transaction when multi-write atomicity is required (SKILL.md §3).
        if (DB::transactionLevel() > 0) {
            DB::commit();
        }
    }

    public function rollback(): void
    {
        if (DB::transactionLevel() > 0) {
            DB::rollBack();
        }
    }
}
