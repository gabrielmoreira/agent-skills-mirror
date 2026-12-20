//! Input validation (SKILL.md §6): mirrors aggregate invariants for early errors.

use ref_domain::errors::DomainError;

use crate::post::command::CreatePostCommand;

/// Validates a create command; the aggregate remains the final authority.
pub fn validate_create(cmd: &CreatePostCommand) -> Result<(), DomainError> {
    if !(3..=255).contains(&cmd.title.len()) {
        return Err(DomainError::Validation(
            "Title must be 3-255 characters.".into(),
        ));
    }
    if !(3..=255).contains(&cmd.slug.len()) {
        return Err(DomainError::Validation(
            "Slug must be 3-255 characters.".into(),
        ));
    }
    if cmd.summary.len() < 3 {
        return Err(DomainError::Validation(
            "Summary must be at least 3 characters.".into(),
        ));
    }
    if cmd.body.len() < 3 {
        return Err(DomainError::Validation(
            "Body must be at least 3 characters.".into(),
        ));
    }
    Ok(())
}
