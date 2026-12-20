<?php

declare(strict_types=1);

namespace App\Application\Post;

/** Response DTO (SKILL.md §6): never return aggregates. */
final class GetAllPostsResponse
{
    /** @param list<PostResponse> $posts */
    public function __construct(public readonly array $posts)
    {
    }

    /** @return array{posts: list<array{id: string, title: string, slug: string, status: string}>} */
    public function toArray(): array
    {
        return ['posts' => array_map(fn (PostResponse $p) => $p->toArray(), $this->posts)];
    }
}
