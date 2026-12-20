<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Aggregate\Post;
use App\Domain\DomainException;
use App\Domain\Event\PostCreated;
use App\Domain\Event\PostPublished;
use App\Domain\PostStatus;
use App\Domain\ValueObject\Slug;
use PHPUnit\Framework\TestCase;

/** Aggregate/value-object tests need no mocks (SKILL.md §3.1). */
final class DomainTest extends TestCase
{
    private const AUTHOR = '00000000-0000-0000-0000-000000000001';

    public function testSlugNormalizesAndValidates(): void
    {
        self::assertSame('hello-world', Slug::of('Hello World!')->value());
        $this->expectException(DomainException::class);
        Slug::of('ab');
    }

    public function testCreateRaisesCreatedAndStartsDraft(): void
    {
        $post = Post::create('Valid Title', Slug::of('valid-title'), 'Summary text', 'Body content', self::AUTHOR);
        self::assertSame(PostStatus::Draft, $post->status());
        self::assertTrue(count(array_filter($post->domainEvents(), fn ($e) => $e instanceof PostCreated)) > 0);
    }

    public function testPublishEnforcesInvariantsAndRaisesEvent(): void
    {
        $post = Post::create('Valid Title', Slug::of('valid-title'), 'Summary text', 'Body content', self::AUTHOR);
        $post->clearDomainEvents();
        $post->publish(new \DateTimeImmutable());
        self::assertSame(PostStatus::Published, $post->status());
        self::assertTrue(count(array_filter($post->domainEvents(), fn ($e) => $e instanceof PostPublished)) > 0);
        $this->expectException(DomainException::class);
        $this->expectExceptionMessage('already published');
        $post->publish(new \DateTimeImmutable());
    }

    public function testCreateRejectsShortTitle(): void
    {
        $this->expectException(DomainException::class);
        Post::create('ab', Slug::of('valid-title'), 'Summary text', 'Body content', self::AUTHOR);
    }
}
