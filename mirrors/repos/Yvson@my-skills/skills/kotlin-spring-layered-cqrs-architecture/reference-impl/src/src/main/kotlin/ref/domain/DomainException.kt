package ref.domain

/** Domain errors (SKILL.md §3.1/§7): mapped to 400 Problem JSON by the advice. */
class DomainException(message: String) : RuntimeException(message)
