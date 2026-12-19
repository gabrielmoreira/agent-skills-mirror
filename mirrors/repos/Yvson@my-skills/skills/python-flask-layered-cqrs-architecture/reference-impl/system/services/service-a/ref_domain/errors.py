"""Domain errors (SKILL.md §3.1/§7)."""


class DomainException(Exception):
    """Raised when an aggregate invariant is violated. Mapped to 400/409 by errorhandlers."""
