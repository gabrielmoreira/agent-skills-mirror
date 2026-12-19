namespace Ref.Api.Application.Responses.Post;

public sealed record CreatePostResponse
{
    public Guid Id { get; init; }
    public string? Title { get; init; }
    public string? Slug { get; init; }
    public string? Status { get; init; }
}

public sealed record PublishPostResponse
{
    public Guid Id { get; init; }
    public string? Status { get; init; }
}

public sealed record GetAllPostResponse
{
    public List<CreatePostResponse> Posts { get; init; } = [];
}
