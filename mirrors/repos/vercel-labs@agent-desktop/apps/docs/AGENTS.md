# Geistdocs agent instructions

`@vercel/geistdocs` owns the docs runtime and the package docs. Keep local files as thin adapters around
public package exports. Do not deep import from `@vercel/geistdocs/dist` or edit
`node_modules/@vercel/geistdocs`; when package behavior is unclear, read
`node_modules/@vercel/geistdocs/docs/agents.md`.

Run `pnpm typecheck` and `pnpm build` after route, configuration, or MDX changes.
`scripts/check_agent_docs.py` enforces frontmatter, sidebar entries, referenced paths, and the Next.js
configuration invariants; write secrets to environment variables, never to `geistdocs.tsx`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
