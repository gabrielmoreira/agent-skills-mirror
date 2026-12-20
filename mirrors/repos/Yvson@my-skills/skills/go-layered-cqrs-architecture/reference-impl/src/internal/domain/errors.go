// Package domain is the core (SKILL.md §3.1): ZERO net/http/sqlc dependencies.
package domain

import "errors"

// ErrDomain marks invariant violations (mapped to 400 by error middleware, §7).
var ErrDomain = errors.New("domain error")
