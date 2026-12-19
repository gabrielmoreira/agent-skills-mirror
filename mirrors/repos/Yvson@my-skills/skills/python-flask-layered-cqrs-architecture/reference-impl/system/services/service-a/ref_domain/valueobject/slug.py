"""Validated, immutable Slug value object (SKILL.md §3.1)."""

import re
from dataclasses import dataclass

from ref_domain.errors import DomainException


def _slugify(raw: str) -> str:
    slug = raw.lower().strip()
    slug = re.sub(r"\s+", "-", slug)
    slug = re.sub(r"[^a-z0-9\-]", "", slug)
    slug = re.sub(r"-{2,}", "-", slug)
    return slug.strip("-")


@dataclass(frozen=True)
class Slug:
    value: str

    def __post_init__(self) -> None:
        if not (3 <= len(self.value) <= 255) or self.value != _slugify(self.value):
            raise DomainException(f"Invalid slug: {self.value}")

    @classmethod
    def of(cls, raw: str) -> "Slug":
        if raw is None:
            raise DomainException("Slug is required.")
        return cls(_slugify(raw))

    @classmethod
    def from_existing(cls, value: str) -> "Slug":
        return cls(value)

    def __str__(self) -> str:
        return self.value
