//! SQLx row types owned by Persistence (SKILL.md §3.1).
//! Domain aggregates stay annotation-free; this row adapts to/from the domain Post.

use chrono::{DateTime, Utc};
use ref_domain::aggregate::post::Post;
use ref_domain::enums::PostStatus;
use ref_domain::errors::DomainError;
use ref_domain::value_object::slug::Slug;
use uuid::Uuid;

/// Persistence-owned row for the posts table.
#[derive(Debug, Clone, sqlx::FromRow)]
pub struct PostRow {
    pub id: Uuid,
    pub title: String,
    pub slug: String,
    pub summary: String,
    pub body: String,
    pub status: String,
    pub author_id: Uuid,
    pub created_at: DateTime<Utc>,
    pub updated_at: Option<DateTime<Utc>>,
    pub deleted_at: Option<DateTime<Utc>>,
}

impl PostRow {
    /// Maps a domain Post to a row.
    pub fn from_domain(post: &Post) -> Self {
        Self {
            id: Uuid::parse_str(post.id()).expect("aggregate id is a uuid"),
            title: post.title().to_string(),
            slug: post.slug().value().to_string(),
            summary: post.summary().to_string(),
            body: post.body().to_string(),
            status: post.status().as_str().to_string(),
            author_id: Uuid::parse_str(post.author_id()).expect("author id is a uuid"),
            created_at: post.base().created_at(),
            updated_at: post.base().updated_at(),
            deleted_at: post.base().deleted_at(),
        }
    }

    /// Rehydrates a domain Post from a row (factory + behavior, SKILL.md §3.1).
    pub fn to_domain(&self) -> Result<Post, DomainError> {
        let slug = Slug::from_existing(&self.slug)?;
        let mut post = Post::create(
            &self.title,
            slug,
            &self.summary,
            &self.body,
            &self.author_id.to_string(),
        )?;
        post.base_mut().set_id_for_rehydration(self.id.to_string());
        if PostStatus::from_str(&self.status) == Some(PostStatus::Published) {
            post.base_mut().clear_domain_events();
            post.publish(self.created_at)?;
            post.base_mut().clear_domain_events();
        } else {
            post.base_mut().clear_domain_events();
        }
        Ok(post)
    }
}
