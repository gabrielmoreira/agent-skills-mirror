//! Enums (SKILL.md §2): e.g. PostStatus { Draft, Published }.

/// Lifecycle status of a Post aggregate.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PostStatus {
    Draft,
    Published,
}

impl PostStatus {
    /// Wire/storage name.
    pub fn as_str(&self) -> &'static str {
        match self {
            PostStatus::Draft => "DRAFT",
            PostStatus::Published => "PUBLISHED",
        }
    }

    /// Parses the wire/storage name.
    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "DRAFT" => Some(PostStatus::Draft),
            "PUBLISHED" => Some(PostStatus::Published),
            _ => None,
        }
    }
}
