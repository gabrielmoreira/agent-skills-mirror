---
name: gas-code-perf-go
description: Use for /gas-code-perf-go. Use when Go code is slow or uses too much memory and you want the Go-specific workflow: pprof, benchmarks with benchstat, escape analysis, allocation cuts, GC tuning with GOGC and GOMEMLIMIT, and PGO.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Go performance

## Measure

- Benchmarks: `func BenchmarkX(b *testing.B)`, run with `go test -bench=. -benchmem -count=10`, compare with `benchstat old.txt new.txt`.
- Profiles: `go test -cpuprofile cpu.out -memprofile mem.out`, or `net/http/pprof` in services, then `go tool pprof -http=:8080 cpu.out`.
- Execution tracer: `go test -trace trace.out` and `go tool trace` for scheduler latency, GC pauses, and blocking.
- Block and mutex profiles for contention (`runtime.SetBlockProfileRate`, `runtime.SetMutexProfileFraction`).

## Common wins

- **Allocations.** `-benchmem` shows allocs per op. Cut them: preallocate slices with `make([]T, 0, n)`, reuse buffers, avoid converting between `string` and `[]byte` repeatedly, use `strings.Builder`.
- **Escape analysis.** `go build -gcflags=-m` shows what escapes to the heap. Returning pointers to locals, storing in interfaces, and closures capturing variables can force heap allocation.
- **sync.Pool** for frequently reused temporary buffers. Do not rely on it to keep objects; the GC can clear it.
- **Interfaces in hot loops** prevent inlining and can allocate. Concrete types or generics help.
- **Maps.** Pre-size with `make(map[K]V, n)`. For small fixed key sets a slice or switch can be faster.
- **Concurrency.** Bounded worker pools, `errgroup.SetLimit`, avoid one goroutine per tiny item. Race detector in tests (`go test -race`).

## GC tuning

- `GOGC` trades memory for less GC CPU (default 100). Higher values mean fewer collections.
- `GOMEMLIMIT` (Go 1.19+) sets a soft memory limit so the GC works harder only near the limit. Useful in containers.
- Read the official GC guide before tuning; reducing allocation is usually the better fix.

## PGO

Since Go 1.21, put a CPU profile from production at `default.pgo` in the main package and `go build` uses it. The Go PGO documentation reports gains of roughly 2 to 14 percent on a representative set of programs; measure your own.

## Pitfalls

- Benchmarks without `-count` and benchstat: noise looks like a win.
- `defer` in very hot tiny loops used to be costly; modern Go made it cheap, so measure rather than assume.
- Logging with `fmt.Sprintf` on disabled levels.

## Checklist

- [ ] Benchmarks with -benchmem, compared with benchstat
- [ ] pprof CPU and alloc profiles reviewed
- [ ] Escape analysis checked for the hot path
- [ ] GC settings changed only after allocation work, and measured
- [ ] Race detector run on concurrent code

## Sources

- Go diagnostics: https://go.dev/doc/diagnostics
- A Guide to the Go Garbage Collector: https://go.dev/doc/gc-guide
- Profile-guided optimization: https://go.dev/doc/pgo
- benchstat: https://pkg.go.dev/golang.org/x/perf/cmd/benchstat
- Go blog, "Profiling Go Programs": https://go.dev/blog/pprof
