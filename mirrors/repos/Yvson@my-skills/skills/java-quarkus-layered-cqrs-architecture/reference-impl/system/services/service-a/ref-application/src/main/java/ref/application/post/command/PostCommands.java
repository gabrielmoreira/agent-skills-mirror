package ref.application.post.command;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/** Commands/queries as immutable records (SKILL.md §6). Bean Validation mirrors aggregate invariants. */
public final class PostCommands {

    private PostCommands() {}

    public record CreatePostCommand(
            @NotBlank @Size(min = 3, max = 255) String title,
            @NotBlank @Size(min = 3, max = 255) String slug,
            @NotBlank @Size(min = 3) String summary,
            @NotBlank @Size(min = 3) String body) {}

    public record PublishPostCommand(UUID id) {}

    public record GetAllPostsQuery() {}

    public record GetFeedQuery() {}
}
