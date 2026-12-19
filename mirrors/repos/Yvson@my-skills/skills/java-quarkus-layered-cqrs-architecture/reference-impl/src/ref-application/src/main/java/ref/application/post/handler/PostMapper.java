package ref.application.post.handler;

import jakarta.enterprise.context.ApplicationScoped;
import ref.application.post.response.PostResponses;
import ref.domain.aggregate.Post;

/**
 * Aggregate→Response mapper (SKILL.md §6).
 * Hand-written for the reference impl (MapStruct CDI generation also works — see skill §6).
 * Aggregates are built via factories, never mapped into existence.
 */
@ApplicationScoped
public class PostMapper {

    public PostResponses.PostResponse toResponse(Post post) {
        return new PostResponses.PostResponse(
                post.id(), post.title(), post.slug().value(), post.status().name());
    }
}
