// Package aggregate holds aggregate roots (SKILL.md §3.1).
package aggregate

import "time"

// AggregateRoot collects domain events until dispatched (SKILL.md §10.1).
type AggregateRoot struct {
	id          string
	createdAt   time.Time
	updatedAt   *time.Time
	deletedAt   *time.Time
	domainEvents []any
}

func (a *AggregateRoot) ID() string            { return a.id }
func (a *AggregateRoot) CreatedAt() time.Time  { return a.createdAt }
func (a *AggregateRoot) UpdatedAt() *time.Time { return a.updatedAt }
func (a *AggregateRoot) DeletedAt() *time.Time { return a.deletedAt }

// DomainEvents returns a copy of the collected events.
func (a *AggregateRoot) DomainEvents() []any {
	out := make([]any, len(a.domainEvents))
	copy(out, a.domainEvents)
	return out
}

func (a *AggregateRoot) registerEvent(e any) { a.domainEvents = append(a.domainEvents, e) }

// ClearDomainEvents drops collected events after dispatch.
func (a *AggregateRoot) ClearDomainEvents() { a.domainEvents = nil }

func (a *AggregateRoot) stampCreated() { a.createdAt = time.Now().UTC() }

func (a *AggregateRoot) stampUpdated() {
	now := time.Now().UTC()
	a.updatedAt = &now
}

// SetIDForRehydration is for Persistence adapters only (SKILL.md §3.1).
func (a *AggregateRoot) SetIDForRehydration(id string) { a.id = id }
