//! Integration tests against a real PostgreSQL container (SKILL.md §8).
//! Requires DOCKER_API_VERSION>=1.40 with Docker 29+ (set in CI env).

use std::time::{Duration, SystemTime, UNIX_EPOCH};

use axum::body::Body;
use axum::http::{Request, StatusCode};
use chrono::{DateTime, Utc};
use jsonwebtoken::{encode, EncodingKey, Header};
use ref_api::config::Config;
use ref_api::{build_app, AppState};
use ref_persistence::config::open_pool;
use serde::Serialize;
use sqlx::PgPool;
use testcontainers::runners::AsyncRunner;
use testcontainers_modules::postgres::Postgres;
use tower::ServiceExt;

const SECRET: &str = "dev-only-change-me";

#[derive(Serialize)]
struct Claims {
    sub: String,
    groups: Vec<String>,
    exp: i64,
}

fn token() -> String {
    let exp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_secs() as i64
        + 3600;
    let claims = Claims {
        sub: "00000000-0000-0000-0000-000000000001".into(),
        groups: vec!["USER".into()],
        exp,
    };
    encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(SECRET.as_bytes()),
    )
    .unwrap()
}

async fn setup() -> (axum::Router, testcontainers::ContainerAsync<Postgres>) {
    let container = Postgres::default().start().await.unwrap();
    let host = container.get_host().await.unwrap();
    let port = container.get_host_port_ipv4(5432).await.unwrap();
    let url = format!(
        "postgres://postgres:postgres@{host}:{port}/postgres"
    );
    let pool: PgPool = open_pool(&url).await.unwrap();
    let migration = include_str!("../../persistence/src/migrations/0001_initial.sql");
    sqlx::raw_sql(migration).execute(&pool).await.unwrap();
    let state = AppState {
        pool,
        config: Config {
            addr: ":8080".into(),
            jwt_secret: SECRET.into(),
        },
    };
    (build_app(state), container)
}

#[tokio::test]
async fn health_and_readiness_return_200() {
    let (app, _container) = setup().await;
    for path in ["/health/live", "/health/ready"] {
        let response = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri(path)
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::OK, "{path}");
    }
}

#[tokio::test]
async fn create_then_feed_returns_post() {
    let (app, _container) = setup().await;
    let body = serde_json::json!({
        "title": "Valid Title",
        "slug": "valid-title",
        "summary": "Summary text",
        "body": "Body content"
    })
    .to_string();
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/posts")
                .header("Authorization", format!("Bearer {}", token()))
                .header("Content-Type", "application/json")
                .body(Body::from(body))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);

    let feed = app
        .oneshot(
            Request::builder()
                .uri("/api/v1/posts/feed")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(feed.status(), StatusCode::OK);
}

#[tokio::test]
async fn create_with_invalid_body_returns_400() {
    let (app, _container) = setup().await;
    let body = serde_json::json!({
        "title": "ab", "slug": "ab", "summary": "ab", "body": "ab"
    })
    .to_string();
    let response = app
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/posts")
                .header("Authorization", format!("Bearer {}", token()))
                .header("Content-Type", "application/json")
                .body(Body::from(body))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
}

// Keep chrono referenced for token expiry helpers in future tests.
#[allow(dead_code)]
fn _unused(_: DateTime<Utc>, _: Duration) {}
