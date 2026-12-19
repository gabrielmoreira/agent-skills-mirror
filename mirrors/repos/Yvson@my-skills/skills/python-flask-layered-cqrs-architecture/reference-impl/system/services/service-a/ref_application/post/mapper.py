"""Aggregate→Response mapper (SKILL.md §6). Aggregates are built via factories, never mapped into existence."""

from ref_application.post.response import PostResponse
from ref_domain.aggregate.post import Post


def to_response(post: Post) -> PostResponse:
    return PostResponse(
        id=post.id,
        title=post.title,
        slug=post.slug.value,
        status=post.status.value,
    )
