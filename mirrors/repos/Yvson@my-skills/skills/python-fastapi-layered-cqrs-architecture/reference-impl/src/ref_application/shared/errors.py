"""Typed application errors (SKILL.md §7): mapped once by errorhandlers."""


class EntityNotFoundError(Exception):
    pass


class EntityAlreadyExistsError(Exception):
    pass
