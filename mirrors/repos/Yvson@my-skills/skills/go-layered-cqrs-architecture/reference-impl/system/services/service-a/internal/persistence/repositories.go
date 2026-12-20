package persistence

import (
	"context"
	"database/sql"
	"errors"

	"ref/internal/domain/aggregate"
)

// PostRepositoryAdapter implements domain port.PostRepository over database/sql (SKILL.md §3).
type PostRepositoryAdapter struct {
	db *sql.DB
	tx *sql.Tx // optional: when set, queries run inside the UoW transaction
}

// NewPostRepository creates an adapter over a DB handle.
func NewPostRepository(db *sql.DB) *PostRepositoryAdapter {
	return &PostRepositoryAdapter{db: db}
}

// WithTx returns an adapter bound to a transaction (UoW participation, SKILL.md §3).
func (r *PostRepositoryAdapter) WithTx(tx *sql.Tx) *PostRepositoryAdapter {
	return &PostRepositoryAdapter{db: r.db, tx: tx}
}

type querier interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

func (r *PostRepositoryAdapter) q() querier {
	if r.tx != nil {
		return r.tx
	}
	return r.db
}

const postCols = `id, title, slug, summary, body, status, author_id, created_at, updated_at, deleted_at`

func scanPost(row interface{ Scan(...any) error }) (PostRow, error) {
	var r PostRow
	err := row.Scan(&r.ID, &r.Title, &r.Slug, &r.Summary, &r.Body, &r.Status, &r.AuthorID, &r.CreatedAt, &r.UpdatedAt, &r.DeletedAt)
	return r, err
}

// Save inserts or updates the post row.
func (r *PostRepositoryAdapter) Save(ctx context.Context, post *aggregate.Post) error {
	row := FromDomain(post)
	_, err := r.q().ExecContext(ctx, `
		INSERT INTO posts (id, title, slug, summary, body, status, author_id, created_at, updated_at, deleted_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
		ON CONFLICT (id) DO UPDATE SET
			title=EXCLUDED.title, slug=EXCLUDED.slug, summary=EXCLUDED.summary,
			body=EXCLUDED.body, status=EXCLUDED.status, updated_at=EXCLUDED.updated_at`,
		row.ID, row.Title, row.Slug, row.Summary, row.Body, row.Status, row.AuthorID, row.CreatedAt, row.UpdatedAt, row.DeletedAt)
	return err
}

// Get loads one post by id; returns (nil, nil) when missing.
func (r *PostRepositoryAdapter) Get(ctx context.Context, id string) (*aggregate.Post, error) {
	row, err := scanPost(r.q().QueryRowContext(ctx, `SELECT `+postCols+` FROM posts WHERE id=$1`, id))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return row.ToDomain()
}

func (r *PostRepositoryAdapter) list(ctx context.Context, query string, args ...any) ([]*aggregate.Post, error) {
	rows, err := r.q().QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []*aggregate.Post
	for rows.Next() {
		row, err := scanPost(rows)
		if err != nil {
			return nil, err
		}
		post, err := row.ToDomain()
		if err != nil {
			return nil, err
		}
		out = append(out, post)
	}
	return out, rows.Err()
}

// ListAll returns every post.
func (r *PostRepositoryAdapter) ListAll(ctx context.Context) ([]*aggregate.Post, error) {
	return r.list(ctx, `SELECT `+postCols+` FROM posts ORDER BY created_at`)
}

// ListByAuthor returns posts owned by an author.
func (r *PostRepositoryAdapter) ListByAuthor(ctx context.Context, authorID string) ([]*aggregate.Post, error) {
	return r.list(ctx, `SELECT `+postCols+` FROM posts WHERE author_id=$1 ORDER BY created_at`, authorID)
}

// ListPublished returns published posts only.
func (r *PostRepositoryAdapter) ListPublished(ctx context.Context) ([]*aggregate.Post, error) {
	return r.list(ctx, `SELECT `+postCols+` FROM posts WHERE status='PUBLISHED' ORDER BY created_at`)
}

// Delete removes the post row.
func (r *PostRepositoryAdapter) Delete(ctx context.Context, post *aggregate.Post) error {
	_, err := r.q().ExecContext(ctx, `DELETE FROM posts WHERE id=$1`, post.ID())
	return err
}

// UnitOfWorkAdapter implements port.UnitOfWork over a sql.Tx (SKILL.md §3).
type UnitOfWorkAdapter struct {
	tx *sql.Tx
}

// NewUnitOfWork creates a UoW over a transaction.
func NewUnitOfWork(tx *sql.Tx) *UnitOfWorkAdapter { return &UnitOfWorkAdapter{tx: tx} }

// Commit commits the transaction.
func (u *UnitOfWorkAdapter) Commit(_ context.Context) error { return u.tx.Commit() }

// Rollback rolls back the transaction.
func (u *UnitOfWorkAdapter) Rollback(_ context.Context) error { return u.tx.Rollback() }
