<?php

declare(strict_types=1);

namespace App\Domain\Aggregate;

use DateTimeImmutable;

/** AggregateRoot (SKILL.md §3.1/§10.1): identity, audit stamps, collected events. */
abstract class AggregateRoot
{
    protected string $id = '';
    protected ?DateTimeImmutable $createdAt = null;
    protected ?DateTimeImmutable $updatedAt = null;
    protected ?DateTimeImmutable $deletedAt = null;

    /** @var list<object> */
    private array $domainEvents = [];

    public function id(): string
    {
        return $this->id;
    }

    public function createdAt(): ?DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function updatedAt(): ?DateTimeImmutable
    {
        return $this->updatedAt;
    }

    public function deletedAt(): ?DateTimeImmutable
    {
        return $this->deletedAt;
    }

    /** @return list<object> */
    public function domainEvents(): array
    {
        return $this->domainEvents;
    }

    protected function registerEvent(object $event): void
    {
        $this->domainEvents[] = $event;
    }

    public function clearDomainEvents(): void
    {
        $this->domainEvents = [];
    }

    protected function stampCreated(): void
    {
        $this->createdAt = new DateTimeImmutable();
    }

    protected function stampUpdated(): void
    {
        $this->updatedAt = new DateTimeImmutable();
    }

    /** For Persistence rehydration only (SKILL.md §3.1). */
    public function setIdForRehydration(string $id): void
    {
        $this->id = $id;
    }
}
