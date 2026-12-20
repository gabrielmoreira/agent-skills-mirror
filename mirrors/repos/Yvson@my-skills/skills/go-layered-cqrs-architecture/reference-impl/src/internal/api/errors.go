package api

import (
	"encoding/json"
	"errors"
	"net/http"

	"ref/internal/application/shared"
	"ref/internal/domain"
)

// Problem is an RFC 7807 Problem JSON body (SKILL.md §7).
type Problem struct {
	Title  string `json:"title"`
	Status int    `json:"status"`
	Detail string `json:"detail,omitempty"`
}

func writeProblem(w http.ResponseWriter, status int, title, detail string) {
	w.Header().Set("Content-Type", "application/problem+json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(Problem{Title: title, Status: status, Detail: detail})
}

// writeError translates typed errors once (SKILL.md §7).
func writeError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, shared.ErrEntityNotFound):
		writeProblem(w, http.StatusNotFound, "Not Found", err.Error())
	case errors.Is(err, domain.ErrDomain):
		writeProblem(w, http.StatusBadRequest, "Bad Request", err.Error())
	default:
		writeProblem(w, http.StatusInternalServerError, "Internal Server Error", err.Error())
	}
}
