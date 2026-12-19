namespace Ref.Api.Domain;

/// <summary>Marker for domain events dispatched in-process after commit (SKILL.md §10.1).</summary>
public interface IDomainEvent
{
    Guid EventId { get; }
    DateTimeOffset OccurredAt { get; }
    Guid CorrelationId { get; }
}

/// <summary>Thrown when an aggregate invariant is violated (SKILL.md §3.1). Mapped to 400/409 by the global handler.</summary>
public sealed class DomainException(string message) : Exception(message);

/// <summary>
/// Rich aggregate base (SKILL.md §3.1): private-setter identity, audit stamps,
/// collected domain events. Construction via factories only.
/// </summary>
public abstract class AggregateRoot
{
    public Guid Id { get; protected set; }
    public DateTimeOffset DateCreated { get; protected set; }
    public DateTimeOffset? DateUpdated { get; protected set; }
    public DateTimeOffset? DateDeleted { get; protected set; }

    private readonly List<IDomainEvent> _domainEvents = [];
    public IReadOnlyCollection<IDomainEvent> DomainEvents => _domainEvents;

    protected void Raise(IDomainEvent domainEvent) => _domainEvents.Add(domainEvent);
    public void ClearDomainEvents() => _domainEvents.Clear();

    internal void StampCreated() => DateCreated = DateTimeOffset.UtcNow;
    internal void StampUpdated() => DateUpdated = DateTimeOffset.UtcNow;
}
