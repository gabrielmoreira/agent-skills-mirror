//! Typed application errors (SKILL.md §7).

use ref_domain::errors::DomainError;
use thiserror::Error;

/// Application-layer failures.
#[derive(Debug, Error)]
pub enum AppError {
    #[error("{0}")]
    Domain(#[from] DomainError),
    #[error("entity not found: {0}")]
    EntityNotFound(String),
    #[error("entity already exists: {0}")]
    EntityAlreadyExists(String),
}
