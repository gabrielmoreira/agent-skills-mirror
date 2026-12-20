package persistence

import (
	"database/sql"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
)

// DatabaseURL builds the DSN from env (SKILL.md §4.3): DATABASE_URL wins,
// else PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD.
func DatabaseURL() string {
	if v := os.Getenv("DATABASE_URL"); v != "" {
		return v
	}
	host := envOr("PGHOST", "localhost")
	port := envOr("PGPORT", "5432")
	db := envOr("PGDATABASE", "refdb")
	user := envOr("PGUSER", "ref")
	pass := envOr("PGPASSWORD", "ref")
	return "postgres://" + user + ":" + pass + "@" + host + ":" + port + "/" + db + "?sslmode=disable"
}

func envOr(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

// OpenDB opens the PostgreSQL handle (SKILL.md §4.5 Persistence wiring).
func OpenDB(dsn string) (*sql.DB, error) {
	db, err := sql.Open("pgx", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(10)
	return db, db.Ping()
}
