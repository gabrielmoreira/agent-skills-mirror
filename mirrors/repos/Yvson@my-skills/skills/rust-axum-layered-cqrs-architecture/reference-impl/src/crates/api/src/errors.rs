//! Problem JSON error mapping (SKILL.md §7): translate once, RFC 7807.

use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::Json;
use ref_application::shared::errors::AppError;
use ref_domain::errors::DomainError;
use serde::Serialize;

/// RFC 7807 Problem JSON body.
#[derive(Debug, Serialize)]
pub struct Problem {
    pub title: String,
    pub status: u16,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub detail: String,
}

/// Maps an application error to a Problem JSON response (SKILL.md §7).
/// Free function: `AppError` is foreign to this crate (orphan rule).
pub fn app_error_response(err: AppError) -> Response {
    let (status, title) = match &err {
        AppError::EntityNotFound(_) => (StatusCode::NOT_FOUND, "Not Found"),
        AppError::EntityAlreadyExists(_) => (StatusCode::CONFLICT, "Conflict"),
        AppError::Domain(DomainError::InvalidSlug(_))
        | AppError::Domain(DomainError::InvalidTransition(_))
        | AppError::Domain(DomainError::Validation(_)) => {
            (StatusCode::BAD_REQUEST, "Bad Request")
        }
    };
    let problem = Problem {
        title: title.to_string(),
        status: status.as_u16(),
        detail: err.to_string(),
    };
    (status, Json(problem)).into_response()
}

/// Builds a Problem response directly (auth/validation at the edge).
pub fn problem(status: StatusCode, title: &str, detail: &str) -> Response {
    let problem = Problem {
        title: title.to_string(),
        status: status.as_u16(),
        detail: detail.to_string(),
    };
    (status, Json(problem)).into_response()
}
