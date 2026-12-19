package ref.domain.port;

import ref.domain.aggregate.Post;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Domain ports (SKILL.md §3): implemented by Persistence adapters. */
public final class Ports {

    private Ports() {}

    public interface PostRepository {
        Post save(Post post);
        Optional<Post> findById(UUID id);
        List<Post> findAll();
        List<Post> findByAuthorIdAndStatus(UUID authorId, Post.Status status);
        List<Post> findByStatus(Post.Status status);
        void delete(Post post);
    }

    /** Current-user port. Prefer userId/roles only — exposing Authentication is a known leak (SKILL.md §9). */
    public interface CurrentUserPort {
        UUID userId();
        boolean hasRole(String role);
    }
}
