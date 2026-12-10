---
name: language-go
description: Go stdlib-first design, context cancellation, bounded concurrency, and measured performance. Use for Go programs.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Go

## Defaults

- Stdlib first (Effective Go); modules with committed `go.sum`.
- Propagate `context.Context` on every outbound call; cancel on shutdown.
- Bound goroutine fan-out (worker pools); never unbounded spawn per request.
- Table-driven tests; `go test -race` for concurrent code.

## Load from catalog

```text
rg '"language": "go"' packs/domains/coding/catalog/practices.jsonl
```

Priority pillars: `concurrency-parallelism`, `io-networking`, `api-contracts`, `error-handling`, `tooling-build`.

## Hot path

1. Benchmark with `testing.B`; profile with `pprof`.
2. Watch escape analysis and allocs/op; reuse buffers via careful `sync.Pool` only when measured.
3. Keep interfaces small; avoid interface{} on hot paths.
4. Re-measure.

## Pair with

`coding-practices-catalog`, `language-optimization`, `stdlib-first`.
