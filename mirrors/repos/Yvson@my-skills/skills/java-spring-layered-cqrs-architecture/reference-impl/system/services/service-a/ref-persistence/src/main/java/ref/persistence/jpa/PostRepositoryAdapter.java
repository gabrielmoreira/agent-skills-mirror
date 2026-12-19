package ref.persistence.jpa;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ref.domain.aggregate.Post;
import ref.domain.port.Ports;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Spring Data repository + domain-port adapter (SKILL.md §3 Persistence). */
@Repository
public class PostRepositoryAdapter implements Ports.PostRepository {

    private final PostJpaRepository jpa;

    public PostRepositoryAdapter(PostJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Post save(Post post) {
        jpa.save(PostJpaEntity.fromDomain(post));
        return post;
    }

    @Override
    public Optional<Post> findById(UUID id) {
        return jpa.findById(id).map(PostJpaEntity::toDomain);
    }

    @Override
    public List<Post> findAll() {
        return jpa.findAll().stream().map(PostJpaEntity::toDomain).toList();
    }

    @Override
    public List<Post> findByAuthorIdAndStatus(UUID authorId, Post.Status status) {
        return jpa.findByAuthorIdAndStatus(authorId, status.name()).stream().map(PostJpaEntity::toDomain).toList();
    }

    @Override
    public List<Post> findByStatus(Post.Status status) {
        return jpa.findByStatus(status.name()).stream().map(PostJpaEntity::toDomain).toList();
    }

    @Override
    public void delete(Post post) {
        jpa.deleteById(post.id());
    }

}
