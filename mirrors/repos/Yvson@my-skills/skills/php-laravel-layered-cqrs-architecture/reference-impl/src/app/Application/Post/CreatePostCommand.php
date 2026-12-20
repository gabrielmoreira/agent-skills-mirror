<?php

declare(strict_types=1);

namespace App\Application\Post;

/** Command (SKILL.md §6): immutable DTO. */
final class CreatePostCommand
{
    public function __construct(
        public readonly string $title,
        public readonly string $slug,
        public readonly string $summary,
        public readonly string $body,
    ) {
    }
}
