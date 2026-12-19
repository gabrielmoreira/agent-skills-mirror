package ref.persistence.jpa;

import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import ref.domain.aggregate.Post;
import ref.domain.port.Ports;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Panache repository + domain-port adapter (SKILL.md §3 Persistence). */
@ApplicationScoped
public class PostRepositoryAdapter implements Ports.PostRepository {

    private final PostPanacheRepository panache;

    public PostRepositoryAdapter(PostPanacheRepository panache) {
        this.panache = panache;
    }

    @Override
    public Post save(Post post) {
        var entity = PostJpaEntity.fromDomain(post);
        panache.persist(entity);
        return post;
    }

    @Override
    public Optional<Post> findById(UUID id) {
        return panache.findByIdOptional(id).map(PostJpaEntity::toDomain);
    }

    @Override
    public List<Post> findAll() {
        return panache.findAll().stream().map(PostJpaEntity::toDomain).toList();
    }

    @Override
    public List<Post> findByAuthorIdAndStatus(UUID authorId, Post.Status status) {
        return panache.findByAuthorIdAndStatus(authorId, status.name()).stream().map(PostJpaEntity::toDomain).toList();
    }

    @Override
    public List<Post> findByStatus(Post.Status status) {
        return panache.findByStatus(status.name()).stream().map(PostJpaEntity::toDomain).toList();
    }

    @Override
    public void delete(Post post) {
        panache.deleteById(post.id());
    }

    @ApplicationScoped
    public static class PostPanacheRepository implements PanacheRepositoryBase<PostJpaEntity, UUID> {
        public List<PostJpaEntity> findByAuthorIdAndStatus(UUID authorId, String status) {
            return find("authorId = ?1 and status = ?2", authorId, status).list();
        }
        public List<PostJpaEntity> findByStatus(String status) {
            return find("status = ?1", status).list();
        }
    }
}
