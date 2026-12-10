---
name: language-typescript
description: TypeScript strict typing, edge validation, AbortSignal I/O, and measured web/Node hot paths. Use for TypeScript programs.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# TypeScript

## Defaults

- `strict` on; prefer `unknown` over `any`; validate at edges (zod/io-ts when project already uses them).
- One package manager + lockfile; prefer platform APIs over utility-library sprawl.
- Pass `AbortSignal` through `fetch`/streams; structured concurrency mindset.
- Vitest/Jest + typecheck in the verify loop.

## Load from catalog

```text
rg '"language": "typescript"' packs/domains/coding/catalog/practices.jsonl
```

Also skim `"language": "javascript"` for runtime concerns.

Priority pillars: `type-safety`, `api-contracts`, `io-networking`, `security-hardening`, `tooling-build`.

## Hot path

1. Measure (CPU profile, bundle size, LCP/INP as relevant).
2. Avoid repeated serialize/deserialize; trim allocations in tight loops.
3. Code-split cold routes; do not block the event loop.
4. Re-measure.

## Pair with

`coding-practices-catalog`, `language-optimization`, `stdlib-first`.
