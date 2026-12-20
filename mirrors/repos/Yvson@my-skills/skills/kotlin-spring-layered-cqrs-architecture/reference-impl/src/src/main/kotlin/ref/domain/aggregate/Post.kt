package ref.domain.aggregate

import ref.domain.DomainException
import ref.domain.PostStatus
import ref.domain.event.PostCreated
import ref.domain.event.PostPublished
import ref.domain.valueobject.Slug
import java.time.Instant
import java.util.UUID

/**
 * Rich Post aggregate (SKILL.md §3.1): factory, guarded behavior, events.
 * No Spring/JPA types — Persistence maps via adapters.
 */
class Post private constructor() : AggregateRoot() {

    var title: String = ""
        private set

    var slug: Slug? = null
        private set

    var summary: String = ""
        private set

    var body: String = ""
        private set

    var status: PostStatus = PostStatus.DRAFT
        private set

    var authorId: UUID? = null
        private set

    fun publish(when_: Instant) {
        if (status == PostStatus.PUBLISHED) throw DomainException("Post is already published.")
        if (body.isBlank()) throw DomainException("Cannot publish a post without a body.")
        status = PostStatus.PUBLISHED
        stampUpdated()
        registerEvent(PostPublished(id, authorId!!, when_))
    }

    fun rename(newTitle: String) {
        guardTitle(newTitle)
        title = newTitle
        stampUpdated()
    }

    companion object {
        fun create(title: String, slug: Slug, summary: String, body: String, authorId: UUID): Post {
            guardTitle(title)
            if (summary.isBlank()) throw DomainException("Summary is required.")
            if (body.isBlank()) throw DomainException("Body is required.")
            if (authorId == UUID.fromString("00000000-0000-0000-0000-000000000000")) {
                throw DomainException("AuthorId is required.")
            }
            val post = Post()
            post.id = UUID.randomUUID()
            post.title = title
            post.slug = slug
            post.summary = summary
            post.body = body
            post.authorId = authorId
            post.status = PostStatus.DRAFT
            post.stampCreated()
            post.registerEvent(PostCreated(post.id, authorId))
            return post
        }

        private fun guardTitle(title: String) {
            if (title.isBlank() || title.length !in 3..255) {
                throw DomainException("Title must be 3-255 characters.")
            }
        }
    }
}
