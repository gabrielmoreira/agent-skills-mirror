<?php

declare(strict_types=1);

namespace App\Application\Post;

/** Minimal in-process event bus (SKILL.md §10.1). */
final class EventBus
{
    /** @var array<string, list<callable>> */
    private array $handlers = [];

    public function subscribe(string $eventType, callable $handler): void
    {
        $this->handlers[$eventType][] = $handler;
    }

    public function publish(object $event): void
    {
        foreach ($this->handlers[$event::class] ?? [] as $handler) {
            $handler($event);
        }
    }
}
