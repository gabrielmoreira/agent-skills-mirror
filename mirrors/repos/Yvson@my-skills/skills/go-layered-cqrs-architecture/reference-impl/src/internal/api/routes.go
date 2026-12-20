package api

import (
	"database/sql"
	"encoding/json"
	"net/http"

	"ref/internal/application"
	"ref/internal/application/post"
	"ref/internal/domain/port"
	"ref/internal/persistence"
)

// Deps holds composition-root dependencies (SKILL.md §4.2).
type Deps struct {
	DB     *sql.DB
	Config Config
}

// handlersFor builds Post handlers bound to a fresh transaction (SKILL.md §4.5).
// The transaction is committed by the handler; rollback on error paths is the
// caller's job via the returned tx — here we commit inside handlers and roll
// back on failure by deferring in each route.
func handlersFor(db *sql.DB, user port.CurrentUserPort) (*post.Handlers, *sql.Tx, error) {
	tx, err := db.Begin()
	if err != nil {
		return nil, nil, err
	}
	repo := persistence.NewPostRepository(db).WithTx(tx)
	uow := persistence.NewUnitOfWork(tx)
	return application.MakePostHandlers(repo, uow, user), tx, nil
}

type createPostRequest struct {
	Title   string `json:"title"`
	Slug    string `json:"slug"`
	Summary string `json:"summary"`
	Body    string `json:"body"`
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

// NewRouter registers middleware + routers (SKILL.md §4.2): one per aggregate, thin.
func NewRouter(deps Deps) http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /health/live", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	mux.HandleFunc("GET /health/ready", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})

	posts := http.NewServeMux()
	posts.HandleFunc("GET /api/v1/posts", func(w http.ResponseWriter, r *http.Request) {
		h, tx, err := handlersFor(deps.DB, UserFromContext(r.Context()))
		if err != nil {
			writeError(w, err)
			return
		}
		defer tx.Rollback() // read-only: never commits writes (SKILL.md §1.5)
		result, err := h.GetAll(r.Context(), post.GetAllPostsQuery{})
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, result)
	})
	posts.HandleFunc("GET /api/v1/posts/feed", func(w http.ResponseWriter, r *http.Request) {
		user := UserFromContext(r.Context())
		if user == nil {
			user = &CurrentUser{}
		}
		h, tx, err := handlersFor(deps.DB, user)
		if err != nil {
			writeError(w, err)
			return
		}
		defer tx.Rollback()
		result, err := h.GetFeed(r.Context(), post.GetFeedQuery{})
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, result)
	})
	posts.HandleFunc("POST /api/v1/posts", func(w http.ResponseWriter, r *http.Request) {
		var req createPostRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeProblem(w, http.StatusBadRequest, "Bad Request", err.Error())
			return
		}
		h, tx, err := handlersFor(deps.DB, UserFromContext(r.Context()))
		if err != nil {
			writeError(w, err)
			return
		}
		defer tx.Rollback() // no-op after Commit
		result, err := h.Create(r.Context(), post.CreatePostCommand{
			Title: req.Title, Slug: req.Slug, Summary: req.Summary, Body: req.Body,
		})
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, result)
	})
	posts.HandleFunc("POST /api/v1/posts/{id}/publish", func(w http.ResponseWriter, r *http.Request) {
		h, tx, err := handlersFor(deps.DB, UserFromContext(r.Context()))
		if err != nil {
			writeError(w, err)
			return
		}
		defer tx.Rollback()
		result, err := h.Publish(r.Context(), post.PublishPostCommand{ID: r.PathValue("id")})
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, result)
	})

	// Auth: feed is optional-auth; everything else under /api/v1/posts requires auth.
	authed := RequireAuth(deps.Config.JWTSecret, posts)
	mux.Handle("/api/v1/posts/feed", OptionalAuth(deps.Config.JWTSecret, posts))
	mux.Handle("/api/v1/posts", authed)
	mux.Handle("/api/v1/posts/", authed)
	return mux
}
