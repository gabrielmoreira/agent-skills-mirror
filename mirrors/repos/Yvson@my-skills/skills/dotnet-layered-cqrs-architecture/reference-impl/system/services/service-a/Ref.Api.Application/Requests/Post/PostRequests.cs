using FluentResults;
using MediatR;
using Ref.Api.Application.Responses.Post;

namespace Ref.Api.Application.Requests.Post;

public sealed record CreatePostRequest(
    string Title,
    string Slug,
    string Summary,
    string Body) : IRequest<Result<CreatePostResponse>>;

public sealed record PublishPostRequest(Guid Id) : IRequest<Result<PublishPostResponse>>;

public sealed record GetAllPostRequest() : IRequest<Result<GetAllPostResponse>>;

public sealed record GetFeedPostRequest() : IRequest<Result<GetAllPostResponse>>;
