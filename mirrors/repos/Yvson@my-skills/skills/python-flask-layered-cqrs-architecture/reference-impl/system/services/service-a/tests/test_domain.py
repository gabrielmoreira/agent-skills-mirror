"""Aggregate/value-object tests need no mocks (SKILL.md §3.1)."""

import uuid
from datetime import datetime, timezone

import pytest

from ref_domain.aggregate.post import Post, PostStatus
from ref_domain.errors import DomainException
from ref_domain.event.post_events import PostCreated, PostPublished
from ref_domain.valueobject.slug import Slug

AUTHOR = uuid.uuid4()


def test_slug_normalizes_and_validates():
    assert Slug.of("Hello World!").value == "hello-world"
    with pytest.raises(DomainException):
        Slug.of("ab")


def test_create_raises_created_and_starts_draft():
    post = Post.create("Valid Title", Slug.of("valid-title"), "Summary text", "Body content", AUTHOR)
    assert post.status == PostStatus.DRAFT
    assert any(isinstance(e, PostCreated) for e in post.domain_events)


def test_publish_enforces_invariants_and_raises_event():
    post = Post.create("Valid Title", Slug.of("valid-title"), "Summary text", "Body content", AUTHOR)
    post.clear_domain_events()
    post.publish(datetime.now(timezone.utc))
    assert post.status == PostStatus.PUBLISHED
    assert any(isinstance(e, PostPublished) for e in post.domain_events)
    with pytest.raises(DomainException, match="already published"):
        post.publish(datetime.now(timezone.utc))


def test_create_rejects_short_title():
    with pytest.raises(DomainException):
        Post.create("ab", Slug.of("valid-title"), "Summary text", "Body content", AUTHOR)
