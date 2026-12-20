// Package event holds domain events raised by aggregates (SKILL.md §10.1).
package event

import (
	"time"

	"github.com/google/uuid"
)

// PostCreated is a past-tense fact raised by Post.create.
type PostCreated struct {
	PostID        string
	AuthorID      string
	EventID       string
	OccurredAt    time.Time
	CorrelationID string
}

// PostPublished is a past-tense fact raised by Post.Publish.
type PostPublished struct {
	PostID        string
	AuthorID      string
	DatePublish   time.Time
	EventID       string
	OccurredAt    time.Time
	CorrelationID string
}

func NewPostCreated(postID, authorID string) PostCreated {
	return PostCreated{
		PostID: postID, AuthorID: authorID,
		EventID: uuid.NewString(), OccurredAt: time.Now().UTC(), CorrelationID: uuid.NewString(),
	}
}

func NewPostPublished(postID, authorID string, when time.Time) PostPublished {
	return PostPublished{
		PostID: postID, AuthorID: authorID, DatePublish: when,
		EventID: uuid.NewString(), OccurredAt: time.Now().UTC(), CorrelationID: uuid.NewString(),
	}
}
