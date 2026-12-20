package ref.application.shared

/** Typed application errors (SKILL.md §7): mapped once by the advice. */
class EntityNotFoundException(message: String) : RuntimeException(message)

class EntityAlreadyExistsException(message: String) : RuntimeException(message)
