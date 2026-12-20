<?php

declare(strict_types=1);

namespace App\Persistence\Models;

use App\Domain\Aggregate\Post;
use App\Domain\PostStatus;
use App\Domain\ValueObject\Slug;
use Illuminate\Database\Eloquent\Model;

/**
 * Eloquent model owned by Persistence (SKILL.md §3.1): domain aggregates stay
 * annotation-free; this model adapts to/from the domain Post.
 */
final class PostModel extends Model
{
    protected $table = 'posts';

    protected $keyType = 'string';

    public $incrementing = false;

    public $timestamps = false;

    protected $guarded = [];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public static function fromDomain(Post $post): self
    {
        $model = new self();
        $model->id = $post->id();
        $model->title = $post->title();
        $model->slug = $post->slug()->value();
        $model->summary = $post->summary();
        $model->body = $post->body();
        $model->status = $post->status()->value;
        $model->author_id = $post->authorId();
        $model->created_at = $post->createdAt();
        $model->updated_at = $post->updatedAt();
        return $model;
    }

    public function toDomain(): Post
    {
        $post = Post::create(
            $this->title,
            Slug::fromExisting($this->slug),
            $this->summary,
            $this->body,
            $this->author_id,
        );
        $post->setIdForRehydration($this->id);
        if ($this->status === PostStatus::Published->value) {
            $post->clearDomainEvents();
            $post->publish($this->created_at);
            $post->clearDomainEvents();
        } else {
            $post->clearDomainEvents();
        }
        return $post;
    }
}
