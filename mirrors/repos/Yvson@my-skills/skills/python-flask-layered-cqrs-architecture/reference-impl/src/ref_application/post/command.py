"""Commands/queries as immutable dataclasses (SKILL.md §6)."""

from dataclasses import dataclass
from uuid import UUID


@dataclass(frozen=True)
class CreatePostCommand:
    title: str
    slug: str
    summary: str
    body: str


@dataclass(frozen=True)
class PublishPostCommand:
    id: UUID


@dataclass(frozen=True)
class GetAllPostsQuery:
    pass


@dataclass(frozen=True)
class GetFeedQuery:
    pass
