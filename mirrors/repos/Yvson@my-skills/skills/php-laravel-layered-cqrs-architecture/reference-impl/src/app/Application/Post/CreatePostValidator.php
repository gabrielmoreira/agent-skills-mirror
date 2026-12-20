<?php

declare(strict_types=1);

namespace App\Application\Post;

use App\Domain\DomainException;

/** Input validation (SKILL.md §6): mirrors aggregate invariants for early errors. */
final class CreatePostValidator
{
    public function validate(CreatePostCommand $cmd): void
    {
        if (strlen($cmd->title) < 3 || strlen($cmd->title) > 255) {
            throw new DomainException('Title must be 3-255 characters.');
        }
        if (strlen($cmd->slug) < 3 || strlen($cmd->slug) > 255) {
            throw new DomainException('Slug must be 3-255 characters.');
        }
        if (strlen($cmd->summary) < 3) {
            throw new DomainException('Summary must be at least 3 characters.');
        }
        if (strlen($cmd->body) < 3) {
            throw new DomainException('Body must be at least 3 characters.');
        }
    }
}
