package ref.domain.port

import ref.domain.PostStatus
import ref.domain.aggregate.Post
import java.util.UUID

/** Domain ports (SKILL.md §3): interfaces implemented by Persistence adapters. */
interface PostRepository {
    fun save(post: Post): Post
    fun findById(id: UUID): Post?
    fun findAll(): List<Post>
    fun findByAuthorId(authorId: UUID): List<Post>
    fun findByStatus(status: PostStatus): List<Post>
    fun delete(post: Post)
}

/** Current-user port: user id + roles only (SKILL.md §9 leak note). */
interface CurrentUserPort {
    fun userId(): UUID
    fun hasRole(role: String): Boolean
}
