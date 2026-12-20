//! JWT bearer middleware + CurrentUserPort adapter (SKILL.md §4.4/§7).
//! Prefer user id + roles only — exposing claims is a known leak (SKILL.md §9).

use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use axum::http::StatusCode;
use jsonwebtoken::{decode, DecodingKey, Validation};
use ref_domain::port::ports::CurrentUserPort;
use serde::Deserialize;

/// JWT claims used by the adapter.
#[derive(Debug, Deserialize)]
pub struct Claims {
    pub sub: String,
    #[serde(default)]
    pub groups: Vec<String>,
    #[serde(default)]
    pub roles: Vec<String>,
}

/// CurrentUserPort adapter over JWT claims.
#[derive(Debug, Clone)]
pub struct CurrentUser {
    user_id: String,
    roles: Vec<String>,
}

impl CurrentUser {
    /// Builds the adapter from claims.
    pub fn from_claims(claims: Claims) -> Self {
        let mut roles = claims.groups;
        roles.extend(claims.roles);
        Self {
            user_id: claims.sub,
            roles,
        }
    }

    /// Anonymous user (optional-auth endpoints).
    pub fn anonymous() -> Self {
        Self {
            user_id: "00000000-0000-0000-0000-000000000000".to_string(),
            roles: Vec::new(),
        }
    }
}

impl CurrentUserPort for CurrentUser {
    fn user_id(&self) -> String {
        self.user_id.clone()
    }

    fn has_role(&self, role: &str) -> bool {
        self.roles.iter().any(|r| r == role)
    }
}

/// Decodes and validates the bearer token; `None` on any failure.
pub fn decode_bearer(parts: &Parts, secret: &str) -> Option<CurrentUser> {
    let header = parts.headers.get("Authorization")?.to_str().ok()?;
    let token = header.strip_prefix("Bearer ")?;
    let decoded = decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret.as_bytes()),
        &Validation::default(),
    )
    .ok()?;
    Some(CurrentUser::from_claims(decoded.claims))
}

/// Extractor: rejects unauthenticated requests with 401 Problem JSON.
pub struct AuthUser(pub CurrentUser);

impl<S> FromRequestParts<S> for AuthUser
where
    S: Send + Sync,
{
    type Rejection = (StatusCode, String);

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        // Secret is read from the environment by the composition root and
        // stored in request extensions by `auth_middleware` (see app.rs).
        let secret = parts
            .extensions
            .get::<String>()
            .cloned()
            .unwrap_or_else(|| "dev-only-change-me".to_string());
        match decode_bearer(parts, &secret) {
            Some(user) => Ok(AuthUser(user)),
            None => Err((StatusCode::UNAUTHORIZED, "missing or invalid bearer token".into())),
        }
    }
}

/// Extractor: attaches a user when a valid token is present, else anonymous.
pub struct OptionalUser(pub CurrentUser);

impl<S> FromRequestParts<S> for OptionalUser
where
    S: Send + Sync,
{
    type Rejection = std::convert::Infallible;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let secret = parts
            .extensions
            .get::<String>()
            .cloned()
            .unwrap_or_else(|| "dev-only-change-me".to_string());
        Ok(OptionalUser(
            decode_bearer(parts, &secret).unwrap_or_else(CurrentUser::anonymous),
        ))
    }
}
