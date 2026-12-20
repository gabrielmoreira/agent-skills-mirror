package ref.unit

import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.context.ApplicationEventPublisher
import ref.application.post.CreatePostCommand
import ref.application.post.PostHandlers
import ref.application.post.PublishPostCommand
import ref.application.shared.EntityNotFoundException
import ref.domain.aggregate.Post
import ref.domain.port.CurrentUserPort
import ref.domain.port.PostRepository
import java.util.UUID

/** Handler tests mock ports and assert orchestration (SKILL.md §8). */
class HandlerTests {

    private val posts: PostRepository = mockk()
    private val currentUser: CurrentUserPort = mockk()
    private val events: ApplicationEventPublisher = mockk(relaxed = true)
    private val handlers = PostHandlers(posts, currentUser, events)

    @Test
    fun createSavesAndPublishesEvents() {
        val authorId = UUID.randomUUID()
        every { currentUser.userId() } returns authorId
        every { posts.save(any()) } answers { firstArg() }

        val result = handlers.create(
            CreatePostCommand("Valid Title", "valid-title", "Summary text", "Body content"),
        )

        assertEquals("Valid Title", result.title)
        verify {
            posts.save(match { p: Post -> p.authorId == authorId && p.slug!!.value == "valid-title" })
        }
        verify(atLeast = 1) { events.publishEvent(any<Any>()) }
    }

    @Test
    fun publishReturnsNotFoundWhenMissing() {
        every { posts.findById(any()) } returns null

        assertThrows<EntityNotFoundException> {
            handlers.publish(PublishPostCommand(UUID.randomUUID()))
        }
        verify(exactly = 0) { posts.save(any()) }
    }
}
