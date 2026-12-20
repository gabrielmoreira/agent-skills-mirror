---
name: env-example-writer
description: Generate a .env.example from code/config reads (variable names, required/optional, safe dummy values, grouping comments) without leaking real secrets. Use when the user asks for ".env.example", "document env vars", "example env file", or a repo needs onboarding config docs.
metadata:
  namespace: config
  topic: env-example-writer
---

# Env Example Writer

Every variable the app reads, documented with a safe placeholder. Derive names from code/config — never invent them. Output **only** the `.env.example` content (plus a 2–3 line note).

## Format

```bash
# <App> — copy to .env and fill in real values. Never commit .env.

# --- Required ---
DATABASE_URL=postgres://user:password@localhost:5432/app_dev
JWT_SECRET=change-me-in-real-env

# --- Optional (defaults shown) ---
PORT=8080
LOG_LEVEL=info
```

## Rules

- **Read the code:** grep env access (`process.env`, `os.environ`, `Environment.GetEnvironmentVariable`, config classes) and list every variable found. Missing variables are bugs to flag, not invent.
- **Dummy values only:** obviously-fake placeholders (`change-me`, `localhost`, `example.com`). Never copy real secrets, tokens, or production URLs from any `.env` — if found, flag for rotation.
- **Required vs optional separated**, with defaults where the code has them. Group by concern (database, auth, external services) with comment headers.
- **Format hints:** URLs, ports, booleans, enums get realistic-shaped dummies so parsing succeeds locally.
- **`.env` must be gitignored** — remind + verify (`git check-ignore .env`); `.env.example` is the committed file.
- No invented variables, services, or endpoints — `<TODO>` placeholders.
