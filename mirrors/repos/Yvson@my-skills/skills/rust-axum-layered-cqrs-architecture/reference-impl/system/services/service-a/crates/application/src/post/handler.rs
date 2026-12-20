//! Application services (SKILL.md §3/§6): orchestration only.
//! Load-or-create aggregate → invoke behavior → save → commit → publish events.

use std::collections::HashMap;
use std::sync::{Arc, Mutex};

use chrono::Utc;
use ref_domain::aggregate::post::Post;
use ref_domain::port::ports::{CurrentUserPort, PostRepository, UnitOfWork};
use ref_domain::value_object::slug::Slug;

use crate::post::command::{CreatePostCommand, PublishPostCommand};
use crate::post::mapper::to_response;
use crate::post::query::{GetAllPostsQuery, GetFeedQuery};
use crate::post::response::{GetAllPostsResponse, PostResponse};
use crate::post::validator::validate_create;
use crate::shared::errors::AppError;

/// Minimal in-process event bus (SKILL.md §10.1).
#[derive(Default)]
pub struct EventBus {
    handlers: Arc<Mutex<HashMap<String, Vec<Arc<dyn Fn(&ref_domain::event::post_events::DomainEvent) + Send + Sync>>>>>,
}

impl EventBus {
    /// Creates an empty bus.
    pub fn new() -> Self {
        Self::default()
    }

    /// Subscribes a handler for an event type name.
    pub fn subscribe<F>(&self, event_type: &str, handler: F)
    where
        F: Fn(&ref_domain::event::post_events::DomainEvent) + Send + Sync + 'static,
    {
        let mut map = self.handlers.lock().unwrap();
        map.entry(event_type.to_string())
            .or_default()
            .push(Arc::new(handler));
    }

    /// Dispatches an event to its handlers.
    pub fn publish(&self, event: &ref_domain::event::post_events::DomainEvent) {
        let type_name = match event {
            ref_domain::event::post_events::DomainEvent::Created(_) => "PostCreated",
            ref_domain::event::post_events::DomainEvent::Published(_) => "PostPublished",
        };
        let map = self.handlers.lock().unwrap();
        if let Some(handlers) = map.get(type_name) {
            for h in handlers {
                h(event);
            }
        }
    }
}

/// Post application services.
pub struct PostHandlers<R: PostRepository, U: UnitOfWork> {
    posts: R,
    uow: U,
    current_user: Arc<dyn CurrentUserPort>,
    bus: EventBus,
}

impl<R: PostRepository, U: UnitOfWork> PostHandlers<R, U> {
    /// Wires the handlers from ports only.
    pub fn new(
        posts: R,
        uow: U,
        current_user: Arc<dyn CurrentUserPort>,
        bus: EventBus,
    ) -> Self {
        Self {
            posts,
            uow,
            current_user,
            bus,
        }
    }

    /// Create: validate → factory-create → save → commit → publish events.
    pub async fn create(&self, cmd: CreatePostCommand) -> Result<PostResponse, AppError> {
        validate_create(&cmd)?;
        let slug = Slug::of(&cmd.slug)?;
        let post = Post::create(
            &cmd.title,
            slug,
            &cmd.summary,
            &cmd.body,
            &self.current_user.user_id(),
        )?;
        self.posts.save(&post).await?;
        self.uow.commit().await?;
        for event in post.base().domain_events() {
            self.bus.publish(event);
        }
        let mut post = post;
        post.base_mut().clear_domain_events();
        Ok(to_response(&post))
    }

    /// Publish: load → behavior → save → commit → publish events.
    pub async fn publish(&self, cmd: PublishPostCommand) -> Result<PostResponse, AppError> {
        let mut post = self
            .posts
            .get(&cmd.id)
            .await?
            .ok_or_else(|| AppError::EntityNotFound(format!("Post {} was not found.", cmd.id)))?;
        post.publish(Utc::now())?;
        self.posts.save(&post).await?;
        self.uow.commit().await?;
        for event in post.base().domain_events() {
            self.bus.publish(event);
        }
        post.base_mut().clear_domain_events();
        Ok(to_response(&post))
    }

    /// Visibility rules (SKILL.md §3): Admin=all, authenticated=own.
    pub async fn get_all(&self, _query: GetAllPostsQuery) -> Result<GetAllPostsResponse, AppError> {
        let posts = if self.current_user.has_role("ADMIN") {
            self.posts.list_all().await?
        } else {
            self.posts
                .list_by_author(&self.current_user.user_id())
                .await?
        };
        Ok(GetAllPostsResponse {
            posts: posts.iter().map(to_response).collect(),
        })
    }

    /// Public feed: published only.
    pub async fn get_feed(&self, _query: GetFeedQuery) -> Result<GetAllPostsResponse, AppError> {
        let posts = self.posts.list_published().await?;
        Ok(GetAllPostsResponse {
            posts: posts.iter().map(to_response).collect(),
        })
    }
}
