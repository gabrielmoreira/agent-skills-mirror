//! Post domain events (SKILL.md §10.1).

use chrono::{DateTime, Utc};
use uuid::Uuid;

/// Raised by `Post::create`.
#[derive(Debug, Clone)]
pub struct PostCreated {
    pub post_id: String,
    pub author_id: String,
    pub event_id: String,
    pub occurred_at: DateTime<Utc>,
    pub correlation_id: String,
}

impl PostCreated {
    /// Builds the event with fresh ids/timestamps.
    pub fn new(post_id: &str, author_id: &str) -> Self {
        Self {
            post_id: post_id.to_string(),
            author_id: author_id.to_string(),
            event_id: Uuid::new_v4().to_string(),
            occurred_at: Utc::now(),
            correlation_id: Uuid::new_v4().to_string(),
        }
    }
}

/// Raised by `Post::publish`.
#[derive(Debug, Clone)]
pub struct PostPublished {
    pub post_id: String,
    pub author_id: String,
    pub date_publish: DateTime<Utc>,
    pub event_id: String,
    pub occurred_at: DateTime<Utc>,
    pub correlation_id: String,
}

impl PostPublished {
    /// Builds the event with fresh ids/timestamps.
    pub fn new(post_id: &str, author_id: &str, when: DateTime<Utc>) -> Self {
        Self {
            post_id: post_id.to_string(),
            author_id: author_id.to_string(),
            date_publish: when,
            event_id: Uuid::new_v4().to_string(),
            occurred_at: Utc::now(),
            correlation_id: Uuid::new_v4().to_string(),
        }
    }
}

/// All Post domain events (cloneable enum for aggregate storage).
#[derive(Debug, Clone)]
pub enum DomainEvent {
    Created(PostCreated),
    Published(PostPublished),
}
