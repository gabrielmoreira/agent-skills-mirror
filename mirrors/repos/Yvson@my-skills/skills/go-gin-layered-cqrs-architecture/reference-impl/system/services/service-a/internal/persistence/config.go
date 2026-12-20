package persistence

import (
	"os"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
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
	return "host=" + host + " port=" + port + " dbname=" + db + " user=" + user + " password=" + pass + " sslmode=disable"
}

func envOr(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

// OpenDB opens the GORM handle (SKILL.md §4.5 Persistence wiring).
// Migrations are golang-migrate SQL files (migrations/), never AutoMigrate in prod.
func OpenDB(dsn string) (*gorm.DB, error) {
	return gorm.Open(postgres.Open(dsn), &gorm.Config{})
}
