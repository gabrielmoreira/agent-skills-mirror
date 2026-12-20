//! Bootstrap (SKILL.md §4.1): process bootstrap ONLY — config + pool + serve.

use ref_api::{build_app, AppState};
use ref_api::config::Config;
use ref_persistence::config::{database_url, open_pool};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let config = Config::from_env();
    let pool = open_pool(&database_url()).await?;
    let state = AppState {
        pool,
        config: config.clone(),
    };
    let app = build_app(state);
    let listener = tokio::net::TcpListener::bind(&config.addr).await?;
    println!("listening on {}", config.addr);
    axum::serve(listener, app).await?;
    Ok(())
}
