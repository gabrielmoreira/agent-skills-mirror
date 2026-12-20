package domain

// PostStatus is e.g. PostStatus { Draft, Published } (SKILL.md §2).
type PostStatus string

const (
	PostStatusDraft     PostStatus = "DRAFT"
	PostStatusPublished PostStatus = "PUBLISHED"
)
