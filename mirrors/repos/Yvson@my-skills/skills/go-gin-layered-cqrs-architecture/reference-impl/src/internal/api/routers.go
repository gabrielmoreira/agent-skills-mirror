package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"ref/internal/application"
	"ref/internal/application/post"
	"ref/internal/domain/port"
	"ref/internal/persistence"
)

// Deps holds composition-root dependencies (SKILL.md §4.2).
type Deps struct {
	DB     *gorm.DB
	Config Config
}

func handlersFor(db *gorm.DB, user port.CurrentUserPort) *post.Handlers {
	repo := persistence.NewPostRepository(db)
	uow := persistence.NewUnitOfWork(db)
	return application.MakePostHandlers(repo, uow, user)
}

type createPostRequest struct {
	Title   string `json:"title" binding:"required,min=3,max=255"`
	Slug    string `json:"slug" binding:"required,min=3,max=255"`
	Summary string `json:"summary" binding:"required,min=3"`
	Body    string `json:"body" binding:"required,min=3"`
}

// NewRouter registers middleware + route groups (SKILL.md §4.2): one per aggregate, thin.
func NewRouter(deps Deps) *gin.Engine {
	gin.SetMode(gin.ReleaseMode)
	r := gin.New()
	r.Use(gin.Recovery())

	r.GET("/health/live", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})
	r.GET("/health/ready", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	posts := r.Group("/api/v1/posts")
	posts.Use(RequireAuth(deps.Config.JWTSecret))
	posts.GET("", func(c *gin.Context) {
		result, err := handlersFor(deps.DB, UserFromContext(c)).GetAll(c.Request.Context(), post.GetAllPostsQuery{})
		if err != nil {
			writeError(c, err)
			return
		}
		c.JSON(http.StatusOK, result)
	})
	posts.POST("", func(c *gin.Context) {
		var req createPostRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			writeProblem(c, http.StatusBadRequest, "Bad Request", err.Error())
			return
		}
		result, err := handlersFor(deps.DB, UserFromContext(c)).Create(c.Request.Context(), post.CreatePostCommand{
			Title: req.Title, Slug: req.Slug, Summary: req.Summary, Body: req.Body,
		})
		if err != nil {
			writeError(c, err)
			return
		}
		c.JSON(http.StatusOK, result)
	})
	posts.POST("/:id/publish", func(c *gin.Context) {
		result, err := handlersFor(deps.DB, UserFromContext(c)).Publish(c.Request.Context(), post.PublishPostCommand{ID: c.Param("id")})
		if err != nil {
			writeError(c, err)
			return
		}
		c.JSON(http.StatusOK, result)
	})

	feed := r.Group("/api/v1/posts")
	feed.Use(OptionalAuth(deps.Config.JWTSecret))
	feed.GET("/feed", func(c *gin.Context) {
		result, err := handlersFor(deps.DB, UserFromContext(c)).GetFeed(c.Request.Context(), post.GetFeedQuery{})
		if err != nil {
			writeError(c, err)
			return
		}
		c.JSON(http.StatusOK, result)
	})

	return r
}
