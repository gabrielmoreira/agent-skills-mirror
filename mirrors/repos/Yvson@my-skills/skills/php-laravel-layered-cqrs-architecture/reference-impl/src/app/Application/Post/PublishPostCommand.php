<?php

declare(strict_types=1);

namespace App\Application\Post;

/** Command (SKILL.md §6): immutable DTO. */
final class PublishPostCommand
{
    public function __construct(public readonly string $id)
    {
    }
}
