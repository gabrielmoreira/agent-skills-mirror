using Ref.Api.Domain.Events;
using Ref.Api.Domain.ValueObjects;

namespace Ref.Api.Domain.Entities.Post;

public enum PostStatus
{
    Draft = 1,
    Published = 2
}

/// <summary>
/// Rich aggregate (SKILL.md §3.1): factory construction, guarded behavior,
/// invariants enforced here (final authority), domain events raised on change.
/// </summary>
public sealed class Post : AggregateRoot
{
    public string Title { get; private set; } = string.Empty;
    public Slug Slug { get; private set; } = null!;
    public string Summary { get; private set; } = string.Empty;
    public string Body { get; private set; } = string.Empty;
    public PostStatus Status { get; private set; }
    public Guid AuthorId { get; private set; }

    private Post() { } // EF materialization only

    public static Post Create(string title, Slug slug, string summary, string body, Guid authorId)
    {
        GuardTitle(title);
        ArgumentNullException.ThrowIfNull(slug);
        if (string.IsNullOrWhiteSpace(summary)) throw new DomainException("Summary is required.");
        if (string.IsNullOrWhiteSpace(body)) throw new DomainException("Body is required.");
        if (authorId == Guid.Empty) throw new DomainException("AuthorId is required.");

        var post = new Post
        {
            Id = Guid.NewGuid(),
            Title = title,
            Slug = slug,
            Summary = summary,
            Body = body,
            AuthorId = authorId,
            Status = PostStatus.Draft
        };
        post.StampCreated();
        post.Raise(new PostCreated(post.Id, post.AuthorId));
        return post;
    }

    public void Publish(DateTimeOffset when)
    {
        if (Status == PostStatus.Published) throw new DomainException("Post is already published.");
        if (string.IsNullOrWhiteSpace(Body)) throw new DomainException("Cannot publish a post without a body.");
        Status = PostStatus.Published;
        StampUpdated();
        Raise(new PostPublished(Id, AuthorId, when));
    }

    public void Rename(string title)
    {
        GuardTitle(title);
        Title = title;
        StampUpdated();
    }

    private static void GuardTitle(string title)
    {
        if (string.IsNullOrWhiteSpace(title) || title.Length is < 3 or > 255)
            throw new DomainException("Title must be 3-255 characters.");
    }
}
