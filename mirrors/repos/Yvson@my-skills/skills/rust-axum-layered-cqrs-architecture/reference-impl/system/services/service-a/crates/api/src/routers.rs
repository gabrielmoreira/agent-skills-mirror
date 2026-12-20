//! Thin routers (SKILL.md §4.4): authorize → validate → delegate → respond. No logic.
//!
//! Transaction shape (SKILL.md §3): `begin_tx` starts one sqlx transaction
//! shared between the repository and the UoW; handlers commit on success.
//! On error the transaction is rolled back by dropping it.

use std::sync::Arc;

use axum::extract::{Path, State};
use axum::routing::{get, post};
use axum::{Json, Router};
use ref_application::config::make_post_handlers;
use ref_application::post::command::{CreatePostCommand, PublishPostCommand};
use ref_application::post::query::{GetAllPostsQuery, GetFeedQuery};
use ref_application::shared::errors::AppError;
use ref_domain::errors::DomainError;
use ref_domain::port::ports::CurrentUserPort;
use ref_persistence::repositories::{begin_tx, SqlxPostRepository, SqlxUnitOfWork};
use serde::{Deserialize, Serialize};

use crate::errors::app_error_response;
use crate::security::{AuthUser, OptionalUser};
use crate::AppState;

/// Create-post request body (validated at the edge, SKILL.md §7).
#[derive(Debug, Deserialize)]
pub struct CreatePostRequest {
    pub title: String,
    pub slug: String,
    pub summary: String,
    pub body: String,
}

/// Post response DTO (never the aggregate, SKILL.md §6).
#[derive(Debug, Serialize)]
pub struct PostResponseOut {
    pub id: String,
    pub title: String,
    pub slug: String,
    pub status: String,
}

/// List response DTO.
#[derive(Debug, Serialize)]
pub struct GetAllPostsOut {
    pub posts: Vec<PostResponseOut>,
}

fn out(r: &ref_application::post::response::PostResponse) -> PostResponseOut {
    PostResponseOut {
        id: r.id.clone(),
        title: r.title.clone(),
        slug: r.slug.clone(),
        status: r.status.clone(),
    }
}

type Handlers = ref_application::post::handler::PostHandlers<SqlxPostRepository, SqlxUnitOfWork>;

async fn handlers_for(
    state: &AppState,
    user: Arc<dyn CurrentUserPort>,
) -> Result<Handlers, AppError> {
    let tx = begin_tx(&state.pool)
        .await
        .map_err(AppError::Domain)?;
    let repo = SqlxPostRepository::with_tx(state.pool.clone(), tx.clone());
    let uow = SqlxUnitOfWork::new(tx);
    Ok(make_post_handlers(repo, uow, user))
}

pub async fn health_live() -> Json<serde_json::Value> {
    Json(serde_json::json!({"status": "ok"}))
}

pub async fn health_ready() -> Json<serde_json::Value> {
    Json(serde_json::json!({"status": "ok"}))
}

pub async fn get_all(
    State(state): State<AppState>,
    AuthUser(user): AuthUser,
) -> Result<Json<GetAllPostsOut>, axum::response::Response> {
    let handlers = handlers_for(&state, Arc::new(user)).await.map_err(app_error_response)?;
    let result = handlers.get_all(GetAllPostsQuery).await.map_err(app_error_response)?;
    Ok(Json(GetAllPostsOut {
        posts: result.posts.iter().map(out).collect(),
    }))
}

pub async fn get_feed(
    State(state): State<AppState>,
    OptionalUser(user): OptionalUser,
) -> Result<Json<GetAllPostsOut>, axum::response::Response> {
    let handlers = handlers_for(&state, Arc::new(user)).await.map_err(app_error_response)?;
    let result = handlers.get_feed(GetFeedQuery).await.map_err(app_error_response)?;
    Ok(Json(GetAllPostsOut {
        posts: result.posts.iter().map(out).collect(),
    }))
}

pub async fn create_post(
    State(state): State<AppState>,
    AuthUser(user): AuthUser,
    Json(payload): Json<CreatePostRequest>,
) -> Result<Json<PostResponseOut>, axum::response::Response> {
    let handlers = handlers_for(&state, Arc::new(user)).await.map_err(app_error_response)?;
    let result = handlers
        .create(CreatePostCommand {
            title: payload.title,
            slug: payload.slug,
            summary: payload.summary,
            body: payload.body,
        })
        .await.map_err(app_error_response)?;
    Ok(Json(out(&result)))
}

pub async fn publish_post(
    State(state): State<AppState>,
    AuthUser(user): AuthUser,
    Path(id): Path<String>,
) -> Result<Json<PostResponseOut>, axum::response::Response> {
    let handlers = handlers_for(&state, Arc::new(user)).await.map_err(app_error_response)?;
    let result = handlers.publish(PublishPostCommand { id }).await.map_err(app_error_response)?;
    Ok(Json(out(&result)))
}

/// Registers post routes (SKILL.md §4.2): one router per aggregate, thin.
pub fn post_routes() -> Router<AppState> {
    Router::new()
        .route("/api/v1/posts", get(get_all).post(create_post))
        .route("/api/v1/posts/feed", get(get_feed))
        .route("/api/v1/posts/{id}/publish", post(publish_post))
}

/// Maps persistence begin failures to AppError (kept for route helpers).
pub fn domain_err(msg: String) -> AppError {
    AppError::Domain(DomainError::Validation(msg))
}
