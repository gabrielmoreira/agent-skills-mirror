using AutoMapper;
using Ref.Api.Application.Responses.Post;
using Ref.Api.Domain.Entities.Post;
using Ref.Api.Domain.ValueObjects;

namespace Ref.Api.Application.Mappers.Post;

/// <summary>Aggregate→Response only. Aggregates are built via factories, never mapped into existence (SKILL.md §6).</summary>
public sealed class PostMapper : Profile
{
    public PostMapper()
    {
        CreateMap<Domain.Entities.Post.Post, CreatePostResponse>()
            .ForMember(d => d.Slug, o => o.MapFrom(s => s.Slug.Value))
            .ForMember(d => d.Status, o => o.MapFrom(s => s.Status.ToString()));
        CreateMap<Domain.Entities.Post.Post, PublishPostResponse>()
            .ForMember(d => d.Status, o => o.MapFrom(s => s.Status.ToString()));
        CreateMap<List<Domain.Entities.Post.Post>, GetAllPostResponse>()
            .ForMember(d => d.Posts, o => o.MapFrom(s => s));
    }
}
