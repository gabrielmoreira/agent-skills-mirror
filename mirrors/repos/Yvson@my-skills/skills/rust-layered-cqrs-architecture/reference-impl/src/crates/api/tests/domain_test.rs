//! Aggregate/value-object tests need no mocks (SKILL.md §3.1).

use chrono::Utc;
use ref_domain::aggregate::post::Post;
use ref_domain::enums::PostStatus;
use ref_domain::event::post_events::DomainEvent;
use ref_domain::value_object::slug::Slug;

const AUTHOR: &str = "00000000-0000-0000-0000-000000000001";

#[test]
fn slug_normalizes_and_validates() {
    let slug = Slug::of("Hello World!").unwrap();
    assert_eq!(slug.value(), "hello-world");
    assert!(Slug::of("ab").is_err());
}

#[test]
fn create_raises_created_and_starts_draft() {
    let slug = Slug::of("valid-title").unwrap();
    let post = Post::create("Valid Title", slug, "Summary text", "Body content", AUTHOR).unwrap();
    assert_eq!(post.status(), PostStatus::Draft);
    assert!(post
        .base()
        .domain_events()
        .iter()
        .any(|e| matches!(e, DomainEvent::Created(_))));
}

#[test]
fn publish_enforces_invariants_and_raises_event() {
    let slug = Slug::of("valid-title").unwrap();
    let mut post =
        Post::create("Valid Title", slug, "Summary text", "Body content", AUTHOR).unwrap();
    post.base_mut().clear_domain_events();
    post.publish(Utc::now()).unwrap();
    assert_eq!(post.status(), PostStatus::Published);
    assert!(post
        .base()
        .domain_events()
        .iter()
        .any(|e| matches!(e, DomainEvent::Published(_))));
    assert!(post.publish(Utc::now()).is_err());
}

#[test]
fn create_rejects_short_title() {
    let slug = Slug::of("valid-title").unwrap();
    assert!(Post::create("ab", slug, "Summary text", "Body content", AUTHOR).is_err());
}
