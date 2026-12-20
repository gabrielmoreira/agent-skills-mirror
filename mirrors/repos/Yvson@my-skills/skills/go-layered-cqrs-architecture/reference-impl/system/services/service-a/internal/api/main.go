// Package api bootstrap (SKILL.md §4.1): process bootstrap ONLY.
// main() lives here so tests can build many servers without side effects.
package api

import (
	"log"
	"net/http"

	"ref/internal/persistence"
)

// Run builds config, wires deps, and starts the HTTP server (SKILL.md §4.1).
func Run() error {
	cfg := LoadConfig()
	db, err := persistence.OpenDB(persistence.DatabaseURL())
	if err != nil {
		return err
	}
	defer db.Close()
	log.Printf("listening on %s", cfg.Addr)
	return http.ListenAndServe(cfg.Addr, NewRouter(Deps{DB: db, Config: cfg}))
}
