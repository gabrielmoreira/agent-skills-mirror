// Package application holds wiring helpers (SKILL.md §4.5).
package application

import (
	"ref/internal/application/post"
	"ref/internal/domain/port"
)

// MakePostHandlers wires event bus + handlers (SKILL.md §4.5).
func MakePostHandlers(posts port.PostRepository, uow port.UnitOfWork, currentUser port.CurrentUserPort) *post.Handlers {
	return post.NewHandlers(posts, uow, currentUser, post.NewEventBus())
}
