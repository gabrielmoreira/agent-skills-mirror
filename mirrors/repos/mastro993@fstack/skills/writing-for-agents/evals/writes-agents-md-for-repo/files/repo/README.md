# Harborline

Berth booking for small ports. An Express API over Postgres.

## Getting started

```sh
pnpm install
pnpm db:up
pnpm db:migrate
pnpm dev
```

## Structure

- `src/api` holds the server and its routes
- `src/lib` holds shared helpers
- `src/legacy` holds the old manifest exporter
- `scripts` holds database scripts
