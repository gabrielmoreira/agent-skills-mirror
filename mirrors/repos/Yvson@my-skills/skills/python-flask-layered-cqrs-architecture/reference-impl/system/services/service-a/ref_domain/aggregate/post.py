"""Rich Post aggregate (SKILL.md §3.1): factory, guarded behavior, events. No Flask/SQLAlchemy."""

from datetime import datetime
from enum import Enum
from uuid import UUID, uuid4

from ref_domain.aggregate.base import AggregateRoot
from ref_domain.errors import DomainException
from ref_domain.event.post_events import PostCreated, PostPublished
from ref_domain.valueobject.slug import Slug


class PostStatus(Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"


class Post(AggregateRoot):
    def __init__(self) -> None:
        super().__init__()
        self._title = ""
        self._slug: Slug | None = None
        self._summary = ""
        self._body = ""
        self._status = PostStatus.DRAFT
        self._author_id: UUID | None = None

    @classmethod
    def create(cls, title: str, slug: Slug, summary: str, body: str, author_id: UUID) -> "Post":
        cls._guard_title(title)
        if slug is None:
            raise DomainException("Slug is required.")
        if not summary or not summary.strip():
            raise DomainException("Summary is required.")
        if not body or not body.strip():
            raise DomainException("Body is required.")
        if author_id is None or str(author_id) == "00000000-0000-0000-0000-000000000000":
            raise DomainException("AuthorId is required.")
        post = cls()
        post._id = uuid4()
        post._title = title
        post._slug = slug
        post._summary = summary
        post._body = body
        post._author_id = author_id
        post._status = PostStatus.DRAFT
        post._stamp_created()
        post.register_event(PostCreated(post.id, post.author_id))
        return post

    def publish(self, when: datetime) -> None:
        if self._status == PostStatus.PUBLISHED:
            raise DomainException("Post is already published.")
        if not self._body or not self._body.strip():
            raise DomainException("Cannot publish a post without a body.")
        self._status = PostStatus.PUBLISHED
        self._stamp_updated()
        self.register_event(PostPublished(self.id, self.author_id, when))

    def rename(self, title: str) -> None:
        self._guard_title(title)
        self._title = title
        self._stamp_updated()

    @staticmethod
    def _guard_title(title: str) -> None:
        if not title or not title.strip() or not (3 <= len(title) <= 255):
            raise DomainException("Title must be 3-255 characters.")

    @property
    def title(self) -> str: return self._title
    @property
    def slug(self) -> Slug: assert self._slug is not None; return self._slug
    @property
    def summary(self) -> str: return self._summary
    @property
    def body(self) -> str: return self._body
    @property
    def status(self) -> PostStatus: return self._status
    @property
    def author_id(self) -> UUID: assert self._author_id is not None; return self._author_id
