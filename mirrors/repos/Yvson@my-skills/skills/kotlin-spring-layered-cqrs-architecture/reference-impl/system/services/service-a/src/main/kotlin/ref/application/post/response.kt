package ref.application.post

import java.util.UUID

/** Response DTOs (SKILL.md §6): never return aggregates. */
data class PostResponse(
    val id: UUID,
    val title: String,
    val slug: String,
    val status: String,
)

data class GetAllPostsResponse(val posts: List<PostResponse>)
