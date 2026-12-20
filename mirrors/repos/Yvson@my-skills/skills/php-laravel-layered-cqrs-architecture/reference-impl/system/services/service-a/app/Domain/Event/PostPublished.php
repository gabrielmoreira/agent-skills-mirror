<?php

declare(strict_types=1);

namespace App\Domain\Event;

use DateTimeImmutable;

/** Domain event (SKILL.md §10.1): past-tense fact raised by aggregates. */
final class PostPublished
{
    public readonly string $eventId;
    public readonly DateTimeImmutable $occurredAt;
    public readonly string $correlationId;

    public function __construct(
        public readonly string $postId,
        public readonly string $authorId,
        public readonly DateTimeImmutable $datePublish,
    ) {
        $this->eventId = self::uuid();
        $this->occurredAt = new DateTimeImmutable();
        $this->correlationId = self::uuid();
    }

    private static function uuid(): string
    {
        $data = random_bytes(16);
        $data[6] = chr(ord($data[6]) & 0x0f | 0x40);
        $data[8] = chr(ord($data[8]) & 0x3f | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }
}
