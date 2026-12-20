// Package api is the inbound adapter + composition root (SKILL.md §4).
package api

import "os"

// Config holds env config (SKILL.md §4.2/§4.3). Secrets via env only (§13.5).
type Config struct {
	Addr        string
	JWTSecret   string
	JWTIssuer   string
	JWTAudience string
}

// LoadConfig reads settings from the environment.
func LoadConfig() Config {
	return Config{
		Addr:        envOr("ADDR", ":8080"),
		JWTSecret:   envOr("JWT_SECRET_KEY", envOr("ISSUER_SIGNING_KEY", "dev-only-change-me")),
		JWTIssuer:   os.Getenv("JWT_ISSUER"),
		JWTAudience: os.Getenv("JWT_AUDIENCE"),
	}
}

func envOr(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
