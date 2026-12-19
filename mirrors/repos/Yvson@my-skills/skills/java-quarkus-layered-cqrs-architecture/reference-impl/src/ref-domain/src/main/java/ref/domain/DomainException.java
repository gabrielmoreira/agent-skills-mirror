package ref.domain;

/** Thrown when an aggregate invariant is violated (SKILL.md §3.1). Mapped to 400/409 by the advice. */
public final class DomainException extends RuntimeException {
    public DomainException(String message) {
        super(message);
    }
}
