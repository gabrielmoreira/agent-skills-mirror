// Package persistence holds GORM models owned by Persistence (SKILL.md §3.1).
// Domain aggregates stay annotation-free; this model adapts to/from the domain Post.
package persistence

import (
	"time"

	"ref/internal/domain"
	"ref/internal/domain/aggregate"
	"ref/internal/domain/valueobject"
)

// PostModel is the Persistence-owned GORM model for the posts table.
type PostModel struct {
	ID        string     `gorm:"primaryKey;type:uuid"`
	Title     string     `gorm:"type:varchar(255);not null"`
	Slug      string     `gorm:"type:varchar(255);not null"`
	Summary   string     `gorm:"type:text;not null"`
	Body      string     `gorm:"type:text;not null"`
	Status    string     `gorm:"type:varchar(32);not null"`
	AuthorID  string     `gorm:"type:uuid;not null"`
	CreatedAt time.Time  `gorm:"not null"`
	UpdatedAt *time.Time `gorm:""`
	DeletedAt *time.Time `gorm:""`
}

// TableName pins the table name.
func (PostModel) TableName() string { return "posts" }

// FromDomain maps a domain Post to a model.
func FromDomain(p *aggregate.Post) PostModel {
	return PostModel{
		ID: p.ID(), Title: p.Title(), Slug: p.Slug().Value(),
		Summary: p.Summary(), Body: p.Body(), Status: string(p.Status()),
		AuthorID: p.AuthorID(), CreatedAt: p.CreatedAt(),
		UpdatedAt: p.UpdatedAt(), DeletedAt: p.DeletedAt(),
	}
}

// ToDomain rehydrates a domain Post from a model (factory + behavior, SKILL.md §3.1).
func (m PostModel) ToDomain() (*aggregate.Post, error) {
	slug, err := valueobject.FromExisting(m.Slug)
	if err != nil {
		return nil, err
	}
	post, err := aggregate.NewPost(m.Title, slug, m.Summary, m.Body, m.AuthorID)
	if err != nil {
		return nil, err
	}
	post.SetIDForRehydration(m.ID)
	if m.Status == string(domain.PostStatusPublished) {
		post.ClearDomainEvents()
		if err := post.Publish(m.CreatedAt); err != nil {
			return nil, err
		}
		post.ClearDomainEvents()
	} else {
		post.ClearDomainEvents()
	}
	return post, nil
}
