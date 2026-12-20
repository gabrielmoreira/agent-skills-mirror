//! Queries (SKILL.md §6): immutable structs.

/// List posts visible to the current user.
#[derive(Debug, Clone)]
pub struct GetAllPostsQuery;

/// List published posts (public feed).
#[derive(Debug, Clone)]
pub struct GetFeedQuery;
