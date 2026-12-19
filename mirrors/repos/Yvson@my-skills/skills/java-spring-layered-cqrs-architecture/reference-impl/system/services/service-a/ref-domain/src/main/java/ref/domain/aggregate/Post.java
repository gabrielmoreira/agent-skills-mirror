package ref.domain.aggregate;

import ref.domain.DomainException;
import ref.domain.event.PostEvents;
import ref.domain.valueobject.Slug;

import java.time.Instant;
import java.util.UUID;

/**
 * Rich aggregate (SKILL.md §3.1): factory construction, guarded behavior,
 * invariants enforced here (final authority), domain events raised on change.
 * No JPA/Spring annotations — Persistence maps via converters/adapters.
 */
public final class Post extends AggregateRoot {

    public enum Status { DRAFT, PUBLISHED }

    private String title;
    private Slug slug;
    private String summary;
    private String body;
    private Status status;
    private UUID authorId;

    private Post() {} // Persistence materialization only

    public static Post create(String title, Slug slug, String summary, String body, UUID authorId) {
        guardTitle(title);
        if (slug == null) throw new DomainException("Slug is required.");
        if (summary == null || summary.isBlank()) throw new DomainException("Summary is required.");
        if (body == null || body.isBlank()) throw new DomainException("Body is required.");
        if (authorId == null || authorId.equals(UUID.fromString("00000000-0000-0000-0000-000000000000"))) {
            throw new DomainException("AuthorId is required.");
        }

        var post = new Post();
        post.id = UUID.randomUUID();
        post.title = title;
        post.slug = slug;
        post.summary = summary;
        post.body = body;
        post.authorId = authorId;
        post.status = Status.DRAFT;
        post.stampCreated();
        post.registerEvent(new PostEvents.PostCreated(post.id, post.authorId));
        return post;
    }

    public void publish(Instant when) {
        if (status == Status.PUBLISHED) throw new DomainException("Post is already published.");
        if (body == null || body.isBlank()) throw new DomainException("Cannot publish a post without a body.");
        this.status = Status.PUBLISHED;
        stampUpdated();
        registerEvent(new PostEvents.PostPublished(id, authorId, when));
    }

    public void rename(String title) {
        guardTitle(title);
        this.title = title;
        stampUpdated();
    }

    private static void guardTitle(String title) {
        if (title == null || title.isBlank() || title.length() < 3 || title.length() > 255) {
            throw new DomainException("Title must be 3-255 characters.");
        }
    }

    public String title() { return title; }
    public Slug slug() { return slug; }
    public String summary() { return summary; }
    public String body() { return body; }
    public Status status() { return status; }
    public UUID authorId() { return authorId; }
}
