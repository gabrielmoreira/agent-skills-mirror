package ref.application.post

import org.springframework.context.ApplicationEventPublisher
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import ref.application.shared.EntityNotFoundException
import ref.domain.PostStatus
import ref.domain.aggregate.Post
import ref.domain.port.CurrentUserPort
import ref.domain.port.PostRepository
import ref.domain.valueobject.Slug
import java.time.Instant

/**
 * Application services (SKILL.md §3/§6): orchestration only.
 * Load-or-create aggregate → invoke behavior → save (transaction commits) → publish events.
 */
@Service
class PostHandlers(
    private val posts: PostRepository,
    private val currentUser: CurrentUserPort,
    private val events: ApplicationEventPublisher,
) {

    @Transactional
    fun create(cmd: CreatePostCommand): PostResponse {
        val post = Post.create(cmd.title, Slug.of(cmd.slug), cmd.summary, cmd.body, currentUser.userId())
        posts.save(post)
        post.domainEvents.forEach { events.publishEvent(it) }
        post.clearDomainEvents()
        return post.toResponse()
    }

    @Transactional
    fun publish(cmd: PublishPostCommand): PostResponse {
        val post = posts.findById(cmd.id)
            ?: throw EntityNotFoundException("Post ${cmd.id} was not found.")
        post.publish(Instant.now()) // invariant enforced by the aggregate
        posts.save(post)
        post.domainEvents.forEach { events.publishEvent(it) }
        post.clearDomainEvents()
        return post.toResponse()
    }

    @Transactional(readOnly = true)
    fun getAll(query: GetAllPostsQuery): GetAllPostsResponse {
        // Visibility rules (SKILL.md §3): Admin=all, authenticated=own.
        val found = if (currentUser.hasRole("ADMIN")) {
            posts.findAll()
        } else {
            posts.findByAuthorId(currentUser.userId())
        }
        return GetAllPostsResponse(found.map { it.toResponse() })
    }

    @Transactional(readOnly = true)
    fun getFeed(query: GetFeedQuery): GetAllPostsResponse {
        val found = posts.findByStatus(PostStatus.PUBLISHED)
        return GetAllPostsResponse(found.map { it.toResponse() })
    }
}
