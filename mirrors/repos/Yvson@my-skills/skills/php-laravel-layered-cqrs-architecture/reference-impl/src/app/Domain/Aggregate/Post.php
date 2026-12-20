<?php

declare(strict_types=1);

namespace App\Domain\Aggregate;

use App\Domain\DomainException;
use App\Domain\Event\PostCreated;
use App\Domain\Event\PostPublished;
use App\Domain\PostStatus;
use App\Domain\ValueObject\Slug;
use DateTimeImmutable;

/**
 * Rich Post aggregate (SKILL.md §3.1): factory, guarded behavior, events.
 * No Laravel/Eloquent types — Persistence maps via adapters.
 */
final class Post extends AggregateRoot
{
    private string $title = '';
    private ?Slug $slug = null;
    private string $summary = '';
    private string $body = '';
    private PostStatus $status = PostStatus::Draft;
    private ?string $authorId = null;

    private function __construct()
    {
    }

    public static function create(string $title, Slug $slug, string $summary, string $body, string $authorId): self
    {
        self::guardTitle($title);
        if (trim($summary) === '') {
            throw new DomainException('Summary is required.');
        }
        if (trim($body) === '') {
            throw new DomainException('Body is required.');
        }
        if ($authorId === '' || $authorId === '00000000-0000-0000-0000-000000000000') {
            throw new DomainException('AuthorId is required.');
        }

        $post = new self();
        $post->id = self::uuid();
        $post->title = $title;
        $post->slug = $slug;
        $post->summary = $summary;
        $post->body = $body;
        $post->authorId = $authorId;
        $post->status = PostStatus::Draft;
        $post->stampCreated();
        $post->registerEvent(new PostCreated($post->id(), $post->authorId()));
        return $post;
    }

    public function publish(DateTimeImmutable $when): void
    {
        if ($this->status === PostStatus::Published) {
            throw new DomainException('Post is already published.');
        }
        if (trim($this->body) === '') {
            throw new DomainException('Cannot publish a post without a body.');
        }
        $this->status = PostStatus::Published;
        $this->stampUpdated();
        $this->registerEvent(new PostPublished($this->id(), $this->authorId(), $when));
    }

    public function rename(string $title): void
    {
        self::guardTitle($title);
        $this->title = $title;
        $this->stampUpdated();
    }

    private static function guardTitle(string $title): void
    {
        if (trim($title) === '' || strlen($title) < 3 || strlen($title) > 255) {
            throw new DomainException('Title must be 3-255 characters.');
        }
    }

    public function title(): string
    {
        return $this->title;
    }

    public function slug(): Slug
    {
        if ($this->slug === null) {
            throw new DomainException('Slug is required.');
        }
        return $this->slug;
    }

    public function summary(): string
    {
        return $this->summary;
    }

    public function body(): string
    {
        return $this->body;
    }

    public function status(): PostStatus
    {
        return $this->status;
    }

    public function authorId(): string
    {
        return $this->authorId ?? '';
    }

    private static function uuid(): string
    {
        $data = random_bytes(16);
        $data[6] = chr(ord($data[6]) & 0x0f | 0x40);
        $data[8] = chr(ord($data[8]) & 0x3f | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }
}
