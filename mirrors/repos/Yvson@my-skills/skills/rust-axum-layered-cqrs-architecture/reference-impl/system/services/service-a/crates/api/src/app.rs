//! App factory (SKILL.md §4.2): middleware + routers — registration ONLY.
//! Auth is enforced by the `AuthUser`/`OptionalUser` extractors (security.rs);
//! this factory only injects the JWT secret into request extensions.

use axum::middleware::{self, Next};
use axum::response::Response;
use axum::routing::get;
use axum::Router;

use crate::routers;
use crate::AppState;

/// Builds the axum Router from composition-root state (SKILL.md §4.2).
pub fn build_app(state: AppState) -> Router {
    let secret = state.config.jwt_secret.clone();
    Router::new()
        .route("/health/live", get(routers::health_live))
        .route("/health/ready", get(routers::health_ready))
        .merge(routers::post_routes())
        .layer(middleware::from_fn_with_state(secret, inject_secret))
        .with_state(state)
}

/// Injects the JWT secret into request extensions for the auth extractors.
async fn inject_secret(
    axum::extract::State(secret): axum::extract::State<String>,
    mut req: axum::extract::Request,
    next: Next,
) -> Response {
    req.extensions_mut().insert(secret);
    next.run(req).await
}
