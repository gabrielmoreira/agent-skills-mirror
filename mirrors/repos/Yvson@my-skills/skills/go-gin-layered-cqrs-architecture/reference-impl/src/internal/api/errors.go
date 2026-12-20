package api

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"ref/internal/application/shared"
	"ref/internal/domain"
)

// Problem is an RFC 7807 Problem JSON body (SKILL.md §7).
type Problem struct {
	Title  string `json:"title"`
	Status int    `json:"status"`
	Detail string `json:"detail,omitempty"`
}

func writeProblem(c *gin.Context, status int, title, detail string) {
	c.JSON(status, Problem{Title: title, Status: status, Detail: detail})
}

// writeError translates typed errors once (SKILL.md §7).
func writeError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, shared.ErrEntityNotFound):
		writeProblem(c, http.StatusNotFound, "Not Found", err.Error())
	case errors.Is(err, domain.ErrDomain):
		writeProblem(c, http.StatusBadRequest, "Bad Request", err.Error())
	default:
		writeProblem(c, http.StatusInternalServerError, "Internal Server Error", err.Error())
	}
}
