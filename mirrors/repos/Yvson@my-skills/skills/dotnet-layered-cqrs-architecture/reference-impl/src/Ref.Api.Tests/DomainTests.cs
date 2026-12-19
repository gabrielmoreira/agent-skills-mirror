using FluentAssertions;
using Ref.Api.Domain;
using Ref.Api.Domain.Entities.Post;
using Ref.Api.Domain.Events;
using Ref.Api.Domain.ValueObjects;

namespace Ref.Api.Tests;

/// <summary>Aggregate/value-object tests need no mocks (SKILL.md §3.1).</summary>
public class DomainTests
{
    private static readonly Guid AuthorId = Guid.NewGuid();

    [Fact]
    public void Slug_Create_Normalizes_And_Validates()
    {
        Slug.Create("Hello World!").Value.Should().Be("hello-world");
        var act = () => Slug.Create("ab");
        act.Should().Throw<DomainException>();
    }

    [Fact]
    public void Post_Create_Raises_Created_And_Starts_Draft()
    {
        var post = Post.Create("Valid Title", Slug.Create("valid-title"), "Summary text", "Body content", AuthorId);

        post.Status.Should().Be(PostStatus.Draft);
        post.DomainEvents.Should().ContainSingle(e => e is PostCreated);
    }

    [Fact]
    public void Post_Publish_Enforces_Invariants_And_Raises_Event()
    {
        var post = Post.Create("Valid Title", Slug.Create("valid-title"), "Summary text", "Body content", AuthorId);
        post.ClearDomainEvents();

        post.Publish(DateTimeOffset.UtcNow);
        post.Status.Should().Be(PostStatus.Published);
        post.DomainEvents.Should().ContainSingle(e => e is PostPublished);

        var act = () => post.Publish(DateTimeOffset.UtcNow);
        act.Should().Throw<DomainException>().WithMessage("*already published*");
    }

    [Fact]
    public void Post_Create_Rejects_Short_Title()
    {
        var act = () => Post.Create("ab", Slug.Create("valid-title"), "Summary text", "Body content", AuthorId);
        act.Should().Throw<DomainException>();
    }
}
