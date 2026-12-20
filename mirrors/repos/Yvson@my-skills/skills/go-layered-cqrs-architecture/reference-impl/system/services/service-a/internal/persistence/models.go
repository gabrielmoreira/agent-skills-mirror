// Package persistence holds DB row types owned by Persistence (SKILL.md §3.1).
// Domain aggregates stay annotation-free; this row adapts to/from the domain Post.
package persistence

import (
	"time"

	"ref/internal/domain"
	"ref/internal/domain/aggregate"
	"ref/internal/domain/valueobject"
)

// PostRow is the Persistence-owned row for the posts table.
type PostRow struct {
	ID        string
	Title     string
	Slug      string
	Summary   string
	Body      string
	Status    string
	AuthorID  string
	CreatedAt time.Time
	UpdatedAt *time.Time
	DeletedAt *time.Time
}

// FromDomain maps a domain Post to a row.
func FromDomain(p *aggregate.Post) PostRow {
	return PostRow{
		ID: p.ID(), Title: p.Title(), Slug: p.Slug().Value(),
		Summary: p.Summary(), Body: p.Body(), Status: string(p.Status()),
		AuthorID: p.AuthorID(), CreatedAt: p.CreatedAt(),
		UpdatedAt: p.UpdatedAt(), DeletedAt: p.DeletedAt(),
	}
}

// ToDomain rehydrates a domain Post from a row (factory + behavior, SKILL.md §3.1).
func (r PostRow) ToDomain() (*aggregate.Post, error) {
	slug, err := valueobject.FromExisting(r.Slug)
	if err != nil {
		return nil, err
	}
	post, err := aggregate.NewPost(r.Title, slug, r.Summary, r.Body, r.AuthorID)
	if err != nil {
		return nil, err
	}
	post.SetIDForRehydration(r.ID)
	if r.Status == string(domain.PostStatusPublished) {
		post.ClearDomainEvents()
		if err := post.Publish(r.CreatedAt); err != nil {
			return nil, err
		}
		post.ClearDomainEvents()
	} else {
		post.ClearDomainEvents()
	}
	return post, nil
}
