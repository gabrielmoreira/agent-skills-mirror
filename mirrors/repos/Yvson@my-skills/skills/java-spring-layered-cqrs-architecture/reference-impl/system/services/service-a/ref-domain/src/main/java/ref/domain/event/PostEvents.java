package ref.domain.event;

import java.time.Instant;
import java.util.UUID;

/** Domain events (SKILL.md §10.1): past-tense facts raised by aggregates. */
public final class PostEvents {

    private PostEvents() {}

    public record PostCreated(UUID postId, UUID authorId, UUID eventId, Instant occurredAt, UUID correlationId) {
        public PostCreated(UUID postId, UUID authorId) {
            this(postId, authorId, UUID.randomUUID(), Instant.now(), UUID.randomUUID());
        }
    }

    public record PostPublished(UUID postId, UUID authorId, Instant datePublish,
                                UUID eventId, Instant occurredAt, UUID correlationId) {
        public PostPublished(UUID postId, UUID authorId, Instant datePublish) {
            this(postId, authorId, datePublish, UUID.randomUUID(), Instant.now(), UUID.randomUUID());
        }
    }
}
