package api

import (
	"context"
	"net/http"
	"strings"

	"github.com/golang-jwt/jwt/v5"
)

// CurrentUser is the CurrentUserPort adapter over JWT claims (SKILL.md §4.4).
// Prefer user id + roles only — exposing claims is a known leak (SKILL.md §9).
type CurrentUser struct {
	userID string
	roles  []string
}

// UserID returns the subject claim.
func (u *CurrentUser) UserID() string { return u.userID }

// HasRole reports whether the user has the role (groups/roles claims).
func (u *CurrentUser) HasRole(role string) bool {
	for _, r := range u.roles {
		if r == role {
			return true
		}
	}
	return false
}

type ctxKey struct{}

// UserFromContext extracts the CurrentUser stored by auth middleware.
func UserFromContext(ctx context.Context) *CurrentUser {
	u, _ := ctx.Value(ctxKey{}).(*CurrentUser)
	return u
}

func parseClaims(r *http.Request, secret string) (jwt.MapClaims, error) {
	header := r.Header.Get("Authorization")
	if !strings.HasPrefix(header, "Bearer ") {
		return nil, jwt.ErrInvalidKey
	}
	token, err := jwt.Parse(strings.TrimPrefix(header, "Bearer "), func(t *jwt.Token) (any, error) {
		return []byte(secret), nil
	})
	if err != nil {
		return nil, err
	}
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok || !token.Valid {
		return nil, jwt.ErrInvalidKey
	}
	return claims, nil
}

func userFromClaims(claims jwt.MapClaims) *CurrentUser {
	sub, _ := claims["sub"].(string)
	var roles []string
	for _, key := range []string{"groups", "roles"} {
		if raw, ok := claims[key].([]any); ok {
			for _, v := range raw {
				if s, ok := v.(string); ok {
					roles = append(roles, s)
				}
			}
			break
		}
	}
	return &CurrentUser{userID: sub, roles: roles}
}

// RequireAuth rejects requests without a valid bearer token (SKILL.md §7).
func RequireAuth(secret string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		claims, err := parseClaims(r, secret)
		if err != nil {
			writeProblem(w, http.StatusUnauthorized, "Unauthorized", "missing or invalid bearer token")
			return
		}
		ctx := context.WithValue(r.Context(), ctxKey{}, userFromClaims(claims))
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// OptionalAuth attaches a user when a valid token is present (feed endpoint).
func OptionalAuth(secret string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if claims, err := parseClaims(r, secret); err == nil {
			ctx := context.WithValue(r.Context(), ctxKey{}, userFromClaims(claims))
			r = r.WithContext(ctx)
		}
		next.ServeHTTP(w, r)
	})
}
