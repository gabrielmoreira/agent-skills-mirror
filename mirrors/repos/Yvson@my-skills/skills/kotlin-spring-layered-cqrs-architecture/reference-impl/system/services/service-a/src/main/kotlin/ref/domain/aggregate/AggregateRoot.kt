package ref.domain.aggregate

import java.time.Instant
import java.util.UUID

/** AggregateRoot (SKILL.md §3.1/§10.1): identity, audit stamps, collected events. */
abstract class AggregateRoot {
    var id: UUID = UUID.randomUUID()
        protected set

    var createdAt: Instant = Instant.now()
        protected set

    var updatedAt: Instant? = null
        protected set

    var deletedAt: Instant? = null
        protected set

    private val _domainEvents = mutableListOf<Any>()

    val domainEvents: List<Any> get() = _domainEvents.toList()

    protected fun registerEvent(event: Any) {
        _domainEvents.add(event)
    }

    fun clearDomainEvents() {
        _domainEvents.clear()
    }

    protected fun stampCreated() {
        createdAt = Instant.now()
    }

    protected fun stampUpdated() {
        updatedAt = Instant.now()
    }

    /** For Persistence rehydration only (SKILL.md §3.1). */
    fun setIdForRehydration(newId: UUID) {
        id = newId
    }
}
