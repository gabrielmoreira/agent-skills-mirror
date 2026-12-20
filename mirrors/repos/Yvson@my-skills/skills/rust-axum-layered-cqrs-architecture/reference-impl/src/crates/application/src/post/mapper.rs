//! Aggregate→Response mapper (SKILL.md §6).
//! Aggregates are built via factories/behavior, never mapped into existence.

use ref_domain::aggregate::post::Post;

use crate::post::response::PostResponse;

/// Maps a Post aggregate to its response DTO.
pub fn to_response(post: &Post) -> PostResponse {
    PostResponse {
        id: post.id().to_string(),
        title: post.title().to_string(),
        slug: post.slug().value().to_string(),
        status: post.status().as_str().to_string(),
    }
}
