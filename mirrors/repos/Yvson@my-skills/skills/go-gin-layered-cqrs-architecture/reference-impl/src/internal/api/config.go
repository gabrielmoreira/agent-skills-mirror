// Package api is the Gin inbound adapter + composition root (SKILL.md §4).
package api

import "os"

// Config holds env settings (SKILL.md §4.2). Secrets via env only (§13.5).
type Config struct {
	Addr      string
	JWTSecret string
}

// LoadConfig reads settings from the environment.
func LoadConfig() Config {
	return Config{
		Addr:      envOr("ADDR", ":8080"),
		JWTSecret: envOr("JWT_SECRET_KEY", envOr("ISSUER_SIGNING_KEY", "dev-only-change-me")),
	}
}

func envOr(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
