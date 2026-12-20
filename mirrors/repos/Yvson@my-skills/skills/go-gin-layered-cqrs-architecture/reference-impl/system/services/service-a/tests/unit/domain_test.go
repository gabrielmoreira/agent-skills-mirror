package unit

import (
	"testing"
	"time"

	"ref/internal/domain/aggregate"
	"ref/internal/domain/event"
	"ref/internal/domain/valueobject"
)

const authorID = "00000000-0000-0000-0000-000000000001"

func TestSlugNormalizesAndValidates(t *testing.T) {
	s, err := valueobject.Of("Hello World!")
	if err != nil {
		t.Fatal(err)
	}
	if s.Value() != "hello-world" {
		t.Fatalf("slug = %q, want hello-world", s.Value())
	}
	if _, err := valueobject.Of("ab"); err == nil {
		t.Fatal("expected error for short slug")
	}
}

func TestCreateRaisesCreatedAndStartsDraft(t *testing.T) {
	slug, _ := valueobject.Of("valid-title")
	post, err := aggregate.NewPost("Valid Title", slug, "Summary text", "Body content", authorID)
	if err != nil {
		t.Fatal(err)
	}
	if post.Status() != "DRAFT" {
		t.Fatalf("status = %s, want DRAFT", post.Status())
	}
	found := false
	for _, e := range post.DomainEvents() {
		if _, ok := e.(event.PostCreated); ok {
			found = true
		}
	}
	if !found {
		t.Fatal("expected PostCreated event")
	}
}

func TestPublishEnforcesInvariantsAndRaisesEvent(t *testing.T) {
	slug, _ := valueobject.Of("valid-title")
	post, err := aggregate.NewPost("Valid Title", slug, "Summary text", "Body content", authorID)
	if err != nil {
		t.Fatal(err)
	}
	post.ClearDomainEvents()
	if err := post.Publish(time.Now().UTC()); err != nil {
		t.Fatal(err)
	}
	if post.Status() != "PUBLISHED" {
		t.Fatalf("status = %s, want PUBLISHED", post.Status())
	}
	found := false
	for _, e := range post.DomainEvents() {
		if _, ok := e.(event.PostPublished); ok {
			found = true
		}
	}
	if !found {
		t.Fatal("expected PostPublished event")
	}
	if err := post.Publish(time.Now().UTC()); err == nil {
		t.Fatal("expected error publishing twice")
	}
}

func TestCreateRejectsShortTitle(t *testing.T) {
	slug, _ := valueobject.Of("valid-title")
	if _, err := aggregate.NewPost("ab", slug, "Summary text", "Body content", authorID); err == nil {
		t.Fatal("expected error for short title")
	}
}
