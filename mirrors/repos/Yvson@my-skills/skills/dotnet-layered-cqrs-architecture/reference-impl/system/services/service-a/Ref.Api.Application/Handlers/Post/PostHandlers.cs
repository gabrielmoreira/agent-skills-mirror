using AutoMapper;
using FluentResults;
using MediatR;
using Ref.Api.Application.Requests.Post;
using Ref.Api.Application.Responses.Post;
using Ref.Api.Application.Shared.Errors;
using Ref.Api.Domain.Entities.Post;
using Ref.Api.Domain.Interfaces;
using Ref.Api.Domain.ValueObjects;

namespace Ref.Api.Application.Handlers.Post;

/// <summary>Orchestration only (SKILL.md §3.1): factory-create → commit → dispatch events.</summary>
internal sealed class CreatePostHandler(
    IPostRepository postRepository,
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUser,
    IMapper mapper,
    IMediator mediator) : IRequestHandler<CreatePostRequest, Result<CreatePostResponse>>
{
    public async Task<Result<CreatePostResponse>> Handle(CreatePostRequest request, CancellationToken cancellationToken)
    {
        var post = Domain.Entities.Post.Post.Create(request.Title, Slug.Create(request.Slug), request.Summary, request.Body, currentUser.GetCurrentUserId());
        postRepository.Create(post);
        await unitOfWork.Commit(cancellationToken);
        foreach (var domainEvent in post.DomainEvents) await mediator.Publish((INotification)domainEvent, cancellationToken);
        post.ClearDomainEvents();
        return mapper.Map<CreatePostResponse>(post);
    }
}

internal sealed class PublishPostHandler(
    IPostRepository postRepository,
    IUnitOfWork unitOfWork,
    IMapper mapper,
    IMediator mediator) : IRequestHandler<PublishPostRequest, Result<PublishPostResponse>>
{
    public async Task<Result<PublishPostResponse>> Handle(PublishPostRequest request, CancellationToken cancellationToken)
    {
        var post = await postRepository.Get(request.Id, cancellationToken);
        if (post is null) return Result.Fail(new EntityNotFoundError($"Post {request.Id} was not found."));

        post.Publish(DateTimeOffset.UtcNow); // invariant enforced by the aggregate
        postRepository.Update(post);
        await unitOfWork.Commit(cancellationToken);
        foreach (var domainEvent in post.DomainEvents) await mediator.Publish((INotification)domainEvent, cancellationToken);
        post.ClearDomainEvents();
        return mapper.Map<PublishPostResponse>(post);
    }
}

internal sealed class GetAllPostHandler(
    IPostRepository postRepository,
    ICurrentUserService currentUser,
    IMapper mapper) : IRequestHandler<GetAllPostRequest, Result<GetAllPostResponse>>
{
    public async Task<Result<GetAllPostResponse>> Handle(GetAllPostRequest request, CancellationToken cancellationToken)
    {
        // Visibility rules (SKILL.md §3): Admin=all, authenticated=own, anonymous=published-only.
        var posts = currentUser.IsInRole("Admin")
            ? await postRepository.GetAllPosts(null, publishedOnly: false, cancellationToken)
            : await postRepository.GetAllPosts(currentUser.GetCurrentUserId(), publishedOnly: false, cancellationToken);
        return mapper.Map<GetAllPostResponse>(posts);
    }
}

internal sealed class GetFeedPostHandler(
    IPostRepository postRepository,
    IMapper mapper) : IRequestHandler<GetFeedPostRequest, Result<GetAllPostResponse>>
{
    public async Task<Result<GetAllPostResponse>> Handle(GetFeedPostRequest request, CancellationToken cancellationToken)
    {
        var posts = await postRepository.GetAllPosts(null, publishedOnly: true, cancellationToken);
        return mapper.Map<GetAllPostResponse>(posts);
    }
}
