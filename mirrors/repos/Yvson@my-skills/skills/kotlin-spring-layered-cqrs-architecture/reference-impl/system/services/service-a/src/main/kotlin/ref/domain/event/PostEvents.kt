package ref.domain.event

import java.time.Instant
import java.util.UUID

/** Domain events (SKILL.md §10.1): past-tense facts raised by aggregates. */
sealed interface PostEvent {
    val eventId: UUID
    val occurredAt: Instant
    val correlationId: UUID
}

data class PostCreated(
    val postId: UUID,
    val authorId: UUID,
    override val eventId: UUID = UUID.randomUUID(),
    override val occurredAt: Instant = Instant.now(),
    override val correlationId: UUID = UUID.randomUUID(),
) : PostEvent

data class PostPublished(
    val postId: UUID,
    val authorId: UUID,
    val datePublish: Instant,
    override val eventId: UUID = UUID.randomUUID(),
    override val occurredAt: Instant = Instant.now(),
    override val correlationId: UUID = UUID.randomUUID(),
) : PostEvent
