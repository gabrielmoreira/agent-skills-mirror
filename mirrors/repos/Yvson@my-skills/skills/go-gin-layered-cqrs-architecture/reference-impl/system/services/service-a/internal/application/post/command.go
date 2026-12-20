// Package post holds the Post vertical slice (SKILL.md §6).
package post

// CreatePostCommand is an immutable command struct.
type CreatePostCommand struct {
	Title   string
	Slug    string
	Summary string
	Body    string
}

// PublishPostCommand is an immutable command struct.
type PublishPostCommand struct {
	ID string
}
