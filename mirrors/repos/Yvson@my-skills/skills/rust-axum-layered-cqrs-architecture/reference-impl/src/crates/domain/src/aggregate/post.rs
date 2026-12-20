//! Post aggregate (SKILL.md §3.1 sketch): factory, guarded behavior, events.

use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::aggregate::base::AggregateRoot;
use crate::enums::PostStatus;
use crate::errors::DomainError;
use crate::event::post_events::{DomainEvent, PostCreated, PostPublished};
use crate::value_object::slug::Slug;

/// Rich Post aggregate root.
#[derive(Debug, Clone)]
pub struct Post {
    base: AggregateRoot,
    title: String,
    slug: Option<Slug>,
    summary: String,
    body: String,
    status: PostStatus,
    author_id: Option<String>,
}

impl Post {
    /// Factory (SKILL.md §3.1): guards invariants, raises PostCreated.
    pub fn create(
        title: &str,
        slug: Slug,
        summary: &str,
        body: &str,
        author_id: &str,
    ) -> Result<Self, DomainError> {
        Self::guard_title(title)?;
        if summary.trim().is_empty() {
            return Err(DomainError::Validation("Summary is required.".into()));
        }
        if body.trim().is_empty() {
            return Err(DomainError::Validation("Body is required.".into()));
        }
        if author_id.is_empty() || author_id == "00000000-0000-0000-0000-000000000000" {
            return Err(DomainError::Validation("AuthorId is required.".into()));
        }
        let mut post = Self {
            base: AggregateRoot::new(Uuid::new_v4().to_string()),
            title: title.to_string(),
            slug: Some(slug),
            summary: summary.to_string(),
            body: body.to_string(),
            status: PostStatus::Draft,
            author_id: Some(author_id.to_string()),
        };
        post.base.stamp_created();
        post.base.register_event(DomainEvent::Created(PostCreated::new(
            post.id(),
            post.author_id.as_deref().unwrap_or(""),
        )));
        Ok(post)
    }

    /// Publishes the post: guards invariants, raises PostPublished.
    pub fn publish(&mut self, when: DateTime<Utc>) -> Result<(), DomainError> {
        if self.status == PostStatus::Published {
            return Err(DomainError::InvalidTransition(
                "Post is already published.".into(),
            ));
        }
        if self.body.trim().is_empty() {
            return Err(DomainError::InvalidTransition(
                "Cannot publish a post without a body.".into(),
            ));
        }
        self.status = PostStatus::Published;
        self.base.stamp_updated();
        self.base.register_event(DomainEvent::Published(PostPublished::new(
            self.id(),
            self.author_id.as_deref().unwrap_or(""),
            when,
        )));
        Ok(())
    }

    /// Renames the post: guards the title invariant, then mutates.
    pub fn rename(&mut self, title: &str) -> Result<(), DomainError> {
        Self::guard_title(title)?;
        self.title = title.to_string();
        self.base.stamp_updated();
        Ok(())
    }

    fn guard_title(title: &str) -> Result<(), DomainError> {
        if title.trim().is_empty() || !(3..=255).contains(&title.len()) {
            return Err(DomainError::Validation(
                "Title must be 3-255 characters.".into(),
            ));
        }
        Ok(())
    }

    /// Aggregate id.
    pub fn id(&self) -> &str {
        self.base.id()
    }

    /// Base (audit stamps + events).
    pub fn base(&self) -> &AggregateRoot {
        &self.base
    }

    /// Mutable base for Persistence rehydration.
    pub fn base_mut(&mut self) -> &mut AggregateRoot {
        &mut self.base
    }

    /// Title.
    pub fn title(&self) -> &str {
        &self.title
    }

    /// Slug (always set after create).
    pub fn slug(&self) -> &Slug {
        self.slug.as_ref().expect("slug set by factory")
    }

    /// Summary.
    pub fn summary(&self) -> &str {
        &self.summary
    }

    /// Body.
    pub fn body(&self) -> &str {
        &self.body
    }

    /// Status.
    pub fn status(&self) -> PostStatus {
        self.status
    }

    /// Author id.
    pub fn author_id(&self) -> &str {
        self.author_id.as_deref().unwrap_or("")
    }
}
