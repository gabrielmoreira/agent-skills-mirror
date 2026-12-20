package post

import (
	"fmt"

	"ref/internal/domain"
)

// ValidateCreate mirrors aggregate invariants for early errors (SKILL.md §6).
func ValidateCreate(cmd CreatePostCommand) error {
	if len(cmd.Title) < 3 || len(cmd.Title) > 255 {
		return fmt.Errorf("%w: title must be 3-255 characters", domain.ErrDomain)
	}
	if len(cmd.Slug) < 3 || len(cmd.Slug) > 255 {
		return fmt.Errorf("%w: slug must be 3-255 characters", domain.ErrDomain)
	}
	if len(cmd.Summary) < 3 {
		return fmt.Errorf("%w: summary must be at least 3 characters", domain.ErrDomain)
	}
	if len(cmd.Body) < 3 {
		return fmt.Errorf("%w: body must be at least 3 characters", domain.ErrDomain)
	}
	return nil
}
