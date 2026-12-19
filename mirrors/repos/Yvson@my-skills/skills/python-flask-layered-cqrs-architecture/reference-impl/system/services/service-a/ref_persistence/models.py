"""SQLAlchemy mapped classes owned by Persistence (SKILL.md §3.1).

Domain aggregates stay annotation-free; this mapped class adapts to/from the domain Post.
"""

from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from ref_domain.aggregate.post import Post, PostStatus
from ref_domain.valueobject.slug import Slug


class Base(DeclarativeBase):
    pass


class PostRow(Base):
    __tablename__ = "posts"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(255), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)  # enum name as varchar
    author_id: Mapped[UUID] = mapped_column(nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    @classmethod
    def from_domain(cls, post: Post) -> "PostRow":
        return cls(
            id=post.id,
            title=post.title,
            slug=post.slug.value,
            summary=post.summary,
            body=post.body,
            status=post.status.value,
            author_id=post.author_id,
            created_at=post.created_at,
            updated_at=post.updated_at,
            deleted_at=post.deleted_at,
        )

    def to_domain(self) -> Post:
        post = Post.create(self.title, Slug.from_existing(self.slug), self.summary, self.body, self.author_id)
        post._id = self.id
        if self.status == PostStatus.PUBLISHED.value:
            post.clear_domain_events()
            post.publish(self.created_at)
            post.clear_domain_events()
        else:
            post.clear_domain_events()
        return post
