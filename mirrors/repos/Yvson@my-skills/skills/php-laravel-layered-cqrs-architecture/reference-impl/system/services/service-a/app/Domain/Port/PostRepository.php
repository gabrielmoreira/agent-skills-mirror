<?php

declare(strict_types=1);

namespace App\Domain\Port;

use App\Domain\Aggregate\Post;

/** Domain port (SKILL.md §3): implemented by Persistence adapters. */
interface PostRepository
{
    public function save(Post $post): Post;

    public function get(string $id): ?Post;

    /** @return list<Post> */
    public function listAll(): array;

    /** @return list<Post> */
    public function listByAuthor(string $authorId): array;

    /** @return list<Post> */
    public function listPublished(): array;

    public function delete(Post $post): void;
}
