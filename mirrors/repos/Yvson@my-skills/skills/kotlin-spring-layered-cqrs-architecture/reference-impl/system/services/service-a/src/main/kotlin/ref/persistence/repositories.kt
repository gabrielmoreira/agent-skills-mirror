package ref.persistence

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import ref.domain.PostStatus
import ref.domain.aggregate.Post
import ref.domain.port.PostRepository
import java.util.UUID

/** Spring Data repository (Persistence-owned queries). */
interface PostJpaRepository : JpaRepository<PostJpaEntity, UUID> {
    fun findByAuthorId(authorId: UUID): List<PostJpaEntity>
    fun findByStatus(status: String): List<PostJpaEntity>
}

/** Domain-port adapter over Spring Data JPA (SKILL.md §3 Persistence). */
@Repository
class PostRepositoryAdapter(
    private val jpa: PostJpaRepository,
) : PostRepository {

    override fun save(post: Post): Post {
        jpa.save(PostJpaEntity.fromDomain(post))
        return post
    }

    override fun findById(id: UUID): Post? =
        jpa.findById(id).map { it.toDomain() }.orElse(null)

    override fun findAll(): List<Post> =
        jpa.findAll().map { it.toDomain() }

    override fun findByAuthorId(authorId: UUID): List<Post> =
        jpa.findByAuthorId(authorId).map { it.toDomain() }

    override fun findByStatus(status: PostStatus): List<Post> =
        jpa.findByStatus(status.name).map { it.toDomain() }

    override fun delete(post: Post) {
        jpa.deleteById(post.id)
    }
}
