//! Persistence wiring (SKILL.md §4.5): pool factory from env.

use std::env;

/// Builds the database URL from env (SKILL.md §4.3): DATABASE_URL wins,
/// else PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD.
pub fn database_url() -> String {
    if let Ok(url) = env::var("DATABASE_URL") {
        if !url.is_empty() {
            return url;
        }
    }
    let host = env_or("PGHOST", "localhost");
    let port = env_or("PGPORT", "5432");
    let db = env_or("PGDATABASE", "refdb");
    let user = env_or("PGUSER", "ref");
    let pass = env_or("PGPASSWORD", "ref");
    format!("postgres://{user}:{pass}@{host}:{port}/{db}")
}

fn env_or(key: &str, def: &str) -> String {
    env::var(key).ok().filter(|v| !v.is_empty()).unwrap_or_else(|| def.to_string())
}

/// Opens the PostgreSQL pool (SKILL.md §4.5).
pub async fn open_pool(url: &str) -> Result<sqlx::PgPool, sqlx::Error> {
    sqlx::postgres::PgPoolOptions::new()
        .max_connections(10)
        .connect(url)
        .await
}
