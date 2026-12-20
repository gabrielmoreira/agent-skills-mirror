<?php

declare(strict_types=1);

namespace App\Domain\ValueObject;

use App\Domain\DomainException;

/** Validated, immutable Slug value object (SKILL.md §3.1). */
final class Slug
{
    private function __construct(private readonly string $value)
    {
        if (strlen($value) < 3 || strlen($value) > 255 || $value !== self::slugify($value)) {
            throw new DomainException("Invalid slug: {$value}");
        }
    }

    public static function of(string $raw): self
    {
        return new self(self::slugify($raw));
    }

    public static function fromExisting(string $value): self
    {
        return new self($value);
    }

    public function value(): string
    {
        return $this->value;
    }

    public function equals(self $other): bool
    {
        return $this->value === $other->value;
    }

    public function __toString(): string
    {
        return $this->value;
    }

    private static function slugify(string $raw): string
    {
        $slug = strtolower(trim($raw));
        $slug = preg_replace('/\s+/', '-', $slug) ?? $slug;
        $slug = preg_replace('/[^a-z0-9\-]/', '', $slug) ?? $slug;
        $slug = preg_replace('/-{2,}/', '-', $slug) ?? $slug;
        return trim($slug, '-');
    }
}
