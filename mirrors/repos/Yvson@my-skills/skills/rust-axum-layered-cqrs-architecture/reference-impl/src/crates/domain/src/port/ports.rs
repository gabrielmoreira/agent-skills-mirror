//! Domain ports (SKILL.md §3).

use async_trait::async_trait;

use crate::aggregate::post::Post;
use crate::errors::DomainError;

/// Outbound port per aggregate root (SKILL.md §3).
#[async_trait]
pub trait PostRepository: Send + Sync {
    /// Inserts or updates the aggregate.
    async fn save(&self, post: &Post) -> Result<(), DomainError>;
    /// Loads one aggregate; `Ok(None)` when missing.
    async fn get(&self, id: &str) -> Result<Option<Post>, DomainError>;
    /// Lists every aggregate.
    async fn list_all(&self) -> Result<Vec<Post>, DomainError>;
    /// Lists aggregates owned by an author.
    async fn list_by_author(&self, author_id: &str) -> Result<Vec<Post>, DomainError>;
    /// Lists published aggregates only.
    async fn list_published(&self) -> Result<Vec<Post>, DomainError>;
    /// Deletes the aggregate.
    async fn delete(&self, post: &Post) -> Result<(), DomainError>;
}

/// Current-user port: user id + roles only (SKILL.md §9 leak note).
pub trait CurrentUserPort: Send + Sync {
    /// Subject/user id.
    fn user_id(&self) -> String;
    /// Whether the user has the role.
    fn has_role(&self, role: &str) -> bool;
}

/// Transaction boundary (SKILL.md §3): one per use case.
#[async_trait]
pub trait UnitOfWork: Send + Sync {
    /// Commits the transaction.
    async fn commit(&self) -> Result<(), DomainError>;
    /// Rolls back the transaction.
    async fn rollback(&self) -> Result<(), DomainError>;
}
