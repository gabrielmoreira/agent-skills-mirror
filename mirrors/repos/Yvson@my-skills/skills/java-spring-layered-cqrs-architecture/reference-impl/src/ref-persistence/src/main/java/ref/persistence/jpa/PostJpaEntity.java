package ref.persistence.jpa;

import jakarta.persistence.*;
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
public class PostJpaEntity {

    @Id
    private UUID id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, length = 255)
    private String slug;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(nullable = false, length = 32)
    private String status; // enum name stored as varchar (domain Post.Status)

    @Column(name = "author_id", nullable = false)
    private UUID authorId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    protected PostJpaEntity() {}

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
        // Rehydrate via factory then restore state through package-private accessors in the adapter.
        // Simplified for the reference: create + publish if needed. Production adapters use reflection-free
        // rehydration factories on the aggregate (Post.rehydrate(...)).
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

    public UUID getId() { return id; }
    public String getTitle() { return title; }
    public String getSlug() { return slug; }
    public String getStatus() { return status; }
    public UUID getAuthorId() { return authorId; }
}
