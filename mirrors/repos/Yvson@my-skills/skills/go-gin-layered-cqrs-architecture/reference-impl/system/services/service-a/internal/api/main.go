// Package api bootstrap (SKILL.md §4.1): process bootstrap ONLY.
package api

import (
	"log"

	"ref/internal/persistence"
)

// Run builds config, wires deps, and starts the Gin server (SKILL.md §4.1).
func Run() error {
	cfg := LoadConfig()
	db, err := persistence.OpenDB(persistence.DatabaseURL())
	if err != nil {
		return err
	}
	log.Printf("listening on %s", cfg.Addr)
	return NewRouter(Deps{DB: db, Config: cfg}).Run(cfg.Addr)
}
