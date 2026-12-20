// Package port holds domain ports (SKILL.md §3): interfaces implemented by adapters.
package port

import (
	"context"

	"ref/internal/domain/aggregate"
)

// PostRepository is the outbound port per aggregate root (SKILL.md §3).
type PostRepository interface {
	Save(ctx context.Context, post *aggregate.Post) error
	Get(ctx context.Context, id string) (*aggregate.Post, error)
	ListAll(ctx context.Context) ([]*aggregate.Post, error)
	ListByAuthor(ctx context.Context, authorID string) ([]*aggregate.Post, error)
	ListPublished(ctx context.Context) ([]*aggregate.Post, error)
	Delete(ctx context.Context, post *aggregate.Post) error
}

// CurrentUserPort exposes user id + roles only (SKILL.md §9 leak note).
type CurrentUserPort interface {
	UserID() string
	HasRole(role string) bool
}

// UnitOfWork is the transaction boundary (SKILL.md §3): one per use case.
type UnitOfWork interface {
	Commit(ctx context.Context) error
	Rollback(ctx context.Context) error
}
