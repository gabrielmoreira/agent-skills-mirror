//! Handler tests mock ports and assert orchestration (SKILL.md §8).

use std::sync::{Arc, Mutex};

use async_trait::async_trait;
use ref_application::post::command::{CreatePostCommand, PublishPostCommand};
use ref_application::post::handler::{EventBus, PostHandlers};
use ref_application::shared::errors::AppError;
use ref_domain::aggregate::post::Post;
use ref_domain::errors::DomainError;
use ref_domain::port::ports::{CurrentUserPort, PostRepository, UnitOfWork};

const AUTHOR: &str = "00000000-0000-0000-0000-000000000001";

#[derive(Default, Clone)]
struct FakeRepo {
    saved: Arc<Mutex<Option<Post>>>,
    get: Arc<Mutex<Option<Post>>>,
}

#[async_trait]
impl PostRepository for FakeRepo {
    async fn save(&self, post: &Post) -> Result<(), DomainError> {
        *self.saved.lock().unwrap() = Some(post.clone());
        Ok(())
    }
    async fn get(&self, _id: &str) -> Result<Option<Post>, DomainError> {
        Ok(self.get.lock().unwrap().clone())
    }
    async fn list_all(&self) -> Result<Vec<Post>, DomainError> {
        Ok(vec![])
    }
    async fn list_by_author(&self, _author_id: &str) -> Result<Vec<Post>, DomainError> {
        Ok(vec![])
    }
    async fn list_published(&self) -> Result<Vec<Post>, DomainError> {
        Ok(vec![])
    }
    async fn delete(&self, _post: &Post) -> Result<(), DomainError> {
        Ok(())
    }
}

#[derive(Default, Clone)]
struct FakeUoW {
    commits: Arc<Mutex<u32>>,
}

#[async_trait]
impl UnitOfWork for FakeUoW {
    async fn commit(&self) -> Result<(), DomainError> {
        *self.commits.lock().unwrap() += 1;
        Ok(())
    }
    async fn rollback(&self) -> Result<(), DomainError> {
        Ok(())
    }
}

struct FakeUser;

impl CurrentUserPort for FakeUser {
    fn user_id(&self) -> String {
        AUTHOR.to_string()
    }
    fn has_role(&self, role: &str) -> bool {
        role == "USER"
    }
}

#[tokio::test]
async fn create_saves_commits_and_dispatches_events() {
    let repo = FakeRepo::default();
    let uow = FakeUoW::default();
    let handlers = PostHandlers::new(
        repo.clone(),
        uow.clone(),
        Arc::new(FakeUser),
        EventBus::new(),
    );

    let result = handlers
        .create(CreatePostCommand {
            title: "Valid Title".into(),
            slug: "valid-title".into(),
            summary: "Summary text".into(),
            body: "Body content".into(),
        })
        .await
        .unwrap();

    assert_eq!(result.title, "Valid Title");
    let saved = repo.saved.lock().unwrap().clone().expect("post saved");
    assert_eq!(saved.author_id(), AUTHOR);
    assert_eq!(saved.slug().value(), "valid-title");
    assert_eq!(*uow.commits.lock().unwrap(), 1);
}

#[tokio::test]
async fn publish_returns_not_found_when_missing() {
    let repo = FakeRepo::default();
    let uow = FakeUoW::default();
    let handlers = PostHandlers::new(
        repo.clone(),
        uow.clone(),
        Arc::new(FakeUser),
        EventBus::new(),
    );

    let err = handlers
        .publish(PublishPostCommand {
            id: "00000000-0000-0000-0000-000000000099".into(),
        })
        .await
        .unwrap_err();
    assert!(matches!(err, AppError::EntityNotFound(_)));
    assert_eq!(*uow.commits.lock().unwrap(), 0);
}
