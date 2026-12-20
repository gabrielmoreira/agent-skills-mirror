"""Thin routers (SKILL.md §4.4): authorize → validate → delegate → respond. No logic."""

from uuid import UUID

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ref_api.security import CurrentUser, get_current_user, get_optional_user
from ref_application.config import make_post_handlers
from ref_application.post.command import CreatePostCommand, GetAllPostsQuery, GetFeedQuery, PublishPostCommand
from ref_application.post.handler import PostHandlers
from ref_domain.port.ports import CurrentUserPort
from ref_persistence.repositories import SqlAlchemyPostRepository, SqlAlchemyUnitOfWork

health_router = APIRouter(tags=["health"])
posts_router = APIRouter(prefix="/api/v1/posts", tags=["posts"])


class CreatePostRequest(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    slug: str = Field(min_length=3, max_length=255)
    summary: str = Field(min_length=3)
    body: str = Field(min_length=3)


class PostResponseOut(BaseModel):
    id: UUID
    title: str
    slug: str
    status: str


class GetAllPostsOut(BaseModel):
    posts: list[PostResponseOut]


def get_session(request: Request) -> Session:
    # One session per request, closed by the dependency teardown (SKILL.md §4.5).
    factory = request.app.state.session_factory
    session = factory()
    try:
        yield session
    finally:
        session.close()


def _handlers(session: Session, current_user: CurrentUserPort) -> PostHandlers:
    return make_post_handlers(
        SqlAlchemyPostRepository(session),
        SqlAlchemyUnitOfWork(session),
        current_user,
    )


@health_router.get("/health/live")
def live():
    return {"status": "ok"}


@health_router.get("/health/ready")
def ready():
    return {"status": "ok"}


@posts_router.get("", response_model=GetAllPostsOut)
def get_all(
    session: Session = Depends(get_session),
    current_user: CurrentUser = Depends(get_current_user),
):
    result = _handlers(session, current_user).get_all(GetAllPostsQuery())
    return {"posts": [vars(p) for p in result.posts]}


@posts_router.get("/feed", response_model=GetAllPostsOut)
def get_feed(
    session: Session = Depends(get_session),
    current_user: CurrentUser | None = Depends(get_optional_user),
):
    # Anonymous feed: no current user needed; handlers read published only.
    result = _handlers(session, current_user or _AnonymousUser()).get_feed(GetFeedQuery())
    return {"posts": [vars(p) for p in result.posts]}


class _AnonymousUser:
    def user_id(self) -> UUID:
        return UUID(int=0)

    def has_role(self, role: str) -> bool:
        return False


@posts_router.post("", response_model=PostResponseOut)
def create(
    payload: CreatePostRequest,
    session: Session = Depends(get_session),
    current_user: CurrentUser = Depends(get_current_user),
):
    cmd = CreatePostCommand(payload.title, payload.slug, payload.summary, payload.body)
    result = _handlers(session, current_user).create(cmd)
    return vars(result)


@posts_router.post("/{post_id}/publish", response_model=PostResponseOut)
def publish(
    post_id: UUID,
    session: Session = Depends(get_session),
    current_user: CurrentUser = Depends(get_current_user),
):
    result = _handlers(session, current_user).publish(PublishPostCommand(id=post_id))
    return vars(result)
