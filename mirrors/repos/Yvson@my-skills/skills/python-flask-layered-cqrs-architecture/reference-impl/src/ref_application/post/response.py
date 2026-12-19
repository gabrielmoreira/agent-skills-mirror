"""Response DTOs (SKILL.md §6): never return aggregates."""

from dataclasses import dataclass
from uuid import UUID


@dataclass(frozen=True)
class PostResponse:
    id: UUID
    title: str
    slug: str
    status: str


@dataclass(frozen=True)
class GetAllPostsResponse:
    posts: list[PostResponse]
