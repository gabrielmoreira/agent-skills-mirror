package ref.persistence.jpa;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import ref.domain.aggregate.Post;
import ref.domain.valueobject.Slug;

import java.time.Instant;
import java.util.UUID;

/**
 * JPA entity owned by Persistence (SKILL.md §3.1): domain aggregates stay
 * annotation-free; this entity adapts to/from the domain Post via the repository adapter.
 */
@Entity
@Table(name = "posts")
public class PostJpaEntity extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(nullable = false, length = 255)
    public String title;

    @Column(nullable = false, length = 255)
    public String slug;

    @Column(nullable = false, columnDefinition = "TEXT")
    public String summary;

    @Column(nullable = false, columnDefinition = "TEXT")
    public String body;

    @Column(nullable = false, length = 32)
    public String status; // enum name stored as varchar (domain Post.Status)

    @Column(name = "author_id", nullable = false)
    public UUID authorId;

    @Column(name = "created_at", nullable = false)
    public Instant createdAt;

    @Column(name = "updated_at")
    public Instant updatedAt;

    public static PostJpaEntity fromDomain(Post post) {
        var e = new PostJpaEntity();
        e.id = post.id();
        e.title = post.title();
        e.slug = post.slug().value();
        e.summary = post.summary();
        e.body = post.body();
        e.status = post.status().name();
        e.authorId = post.authorId();
        e.createdAt = post.createdAt();
        e.updatedAt = post.updatedAt();
        return e;
    }

    public Post toDomain() {
        var post = Post.create(title, Slug.fromExisting(slug), summary, body, authorId);
        if ("PUBLISHED".equals(status)) {
            post.clearDomainEvents();
            post.publish(createdAt);
            post.clearDomainEvents();
        } else {
            post.clearDomainEvents();
        }
        return post;
    }
}
