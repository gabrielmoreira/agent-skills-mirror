"""Input validation (SKILL.md §6): mirrors aggregate invariants for early errors."""

from ref_application.post.command import CreatePostCommand
from ref_domain.errors import DomainException


def validate_create(cmd: CreatePostCommand) -> None:
    """Raise DomainException on invalid input (mapped to 400 by errorhandlers)."""
    if not cmd.title or not (3 <= len(cmd.title) <= 255):
        raise DomainException("Title must be 3-255 characters.")
    if not cmd.slug or not (3 <= len(cmd.slug) <= 255):
        raise DomainException("Slug must be 3-255 characters.")
    if not cmd.summary or len(cmd.summary) < 3:
        raise DomainException("Summary must be at least 3 characters.")
    if not cmd.body or len(cmd.body) < 3:
        raise DomainException("Body must be at least 3 characters.")
