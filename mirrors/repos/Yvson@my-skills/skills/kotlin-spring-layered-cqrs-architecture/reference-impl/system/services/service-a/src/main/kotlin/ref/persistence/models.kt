package ref.persistence

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import ref.domain.PostStatus
import ref.domain.aggregate.Post
import ref.domain.valueobject.Slug
import java.time.Instant
import java.util.UUID

/**
 * JPA entity owned by Persistence (SKILL.md §3.1): domain aggregates stay
 * annotation-free; this entity adapts to/from the domain Post.
 */
@Entity
@Table(name = "posts")
class PostJpaEntity(
    @Id var id: UUID = UUID.randomUUID(),

    @Column(nullable = false, length = 255)
    var title: String = "",

    @Column(nullable = false, length = 255)
    var slug: String = "",

    @Column(nullable = false, columnDefinition = "TEXT")
    var summary: String = "",

    @Column(nullable = false, columnDefinition = "TEXT")
    var body: String = "",

    @Column(nullable = false, length = 32)
    var status: String = PostStatus.DRAFT.name,

    @Column(name = "author_id", nullable = false)
    var authorId: UUID = UUID.randomUUID(),

    @Column(name = "created_at", nullable = false)
    var createdAt: Instant = Instant.now(),

    @Column(name = "updated_at")
    var updatedAt: Instant? = null,
) {
    companion object {
        fun fromDomain(post: Post): PostJpaEntity = PostJpaEntity(
            id = post.id,
            title = post.title,
            slug = post.slug!!.value,
            summary = post.summary,
            body = post.body,
            status = post.status.name,
            authorId = post.authorId!!,
            createdAt = post.createdAt,
            updatedAt = post.updatedAt,
        )
    }

    fun toDomain(): Post {
        val post = Post.create(title, Slug.fromExisting(slug), summary, body, authorId)
        post.setIdForRehydration(id)
        if (status == PostStatus.PUBLISHED.name) {
            post.clearDomainEvents()
            post.publish(createdAt)
            post.clearDomainEvents()
        } else {
            post.clearDomainEvents()
        }
        return post
    }
}
