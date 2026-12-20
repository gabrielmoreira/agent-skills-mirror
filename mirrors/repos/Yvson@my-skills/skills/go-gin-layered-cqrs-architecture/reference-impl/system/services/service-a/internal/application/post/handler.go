package post

import (
	"context"
	"fmt"
	"time"

	"ref/internal/application/shared"
	"ref/internal/domain/aggregate"
	"ref/internal/domain/port"
	"ref/internal/domain/valueobject"
)

// EventBus is a minimal in-process bus (SKILL.md §10.1).
type EventBus struct {
	handlers map[string][]func(any)
}

// NewEventBus creates an empty bus.
func NewEventBus() *EventBus {
	return &EventBus{handlers: map[string][]func(any){}}
}

// Subscribe registers a handler for an event type name.
func (b *EventBus) Subscribe(eventType string, h func(any)) {
	b.handlers[eventType] = append(b.handlers[eventType], h)
}

// Publish dispatches an event to its handlers.
func (b *EventBus) Publish(e any) {
	for _, h := range b.handlers[fmt.Sprintf("%T", e)] {
		h(e)
	}
}

// Handlers are application services (SKILL.md §3/§6): orchestration only.
type Handlers struct {
	posts        port.PostRepository
	uow          port.UnitOfWork
	currentUser  port.CurrentUserPort
	bus          *EventBus
}

// NewHandlers wires the Post handlers.
func NewHandlers(posts port.PostRepository, uow port.UnitOfWork, currentUser port.CurrentUserPort, bus *EventBus) *Handlers {
	return &Handlers{posts: posts, uow: uow, currentUser: currentUser, bus: bus}
}

// Create: validate → factory-create → save → commit → publish events (SKILL.md §6).
func (h *Handlers) Create(ctx context.Context, cmd CreatePostCommand) (PostResponse, error) {
	if err := ValidateCreate(cmd); err != nil {
		return PostResponse{}, err
	}
	slug, err := valueobject.Of(cmd.Slug)
	if err != nil {
		return PostResponse{}, err
	}
	post, err := aggregate.NewPost(cmd.Title, slug, cmd.Summary, cmd.Body, h.currentUser.UserID())
	if err != nil {
		return PostResponse{}, err
	}
	if err := h.posts.Save(ctx, post); err != nil {
		return PostResponse{}, err
	}
	if err := h.uow.Commit(ctx); err != nil {
		return PostResponse{}, err
	}
	for _, e := range post.DomainEvents() {
		h.bus.Publish(e)
	}
	post.ClearDomainEvents()
	return ToResponse(post), nil
}

// Publish: load → behavior → save → commit → publish events.
func (h *Handlers) Publish(ctx context.Context, cmd PublishPostCommand) (PostResponse, error) {
	post, err := h.posts.Get(ctx, cmd.ID)
	if err != nil {
		return PostResponse{}, err
	}
	if post == nil {
		return PostResponse{}, fmt.Errorf("%w: post %s was not found", shared.ErrEntityNotFound, cmd.ID)
	}
	if err := post.Publish(time.Now().UTC()); err != nil {
		return PostResponse{}, err
	}
	if err := h.posts.Save(ctx, post); err != nil {
		return PostResponse{}, err
	}
	if err := h.uow.Commit(ctx); err != nil {
		return PostResponse{}, err
	}
	for _, e := range post.DomainEvents() {
		h.bus.Publish(e)
	}
	post.ClearDomainEvents()
	return ToResponse(post), nil
}

// GetAll applies visibility rules (SKILL.md §3): Admin=all, authenticated=own.
func (h *Handlers) GetAll(ctx context.Context, _ GetAllPostsQuery) (GetAllPostsResponse, error) {
	var posts []*aggregate.Post
	var err error
	if h.currentUser.HasRole("ADMIN") {
		posts, err = h.posts.ListAll(ctx)
	} else {
		posts, err = h.posts.ListByAuthor(ctx, h.currentUser.UserID())
	}
	if err != nil {
		return GetAllPostsResponse{}, err
	}
	out := make([]PostResponse, 0, len(posts))
	for _, p := range posts {
		out = append(out, ToResponse(p))
	}
	return GetAllPostsResponse{Posts: out}, nil
}

// GetFeed returns published posts only.
func (h *Handlers) GetFeed(ctx context.Context, _ GetFeedQuery) (GetAllPostsResponse, error) {
	posts, err := h.posts.ListPublished(ctx)
	if err != nil {
		return GetAllPostsResponse{}, err
	}
	out := make([]PostResponse, 0, len(posts))
	for _, p := range posts {
		out = append(out, ToResponse(p))
	}
	return GetAllPostsResponse{Posts: out}, nil
}
