using MediatR;

namespace Ref.Api.Domain.Events;

public sealed record PostCreated(Guid PostId, Guid AuthorId) : IDomainEvent, INotification
{
    public Guid EventId { get; init; } = Guid.NewGuid();
    public DateTimeOffset OccurredAt { get; init; } = DateTimeOffset.UtcNow;
    public Guid CorrelationId { get; init; } = Guid.NewGuid();
}

public sealed record PostPublished(Guid PostId, Guid AuthorId, DateTimeOffset DatePublish) : IDomainEvent, INotification
{
    public Guid EventId { get; init; } = Guid.NewGuid();
    public DateTimeOffset OccurredAt { get; init; } = DateTimeOffset.UtcNow;
    public Guid CorrelationId { get; init; } = Guid.NewGuid();
}
