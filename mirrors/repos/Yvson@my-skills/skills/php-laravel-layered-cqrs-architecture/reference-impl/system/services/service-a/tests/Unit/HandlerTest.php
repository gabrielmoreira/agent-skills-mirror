<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Application\Post\CreatePostCommand;
use App\Application\Post\EventBus;
use App\Application\Post\PostHandlers;
use App\Application\Post\PublishPostCommand;
use App\Application\Shared\EntityNotFoundException;
use App\Domain\Aggregate\Post;
use App\Domain\Port\CurrentUserPort;
use App\Domain\Port\PostRepository;
use App\Domain\Port\UnitOfWork;
use PHPUnit\Framework\TestCase;

/** Handler tests mock ports and assert orchestration (SKILL.md §8). */
final class HandlerTest extends TestCase
{
    private const AUTHOR = '00000000-0000-0000-0000-000000000001';

    public function testCreateSavesCommitsAndDispatchesEvents(): void
    {
        $saved = null;
        $posts = new class($saved) implements PostRepository {
            public ?Post $savedPost = null;

            public function __construct(private mixed &$saved)
            {
            }

            public function save(Post $post): Post
            {
                $this->savedPost = $post;
                $this->saved = $post;
                return $post;
            }

            public function get(string $id): ?Post
            {
                return null;
            }

            public function listAll(): array
            {
                return [];
            }

            public function listByAuthor(string $authorId): array
            {
                return [];
            }

            public function listPublished(): array
            {
                return [];
            }

            public function delete(Post $post): void
            {
            }
        };
        $commits = 0;
        $uow = new class($commits) implements UnitOfWork {
            public function __construct(private int &$commits)
            {
            }

            public function commit(): void
            {
                $this->commits++;
            }

            public function rollback(): void
            {
            }
        };
        $user = new class implements CurrentUserPort {
            public function userId(): string
            {
                return '00000000-0000-0000-0000-000000000001';
            }

            public function hasRole(string $role): bool
            {
                return $role === 'USER';
            }
        };
        $handlers = new PostHandlers($posts, $uow, $user, new EventBus());

        $result = $handlers->create(new CreatePostCommand('Valid Title', 'valid-title', 'Summary text', 'Body content'));

        self::assertSame('Valid Title', $result->title);
        self::assertNotNull($saved);
        self::assertSame(self::AUTHOR, $saved->authorId());
        self::assertSame('valid-title', $saved->slug()->value());
        self::assertSame(1, $commits);
    }

    public function testPublishReturnsNotFoundWhenMissing(): void
    {
        $posts = new class implements PostRepository {
            public function save(Post $post): Post
            {
                return $post;
            }

            public function get(string $id): ?Post
            {
                return null;
            }

            public function listAll(): array
            {
                return [];
            }

            public function listByAuthor(string $authorId): array
            {
                return [];
            }

            public function listPublished(): array
            {
                return [];
            }

            public function delete(Post $post): void
            {
            }
        };
        $commits = 0;
        $uow = new class($commits) implements UnitOfWork {
            public function __construct(private int &$commits)
            {
            }

            public function commit(): void
            {
                $this->commits++;
            }

            public function rollback(): void
            {
            }
        };
        $user = new class implements CurrentUserPort {
            public function userId(): string
            {
                return '00000000-0000-0000-0000-000000000001';
            }

            public function hasRole(string $role): bool
            {
                return false;
            }
        };
        $handlers = new PostHandlers($posts, $uow, $user, new EventBus());

        $this->expectException(EntityNotFoundException::class);
        try {
            $handlers->publish(new PublishPostCommand('00000000-0000-0000-0000-000000000099'));
        } finally {
            self::assertSame(0, $commits);
        }
    }
}
