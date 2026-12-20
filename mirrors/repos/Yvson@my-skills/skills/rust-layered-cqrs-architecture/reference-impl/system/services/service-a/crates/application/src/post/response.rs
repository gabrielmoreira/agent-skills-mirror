//! Response DTOs (SKILL.md §6): never return aggregates.

/// Single post view.
#[derive(Debug, Clone)]
pub struct PostResponse {
    pub id: String,
    pub title: String,
    pub slug: String,
    pub status: String,
}

/// List view.
#[derive(Debug, Clone)]
pub struct GetAllPostsResponse {
    pub posts: Vec<PostResponse>,
}
