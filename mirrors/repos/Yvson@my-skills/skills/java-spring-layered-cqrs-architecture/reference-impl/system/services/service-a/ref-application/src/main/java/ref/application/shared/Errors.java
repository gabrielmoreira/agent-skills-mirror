package ref.application.shared;

/** Typed application errors (SKILL.md §7): mapped once by @RestControllerAdvice. */
public final class Errors {

    private Errors() {}

    public static final class EntityNotFoundException extends RuntimeException {
        public EntityNotFoundException(String message) { super(message); }
    }

    public static final class EntityAlreadyExistsException extends RuntimeException {
        public EntityAlreadyExistsException(String message) { super(message); }
    }
}
