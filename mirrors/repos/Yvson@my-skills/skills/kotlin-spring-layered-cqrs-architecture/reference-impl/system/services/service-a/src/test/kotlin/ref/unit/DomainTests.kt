package ref.unit

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import ref.domain.DomainException
import ref.domain.PostStatus
import ref.domain.aggregate.Post
import ref.domain.event.PostCreated
import ref.domain.event.PostPublished
import ref.domain.valueobject.Slug
import java.time.Instant
import java.util.UUID

/** Aggregate/value-object tests need no mocks (SKILL.md §3.1). */
class DomainTests {

    private val author: UUID = UUID.randomUUID()

    @Test
    fun slugNormalizesAndValidates() {
        assertEquals("hello-world", Slug.of("Hello World!").value)
        assertThrows<DomainException> { Slug.of("ab") }
    }

    @Test
    fun createRaisesCreatedAndStartsDraft() {
        val post = Post.create("Valid Title", Slug.of("valid-title"), "Summary text", "Body content", author)
        assertEquals(PostStatus.DRAFT, post.status)
        assertTrue(post.domainEvents.any { it is PostCreated })
    }

    @Test
    fun publishEnforcesInvariantsAndRaisesEvent() {
        val post = Post.create("Valid Title", Slug.of("valid-title"), "Summary text", "Body content", author)
        post.clearDomainEvents()
        post.publish(Instant.now())
        assertEquals(PostStatus.PUBLISHED, post.status)
        assertTrue(post.domainEvents.any { it is PostPublished })
        val ex = assertThrows<DomainException> { post.publish(Instant.now()) }
        assertTrue(ex.message!!.contains("already published"))
    }

    @Test
    fun createRejectsShortTitle() {
        assertThrows<DomainException> {
            Post.create("ab", Slug.of("valid-title"), "Summary text", "Body content", author)
        }
    }
}
