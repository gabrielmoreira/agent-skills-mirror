//! API crate (SKILL.md §4): axum inbound adapter + composition root.

pub mod app;
pub mod config;
pub mod errors;
pub mod routers;
pub mod security;

pub use app::build_app;

use sqlx::PgPool;

/// Composition-root state shared by routers (SKILL.md §4.2).
#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
    pub config: config::Config,
}
