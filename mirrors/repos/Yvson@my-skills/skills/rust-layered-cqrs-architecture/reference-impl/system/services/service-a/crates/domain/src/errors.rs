//! Domain errors (SKILL.md §3.1/§7): mapped to 400 Problem JSON by middleware.

use thiserror::Error;

/// Errors raised when an aggregate invariant is violated.
#[derive(Debug, Error)]
pub enum DomainError {
    #[error("invalid slug: {0}")]
    InvalidSlug(String),
    #[error("{0}")]
    InvalidTransition(String),
    #[error("{0}")]
    Validation(String),
}
