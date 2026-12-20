//! API config (SKILL.md §4.2/§4.3): env config, secrets via env only (§13.5).

use std::env;

/// Runtime settings for the API adapter.
#[derive(Debug, Clone)]
pub struct Config {
    pub addr: String,
    pub jwt_secret: String,
}

impl Config {
    /// Loads settings from the environment.
    pub fn from_env() -> Self {
        Self {
            addr: env_or("ADDR", ":8080"),
            jwt_secret: env_or(
                "JWT_SECRET_KEY",
                &env_or("ISSUER_SIGNING_KEY", "dev-only-change-me"),
            ),
        }
    }
}

fn env_or(key: &str, def: &str) -> String {
    env::var(key).ok().filter(|v| !v.is_empty()).unwrap_or_else(|| def.to_string())
}
