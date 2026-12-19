using AutoMapper;
using FluentAssertions;
using MediatR;
using Moq;
using Ref.Api.Application.Handlers.Post;
using Ref.Api.Application.Requests.Post;
using Ref.Api.Application.Responses.Post;
using Ref.Api.Domain.Entities.Post;
using Ref.Api.Domain.Interfaces;
using Ref.Api.Domain.ValueObjects;

namespace Ref.Api.Tests;

/// <summary>Handler tests mock ports and assert orchestration (SKILL.md §8).</summary>
public class HandlerTests
{
    private readonly Mock<IPostRepository> _posts = new();
    private readonly Mock<IUnitOfWork> _uow = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly Mock<IMapper> _mapper = new();
    private readonly Mock<IMediator> _mediator = new();

    [Fact]
    public async Task CreatePost_Creates_Commits_And_Dispatches_Events()
    {
        var authorId = Guid.NewGuid();
        _currentUser.Setup(x => x.GetCurrentUserId()).Returns(authorId);
        _mapper.Setup(x => x.Map<CreatePostResponse>(It.IsAny<Post>()))
            .Returns(new CreatePostResponse { Id = Guid.NewGuid(), Title = "Valid Title" });

        var handler = new CreatePostHandler(_posts.Object, _uow.Object, _currentUser.Object, _mapper.Object, _mediator.Object);
        var result = await handler.Handle(
            new CreatePostRequest("Valid Title", "valid-title", "Summary text", "Body content"),
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        _posts.Verify(x => x.Create(It.Is<Post>(p => p.AuthorId == authorId && p.Slug.Value == "valid-title")), Times.Once);
        _uow.Verify(x => x.Commit(It.IsAny<CancellationToken>()), Times.Once);
        _mediator.Verify(x => x.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()), Times.AtLeastOnce);
    }

    [Fact]
    public async Task PublishPost_Returns_NotFound_When_Missing()
    {
        _posts.Setup(x => x.Get(It.IsAny<Guid>(), It.IsAny<CancellationToken>())).ReturnsAsync((Post?)null);
        var handler = new PublishPostHandler(_posts.Object, _uow.Object, _mapper.Object, _mediator.Object);

        var result = await handler.Handle(new PublishPostRequest(Guid.NewGuid()), CancellationToken.None);

        result.IsFailed.Should().BeTrue();
        _uow.Verify(x => x.Commit(It.IsAny<CancellationToken>()), Times.Never);
    }
}
