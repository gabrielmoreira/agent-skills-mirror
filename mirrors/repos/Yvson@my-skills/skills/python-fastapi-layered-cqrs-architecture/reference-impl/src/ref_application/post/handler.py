"""Application services (SKILL.md §3/§6): orchestration only.

Load-or-create aggregate → invoke behavior → save (session commits) → publish events.
"""

from datetime import datetime, timezone

from ref_application.post.command import CreatePostCommand, GetAllPostsQuery, GetFeedQuery, PublishPostCommand
from ref_application.post.mapper import to_response
from ref_application.post.response import GetAllPostsResponse, PostResponse
from ref_application.post.validator import validate_create
from ref_application.shared.errors import EntityNotFoundError
from ref_domain.aggregate.post import Post
from ref_domain.port.ports import CurrentUserPort, PostRepository, UnitOfWork
from ref_domain.valueobject.slug import Slug


class EventBus:
    """Minimal in-process bus (SKILL.md §10.1). Swap for CDI-style observers as needed."""

    def __init__(self) -> None:
        self._handlers: dict[type, list] = {}

    def subscribe(self, event_type: type, handler) -> None:
        self._handlers.setdefault(event_type, []).append(handler)

    def publish(self, event) -> None:
        for handler in self._handlers.get(type(event), []):
            handler(event)


class PostHandlers:
    def __init__(self, posts: PostRepository, uow: UnitOfWork, current_user: CurrentUserPort, bus: EventBus):
        self._posts = posts
        self._uow = uow
        self._current_user = current_user
        self._bus = bus

    def create(self, cmd: CreatePostCommand) -> PostResponse:
        validate_create(cmd)
        post = Post.create(cmd.title, Slug.of(cmd.slug), cmd.summary, cmd.body, self._current_user.user_id())
        self._posts.save(post)
        self._uow.commit()
        for event in post.domain_events:
            self._bus.publish(event)
        post.clear_domain_events()
        return to_response(post)

    def publish(self, cmd: PublishPostCommand) -> PostResponse:
        post = self._posts.get(cmd.id)
        if post is None:
            raise EntityNotFoundError(f"Post {cmd.id} was not found.")
        post.publish(datetime.now(timezone.utc))  # invariant enforced by the aggregate
        self._posts.save(post)
        self._uow.commit()
        for event in post.domain_events:
            self._bus.publish(event)
        post.clear_domain_events()
        return to_response(post)

    def get_all(self, query: GetAllPostsQuery) -> GetAllPostsResponse:
        # Visibility rules (SKILL.md §3): Admin=all, authenticated=own.
        if self._current_user.has_role("ADMIN"):
            posts = self._posts.list_all()
        else:
            posts = self._posts.list_by_author(self._current_user.user_id())
        return GetAllPostsResponse(posts=[to_response(p) for p in posts])

    def get_feed(self, query: GetFeedQuery) -> GetAllPostsResponse:
        posts = self._posts.list_published()
        return GetAllPostsResponse(posts=[to_response(p) for p in posts])
