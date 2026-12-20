// Package valueobject holds validated, immutable value objects (SKILL.md §3.1).
package valueobject

import (
	"fmt"
	"regexp"
	"strings"

	"ref/internal/domain"
)

var (
	nonSlug   = regexp.MustCompile(`[^a-z0-9\-]`)
	multiDash = regexp.MustCompile(`-{2,}`)
	spaces    = regexp.MustCompile(`\s+`)
)

// Slug is an immutable, validated value object (SKILL.md §3.1 sketch).
type Slug struct{ value string }

func slugify(raw string) string {
	s := strings.ToLower(strings.TrimSpace(raw))
	s = spaces.ReplaceAllString(s, "-")
	s = nonSlug.ReplaceAllString(s, "")
	s = multiDash.ReplaceAllString(s, "-")
	return strings.Trim(s, "-")
}

func validate(v string) error {
	if len(v) < 3 || len(v) > 255 || v != slugify(v) {
		return fmt.Errorf("%w: invalid slug: %s", domain.ErrDomain, v)
	}
	return nil
}

// Of slugifies then validates.
func Of(raw string) (Slug, error) {
	v := slugify(raw)
	if err := validate(v); err != nil {
		return Slug{}, err
	}
	return Slug{value: v}, nil
}

// FromExisting validates without slugifying.
func FromExisting(value string) (Slug, error) {
	if err := validate(value); err != nil {
		return Slug{}, err
	}
	return Slug{value: value}, nil
}

func (s Slug) Value() string       { return s.value }
func (s Slug) Equals(o Slug) bool  { return s.value == o.value }
func (s Slug) String() string      { return s.value }
