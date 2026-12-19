package ref.application.post.handler;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import ref.application.post.response.PostResponses;
import ref.domain.aggregate.Post;

/** Aggregate→Response only (SKILL.md §6). Aggregates are built via factories, never mapped into existence. */
@Mapper(componentModel = "spring")
public interface PostMapper {

    @Mapping(target = "id", expression = "java(post.id())")
    @Mapping(target = "title", expression = "java(post.title())")
    @Mapping(target = "slug", expression = "java(post.slug().value())")
    @Mapping(target = "status", expression = "java(post.status().name())")
    PostResponses.PostResponse toResponse(Post post);
}
