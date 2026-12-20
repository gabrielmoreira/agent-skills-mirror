package persistence

import (
	"context"
	"errors"

	"gorm.io/gorm"

	"ref/internal/domain/aggregate"
)

// PostRepositoryAdapter implements domain port.PostRepository over GORM (SKILL.md §3).
type PostRepositoryAdapter struct {
	db *gorm.DB
}

// NewPostRepository creates an adapter over a GORM handle.
func NewPostRepository(db *gorm.DB) *PostRepositoryAdapter {
	return &PostRepositoryAdapter{db: db}
}

func (r *PostRepositoryAdapter) withCtx(ctx context.Context) *gorm.DB {
	return r.db.WithContext(ctx)
}

// Save inserts or updates the post row (upsert on primary key).
func (r *PostRepositoryAdapter) Save(ctx context.Context, post *aggregate.Post) error {
	model := FromDomain(post)
	return r.withCtx(ctx).Save(&model).Error
}

// Get loads one post by id; returns (nil, nil) when missing.
func (r *PostRepositoryAdapter) Get(ctx context.Context, id string) (*aggregate.Post, error) {
	var model PostModel
	err := r.withCtx(ctx).First(&model, "id = ?", id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return model.ToDomain()
}

func (r *PostRepositoryAdapter) list(ctx context.Context, query string, args ...any) ([]*aggregate.Post, error) {
	var models []PostModel
	q := r.withCtx(ctx).Order("created_at")
	if query != "" {
		q = q.Where(query, args...)
	}
	if err := q.Find(&models).Error; err != nil {
		return nil, err
	}
	out := make([]*aggregate.Post, 0, len(models))
	for _, m := range models {
		post, err := m.ToDomain()
		if err != nil {
			return nil, err
		}
		out = append(out, post)
	}
	return out, nil
}

// ListAll returns every post.
func (r *PostRepositoryAdapter) ListAll(ctx context.Context) ([]*aggregate.Post, error) {
	return r.list(ctx, "")
}

// ListByAuthor returns posts owned by an author.
func (r *PostRepositoryAdapter) ListByAuthor(ctx context.Context, authorID string) ([]*aggregate.Post, error) {
	return r.list(ctx, "author_id = ?", authorID)
}

// ListPublished returns published posts only.
func (r *PostRepositoryAdapter) ListPublished(ctx context.Context) ([]*aggregate.Post, error) {
	return r.list(ctx, "status = ?", "PUBLISHED")
}

// Delete removes the post row.
func (r *PostRepositoryAdapter) Delete(ctx context.Context, post *aggregate.Post) error {
	return r.withCtx(ctx).Delete(&PostModel{}, "id = ?", post.ID()).Error
}

// UnitOfWorkAdapter implements port.UnitOfWork over a GORM transaction (SKILL.md §3).
type UnitOfWorkAdapter struct {
	tx *gorm.DB
}

// NewUnitOfWork creates a UoW over a transaction.
func NewUnitOfWork(tx *gorm.DB) *UnitOfWorkAdapter { return &UnitOfWorkAdapter{tx: tx} }

// Commit commits the transaction.
func (u *UnitOfWorkAdapter) Commit(_ context.Context) error {
	if u.tx.Statement != nil && u.tx.Statement.ConnPool != nil {
		if committer, ok := u.tx.Statement.ConnPool.(interface{ Commit() error }); ok {
			return committer.Commit()
		}
	}
	return nil
}

// Rollback rolls back the transaction.
func (u *UnitOfWorkAdapter) Rollback(_ context.Context) error {
	if u.tx.Statement != nil && u.tx.Statement.ConnPool != nil {
		if rb, ok := u.tx.Statement.ConnPool.(interface{ Rollback() error }); ok {
			return rb.Rollback()
		}
	}
	return nil
}
