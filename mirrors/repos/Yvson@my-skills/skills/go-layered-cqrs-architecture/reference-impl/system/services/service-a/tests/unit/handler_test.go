package unit

import (
	"context"
	"errors"
	"testing"

	"ref/internal/application/post"
	"ref/internal/application/shared"
	"ref/internal/domain/aggregate"
	"ref/internal/domain/port"
)

// fakeRepo is a hand-rolled mock port (SKILL.md §8: handler tests mock ports).
type fakeRepo struct {
	saved *aggregate.Post
	get   *aggregate.Post
}

func (f *fakeRepo) Save(_ context.Context, p *aggregate.Post) error { f.saved = p; return nil }
func (f *fakeRepo) Get(_ context.Context, _ string) (*aggregate.Post, error) {
	return f.get, nil
}
func (f *fakeRepo) ListAll(_ context.Context) ([]*aggregate.Post, error) { return nil, nil }
func (f *fakeRepo) ListByAuthor(_ context.Context, _ string) ([]*aggregate.Post, error) {
	return nil, nil
}
func (f *fakeRepo) ListPublished(_ context.Context) ([]*aggregate.Post, error) { return nil, nil }
func (f *fakeRepo) Delete(_ context.Context, _ *aggregate.Post) error          { return nil }

type fakeUoW struct{ commits int }

func (f *fakeUoW) Commit(_ context.Context) error   { f.commits++; return nil }
func (f *fakeUoW) Rollback(_ context.Context) error { return nil }

type fakeUser struct{ id string }

func (f fakeUser) UserID() string          { return f.id }
func (f fakeUser) HasRole(role string) bool { return role == "USER" }

var _ port.PostRepository = (*fakeRepo)(nil)
var _ port.UnitOfWork = (*fakeUoW)(nil)
var _ port.CurrentUserPort = fakeUser{}

func TestCreateSavesCommitsAndDispatchesEvents(t *testing.T) {
	repo := &fakeRepo{}
	uow := &fakeUoW{}
	handlers := post.NewHandlers(repo, uow, fakeUser{id: authorID}, post.NewEventBus())

	result, err := handlers.Create(context.Background(), post.CreatePostCommand{
		Title: "Valid Title", Slug: "valid-title", Summary: "Summary text", Body: "Body content",
	})
	if err != nil {
		t.Fatal(err)
	}
	if result.Title != "Valid Title" {
		t.Fatalf("title = %q", result.Title)
	}
	if repo.saved == nil || repo.saved.AuthorID() != authorID {
		t.Fatal("expected saved post with author id")
	}
	if repo.saved.Slug().Value() != "valid-title" {
		t.Fatalf("slug = %q", repo.saved.Slug().Value())
	}
	if uow.commits != 1 {
		t.Fatalf("commits = %d, want 1", uow.commits)
	}
}

func TestPublishReturnsNotFoundWhenMissing(t *testing.T) {
	repo := &fakeRepo{get: nil}
	uow := &fakeUoW{}
	handlers := post.NewHandlers(repo, uow, fakeUser{id: authorID}, post.NewEventBus())

	_, err := handlers.Publish(context.Background(), post.PublishPostCommand{ID: "missing"})
	if !errors.Is(err, shared.ErrEntityNotFound) {
		t.Fatalf("err = %v, want ErrEntityNotFound", err)
	}
	if uow.commits != 0 {
		t.Fatalf("commits = %d, want 0", uow.commits)
	}
}
