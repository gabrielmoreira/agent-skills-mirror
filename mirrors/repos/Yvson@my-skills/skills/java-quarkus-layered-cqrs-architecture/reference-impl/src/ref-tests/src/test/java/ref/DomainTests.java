package ref;

import org.junit.jupiter.api.Test;
import ref.domain.DomainException;
import ref.domain.aggregate.Post;
import ref.domain.event.PostEvents;
import ref.domain.valueobject.Slug;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Aggregate/value-object tests need no mocks (SKILL.md §3.1). */
class DomainTests {

    private static final UUID AUTHOR = UUID.randomUUID();

    @Test
    void slugNormalizesAndValidates() {
        assertThat(Slug.of("Hello World!").value()).isEqualTo("hello-world");
        assertThatThrownBy(() -> Slug.of("ab")).isInstanceOf(DomainException.class);
    }

    @Test
    void createRaisesCreatedAndStartsDraft() {
        var post = Post.create("Valid Title", Slug.of("valid-title"), "Summary text", "Body content", AUTHOR);
        assertThat(post.status()).isEqualTo(Post.Status.DRAFT);
        assertThat(post.domainEvents()).anyMatch(e -> e instanceof PostEvents.PostCreated);
    }

    @Test
    void publishEnforcesInvariantsAndRaisesEvent() {
        var post = Post.create("Valid Title", Slug.of("valid-title"), "Summary text", "Body content", AUTHOR);
        post.clearDomainEvents();
        post.publish(Instant.now());
        assertThat(post.status()).isEqualTo(Post.Status.PUBLISHED);
        assertThat(post.domainEvents()).anyMatch(e -> e instanceof PostEvents.PostPublished);
        assertThatThrownBy(() -> post.publish(Instant.now()))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("already published");
    }

    @Test
    void createRejectsShortTitle() {
        assertThatThrownBy(() -> Post.create("ab", Slug.of("valid-title"), "Summary text", "Body content", AUTHOR))
                .isInstanceOf(DomainException.class);
    }
}
