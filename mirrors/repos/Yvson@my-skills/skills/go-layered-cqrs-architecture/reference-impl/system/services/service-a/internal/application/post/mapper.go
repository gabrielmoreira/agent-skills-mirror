package post

import "ref/internal/domain/aggregate"

// ToResponse maps Aggregate→Response (SKILL.md §6).
// Aggregates are built via factories/behavior, never mapped into existence.
func ToResponse(p *aggregate.Post) PostResponse {
	return PostResponse{
		ID:     p.ID(),
		Title:  p.Title(),
		Slug:   p.Slug().Value(),
		Status: string(p.Status()),
	}
}
