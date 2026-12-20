package ref.application.post

import ref.domain.aggregate.Post

/** Aggregate→Response mapper (SKILL.md §6). Aggregates are built via factories, never mapped into existence. */
fun Post.toResponse(): PostResponse = PostResponse(
    id = id,
    title = title,
    slug = slug!!.value,
    status = status.name,
)
