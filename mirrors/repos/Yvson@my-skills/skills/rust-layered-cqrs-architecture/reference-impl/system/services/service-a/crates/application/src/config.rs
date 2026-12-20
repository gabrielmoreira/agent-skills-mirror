//! Application wiring helpers (SKILL.md §4.5): event bus + handler factory.

use std::sync::Arc;

use ref_domain::port::ports::{CurrentUserPort, PostRepository, UnitOfWork};

use crate::post::handler::{EventBus, PostHandlers};

/// Wires Post handlers from ports (SKILL.md §4.5).
pub fn make_post_handlers<R: PostRepository, U: UnitOfWork>(
    posts: R,
    uow: U,
    current_user: Arc<dyn CurrentUserPort>,
) -> PostHandlers<R, U> {
    PostHandlers::new(posts, uow, current_user, EventBus::new())
}
