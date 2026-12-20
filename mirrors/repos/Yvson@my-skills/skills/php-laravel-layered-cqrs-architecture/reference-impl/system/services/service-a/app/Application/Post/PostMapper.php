<?php

declare(strict_types=1);

namespace App\Application\Post;

use App\Domain\Aggregate\Post;

/** Aggregate→Response mapper (SKILL.md §6). Aggregates are built via factories, never mapped into existence. */
final class PostMapper
{
    public function toResponse(Post $post): PostResponse
    {
        return new PostResponse(
            id: $post->id(),
            title: $post->title(),
            slug: $post->slug()->value(),
            status: $post->status()->value,
        );
    }
}
