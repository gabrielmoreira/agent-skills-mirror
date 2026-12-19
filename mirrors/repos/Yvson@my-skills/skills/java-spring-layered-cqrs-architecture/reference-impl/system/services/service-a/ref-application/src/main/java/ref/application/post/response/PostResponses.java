package ref.application.post.response;

import java.util.List;
import java.util.UUID;

/** Response DTOs (SKILL.md §6): never return aggregates. */
public final class PostResponses {

    private PostResponses() {}

    public record PostResponse(UUID id, String title, String slug, String status) {}

    public record GetAllPostsResponse(List<PostResponse> posts) {}
}
