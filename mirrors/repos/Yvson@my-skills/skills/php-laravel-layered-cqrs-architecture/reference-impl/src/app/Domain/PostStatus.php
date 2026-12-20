<?php

declare(strict_types=1);

namespace App\Domain;

/** Enums (SKILL.md §2): e.g. PostStatus { Draft, Published }. */
enum PostStatus: string
{
    case Draft = 'DRAFT';
    case Published = 'PUBLISHED';
}
