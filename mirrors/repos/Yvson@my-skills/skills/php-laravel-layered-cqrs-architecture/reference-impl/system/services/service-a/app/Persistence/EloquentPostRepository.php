<?php

declare(strict_types=1);

namespace App\Persistence;

use App\Domain\Aggregate\Post;
use App\Domain\Port\PostRepository;
use App\Persistence\Models\PostModel;

/** Eloquent-backed repository adapter implementing the domain port (SKILL.md §3). */
final class EloquentPostRepository implements PostRepository
{
    public function save(Post $post): Post
    {
        $row = PostModel::fromDomain($post);
        PostModel::query()->updateOrCreate(
            ['id' => $row->id],
            [
                'title' => $row->title,
                'slug' => $row->slug,
                'summary' => $row->summary,
                'body' => $row->body,
                'status' => $row->status,
                'author_id' => $row->author_id,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
            ],
        );
        return $post;
    }

    public function get(string $id): ?Post
    {
        $row = PostModel::query()->find($id);
        return $row?->toDomain();
    }

    public function listAll(): array
    {
        return PostModel::query()->orderBy('created_at')->get()
            ->map(fn (PostModel $m) => $m->toDomain())->all();
    }

    public function listByAuthor(string $authorId): array
    {
        return PostModel::query()->where('author_id', $authorId)->orderBy('created_at')->get()
            ->map(fn (PostModel $m) => $m->toDomain())->all();
    }

    public function listPublished(): array
    {
        return PostModel::query()->where('status', 'PUBLISHED')->orderBy('created_at')->get()
            ->map(fn (PostModel $m) => $m->toDomain())->all();
    }

    public function delete(Post $post): void
    {
        PostModel::query()->where('id', $post->id())->delete();
    }
}
