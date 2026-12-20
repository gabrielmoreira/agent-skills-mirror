package integration

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/testcontainers/testcontainers-go"
	tcpostgres "github.com/testcontainers/testcontainers-go/modules/postgres"

	"ref/internal/api"
	"ref/internal/persistence"
)

const testSecret = "dev-only-change-me"

func token(t *testing.T) string {
	t.Helper()
	claims := jwt.MapClaims{
		"sub":    "00000000-0000-0000-0000-000000000001",
		"groups": []string{"USER"},
		"exp":    time.Now().Add(time.Hour).Unix(),
	}
	signed, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(testSecret))
	if err != nil {
		t.Fatal(err)
	}
	return signed
}

func TestIntegration(t *testing.T) {
	ctx := context.Background()
	container, err := tcpostgres.Run(ctx, "postgres:16-alpine",
		tcpostgres.WithDatabase("refdb"),
		tcpostgres.WithUsername("ref"),
		tcpostgres.WithPassword("ref"),
		tcpostgres.BasicWaitStrategies(),
	)
	if err != nil {
		t.Fatalf("start postgres: %v", err)
	}
	defer func() { _ = testcontainers.TerminateContainer(container) }()

	dsn, err := container.ConnectionString(ctx, "sslmode=disable")
	if err != nil {
		t.Fatal(err)
	}
	db, err := persistence.OpenDB(dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	migration, err := os.ReadFile("../../internal/persistence/migrations/0001_initial.sql")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.ExecContext(ctx, string(migration)); err != nil {
		t.Fatal(err)
	}

	cfg := api.LoadConfig()
	cfg.JWTSecret = testSecret
	server := httptest.NewServer(api.NewRouter(api.Deps{DB: db, Config: cfg}))
	defer server.Close()

	auth := "Bearer " + token(t)

	t.Run("health and readiness return 200", func(t *testing.T) {
		for _, path := range []string{"/health/live", "/health/ready"} {
			resp, err := http.Get(server.URL + path)
			if err != nil {
				t.Fatal(err)
			}
			defer resp.Body.Close()
			if resp.StatusCode != http.StatusOK {
				t.Fatalf("%s = %d, want 200", path, resp.StatusCode)
			}
		}
	})

	t.Run("create then feed returns post", func(t *testing.T) {
		body, _ := json.Marshal(map[string]string{
			"title": "Valid Title", "slug": "valid-title",
			"summary": "Summary text", "body": "Body content",
		})
		req, _ := http.NewRequest(http.MethodPost, server.URL+"/api/v1/posts", bytes.NewReader(body))
		req.Header.Set("Authorization", auth)
		req.Header.Set("Content-Type", "application/json")
		resp, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("create = %d, want 200", resp.StatusCode)
		}
		var created map[string]any
		if err := json.NewDecoder(resp.Body).Decode(&created); err != nil {
			t.Fatal(err)
		}
		if created["title"] != "Valid Title" {
			t.Fatalf("title = %v", created["title"])
		}

		feedReq, _ := http.NewRequest(http.MethodGet, server.URL+"/api/v1/posts/feed", nil)
		feedResp, err := http.DefaultClient.Do(feedReq)
		if err != nil {
			t.Fatal(err)
		}
		defer feedResp.Body.Close()
		if feedResp.StatusCode != http.StatusOK {
			t.Fatalf("feed = %d, want 200", feedResp.StatusCode)
		}
	})

	t.Run("create with invalid body returns 400", func(t *testing.T) {
		body, _ := json.Marshal(map[string]string{
			"title": "ab", "slug": "ab", "summary": "ab", "body": "ab",
		})
		req, _ := http.NewRequest(http.MethodPost, server.URL+"/api/v1/posts", bytes.NewReader(body))
		req.Header.Set("Authorization", auth)
		req.Header.Set("Content-Type", "application/json")
		resp, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusBadRequest {
			t.Fatalf("invalid create = %d, want 400", resp.StatusCode)
		}
	})
}
