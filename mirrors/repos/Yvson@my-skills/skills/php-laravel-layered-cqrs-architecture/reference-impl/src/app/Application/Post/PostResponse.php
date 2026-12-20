<?php

declare(strict_types=1);

namespace App\Application\Post;

/** Response DTO (SKILL.md §6): never return aggregates. */
final class PostResponse
{
    public function __construct(
        public readonly string $id,
        public readonly string $title,
        public readonly string $slug,
        public readonly string $status,
    ) {
    }

    /** @return array{id: string, title: string, slug: string, status: string} */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'status' => $this->status,
        ];
    }
}
