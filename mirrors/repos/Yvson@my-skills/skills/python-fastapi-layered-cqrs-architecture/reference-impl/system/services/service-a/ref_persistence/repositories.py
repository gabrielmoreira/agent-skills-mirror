"""Repository adapters implementing domain ports (SKILL.md §3 Persistence)."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from ref_domain.aggregate.post import Post, PostStatus
from ref_persistence.models import PostRow


class SqlAlchemyPostRepository:
    def __init__(self, session: Session):
        self._session = session

    def save(self, post: Post) -> Post:
        row = self._session.get(PostRow, post.id)
        if row is None:
            self._session.add(PostRow.from_domain(post))
        else:
            fresh = PostRow.from_domain(post)
            row.title, row.slug = fresh.title, fresh.slug
            row.summary, row.body = fresh.summary, fresh.body
            row.status, row.updated_at = fresh.status, fresh.updated_at
        self._session.flush()
        return post

    def get(self, post_id: UUID) -> Post | None:
        row = self._session.get(PostRow, post_id)
        return row.to_domain() if row else None

    def list_all(self) -> list[Post]:
        rows = self._session.scalars(select(PostRow)).all()
        return [r.to_domain() for r in rows]

    def list_by_author(self, author_id: UUID) -> list[Post]:
        rows = self._session.scalars(select(PostRow).where(PostRow.author_id == author_id)).all()
        return [r.to_domain() for r in rows]

    def list_published(self) -> list[Post]:
        rows = self._session.scalars(select(PostRow).where(PostRow.status == PostStatus.PUBLISHED.value)).all()
        return [r.to_domain() for r in rows]

    def delete(self, post: Post) -> None:
        row = self._session.get(PostRow, post.id)
        if row is not None:
            self._session.delete(row)
            self._session.flush()


class SqlAlchemyUnitOfWork:
    def __init__(self, session: Session):
        self._session = session

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()
