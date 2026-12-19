package ref.domain.aggregate;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Rich aggregate base (SKILL.md §3.1): private-setter identity, audit stamps,
 * collected domain events. Construction via factories only.
 */
public abstract class AggregateRoot {

    protected UUID id;
    protected Instant createdAt;
    protected Instant updatedAt;
    protected Instant deletedAt;

    private final List<Object> domainEvents = new ArrayList<>();

    public UUID id() { return id; }
    public Instant createdAt() { return createdAt; }
    public Instant updatedAt() { return updatedAt; }
    public Instant deletedAt() { return deletedAt; }

    public List<Object> domainEvents() { return List.copyOf(domainEvents); }

    protected void registerEvent(Object event) { domainEvents.add(event); }
    public void clearDomainEvents() { domainEvents.clear(); }

    protected void stampCreated() { this.createdAt = Instant.now(); }
    protected void stampUpdated() { this.updatedAt = Instant.now(); }
}
