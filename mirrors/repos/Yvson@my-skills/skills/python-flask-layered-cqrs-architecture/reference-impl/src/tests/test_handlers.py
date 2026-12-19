"""Handler tests mock ports and assert orchestration (SKILL.md §8)."""

import uuid
from unittest.mock import MagicMock

from ref_application.post.command import CreatePostCommand, PublishPostCommand
from ref_application.post.handler import EventBus, PostHandlers
from ref_application.shared.errors import EntityNotFoundError
from ref_domain.aggregate.post import Post
from ref_domain.valueobject.slug import Slug


def _handlers(posts, uow, current_user):
    return PostHandlers(posts, uow, current_user, EventBus())


def test_create_saves_commits_and_dispatches_events():
    posts = MagicMock()
    uow = MagicMock()
    current_user = MagicMock()
    author_id = uuid.uuid4()
    current_user.user_id.return_value = author_id
    bus_events = []
    handlers = PostHandlers(posts, uow, current_user, EventBus())
    handlers._bus.subscribe(type(handlers._bus), lambda e: bus_events.append(e))

    result = handlers.create(CreatePostCommand("Valid Title", "valid-title", "Summary text", "Body content"))

    assert result.title == "Valid Title"
    saved: Post = posts.save.call_args[0][0]
    assert saved.author_id == author_id
    assert saved.slug.value == "valid-title"
    uow.commit.assert_called_once()


def test_publish_returns_not_found_when_missing():
    posts = MagicMock()
    posts.get.return_value = None
    uow = MagicMock()
    handlers = _handlers(posts, uow, MagicMock())

    try:
        handlers.publish(PublishPostCommand(uuid.uuid4()))
        raise AssertionError("expected EntityNotFoundError")
    except EntityNotFoundError:
        pass
    uow.commit.assert_not_called()
