//! Commands (SKILL.md §6): immutable structs.

/// Create a new post.
#[derive(Debug, Clone)]
pub struct CreatePostCommand {
    pub title: String,
    pub slug: String,
    pub summary: String,
    pub body: String,
}

/// Publish an existing post.
#[derive(Debug, Clone)]
pub struct PublishPostCommand {
    pub id: String,
}
