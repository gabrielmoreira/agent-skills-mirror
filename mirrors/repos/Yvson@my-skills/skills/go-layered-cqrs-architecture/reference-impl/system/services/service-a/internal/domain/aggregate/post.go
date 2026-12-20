package aggregate

import (
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"

	"ref/internal/domain"
	"ref/internal/domain/event"
	"ref/internal/domain/valueobject"
)

// Post is a rich aggregate (SKILL.md §3.1 sketch): factory, guarded behavior, events.
type Post struct {
	AggregateRoot
	title    string
	slug     *valueobject.Slug
	summary  string
	body     string
	status   domain.PostStatus
	authorID string
}

// NewPost is the factory (SKILL.md §3.1): invariants enforced, PostCreated raised.
func NewPost(title string, slug valueobject.Slug, summary, body, authorID string) (*Post, error) {
	if err := guardTitle(title); err != nil {
		return nil, err
	}
	if strings.TrimSpace(summary) == "" {
		return nil, fmt.Errorf("%w: summary is required", domain.ErrDomain)
	}
	if strings.TrimSpace(body) == "" {
		return nil, fmt.Errorf("%w: body is required", domain.ErrDomain)
	}
	if authorID == "" || authorID == "00000000-0000-0000-0000-000000000000" {
		return nil, fmt.Errorf("%w: authorId is required", domain.ErrDomain)
	}
	p := &Post{
		title: title, slug: &slug, summary: summary, body: body,
		authorID: authorID, status: domain.PostStatusDraft,
	}
	p.id = uuid.NewString()
	p.stampCreated()
	p.registerEvent(event.NewPostCreated(p.ID(), authorID))
	return p, nil
}

// Publish enforces invariants and raises PostPublished (SKILL.md §3.1).
func (p *Post) Publish(when time.Time) error {
	if p.status == domain.PostStatusPublished {
		return fmt.Errorf("%w: post is already published", domain.ErrDomain)
	}
	if strings.TrimSpace(p.body) == "" {
		return fmt.Errorf("%w: cannot publish a post without a body", domain.ErrDomain)
	}
	p.status = domain.PostStatusPublished
	p.stampUpdated()
	p.registerEvent(event.NewPostPublished(p.ID(), p.authorID, when))
	return nil
}

// Rename guards the title invariant, then mutates.
func (p *Post) Rename(title string) error {
	if err := guardTitle(title); err != nil {
		return err
	}
	p.title = title
	p.stampUpdated()
	return nil
}

func guardTitle(title string) error {
	if len(title) < 3 || len(title) > 255 || strings.TrimSpace(title) == "" {
		return fmt.Errorf("%w: title must be 3-255 characters", domain.ErrDomain)
	}
	return nil
}

func (p *Post) Title() string                    { return p.title }
func (p *Post) Slug() valueobject.Slug           { return *p.slug }
func (p *Post) Summary() string                  { return p.summary }
func (p *Post) Body() string                     { return p.body }
func (p *Post) Status() domain.PostStatus        { return p.status }
func (p *Post) AuthorID() string                 { return p.authorID }
