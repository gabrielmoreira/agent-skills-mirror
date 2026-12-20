//! AggregateRoot (SKILL.md §3.1/§10.1): identity, audit stamps, collected events.

use chrono::{DateTime, Utc};

use crate::event::post_events::DomainEvent;

/// Base for aggregate roots: collects domain events until dispatched.
#[derive(Debug, Clone)]
pub struct AggregateRoot {
    id: String,
    created_at: DateTime<Utc>,
    updated_at: Option<DateTime<Utc>>,
    deleted_at: Option<DateTime<Utc>>,
    domain_events: Vec<DomainEvent>,
}

impl AggregateRoot {
    /// Creates a root with the given id.
    pub fn new(id: String) -> Self {
        Self {
            id,
            created_at: Utc::now(),
            updated_at: None,
            deleted_at: None,
            domain_events: Vec::new(),
        }
    }

    /// Aggregate id.
    pub fn id(&self) -> &str {
        &self.id
    }

    /// Creation timestamp.
    pub fn created_at(&self) -> DateTime<Utc> {
        self.created_at
    }

    /// Last-update timestamp, if any.
    pub fn updated_at(&self) -> Option<DateTime<Utc>> {
        self.updated_at
    }

    /// Soft-delete timestamp, if any.
    pub fn deleted_at(&self) -> Option<DateTime<Utc>> {
        self.deleted_at
    }

    /// Collected events (not yet dispatched).
    pub fn domain_events(&self) -> &[DomainEvent] {
        &self.domain_events
    }

    /// Registers an event raised by a behavior method.
    pub fn register_event(&mut self, event: DomainEvent) {
        self.domain_events.push(event);
    }

    /// Drops collected events after dispatch.
    pub fn clear_domain_events(&mut self) {
        self.domain_events.clear();
    }

    /// Stamps creation time (factory use).
    pub fn stamp_created(&mut self) {
        self.created_at = Utc::now();
    }

    /// Stamps update time (behavior use).
    pub fn stamp_updated(&mut self) {
        self.updated_at = Some(Utc::now());
    }

    /// Overrides identity for Persistence rehydration only (SKILL.md §3.1).
    pub fn set_id_for_rehydration(&mut self, id: String) {
        self.id = id;
    }
}
