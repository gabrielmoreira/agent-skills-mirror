// Package shared holds typed application errors (SKILL.md §7).
package shared

import "errors"

// ErrEntityNotFound maps to 404 Problem JSON.
var ErrEntityNotFound = errors.New("entity not found")

// ErrEntityAlreadyExists maps to 409 Problem JSON.
var ErrEntityAlreadyExists = errors.New("entity already exists")
