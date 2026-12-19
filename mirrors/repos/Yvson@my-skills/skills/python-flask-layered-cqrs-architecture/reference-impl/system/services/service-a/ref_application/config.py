"""Application wiring helpers (SKILL.md §4.5): event bus + handler factory."""

from ref_application.post.handler import EventBus, PostHandlers
from ref_domain.port.ports import CurrentUserPort, PostRepository, UnitOfWork


def make_post_handlers(posts: PostRepository, uow: UnitOfWork, current_user: CurrentUserPort) -> PostHandlers:
    return PostHandlers(posts, uow, current_user, EventBus())
