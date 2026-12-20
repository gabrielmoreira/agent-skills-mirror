<?php

declare(strict_types=1);

/**
 * Persistence wiring (SKILL.md §4.5): connection factory from env.
 * DATABASE_URL wins, else PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD.
 * Laravel reads these in config/database.php; this helper documents the shape.
 */
return [
    'host' => env('PGHOST', 'localhost'),
    'port' => env('PGPORT', '5432'),
    'database' => env('PGDATABASE', 'refdb'),
    'username' => env('PGUSER', 'ref'),
    'password' => env('PGPASSWORD', 'ref'),
];
