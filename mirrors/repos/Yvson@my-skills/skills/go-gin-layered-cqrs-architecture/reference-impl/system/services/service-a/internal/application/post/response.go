package post

// PostResponse is a DTO (SKILL.md §6): never return aggregates.
type PostResponse struct {
	ID     string `json:"id"`
	Title  string `json:"title"`
	Slug   string `json:"slug"`
	Status string `json:"status"`
}

// GetAllPostsResponse wraps a list of PostResponse.
type GetAllPostsResponse struct {
	Posts []PostResponse `json:"posts"`
}
