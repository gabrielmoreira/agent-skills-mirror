---
name: gas-code-perf-js-ts
description: Use for /gas-code-perf-js-ts. Use when JavaScript or TypeScript runtime code is slow in Node.js, Bun, Deno, or the browser main thread, and you want V8-aware fixes: profiling, stable object shapes, avoiding event loop blocking, workers, and WebAssembly.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# JavaScript and TypeScript runtime performance

Page-load and bundle size live in the web performance skills of the claude-templates catalog. This skill is about code that runs slowly.

## Measure

- Node: `node --cpu-prof app.js` then open the `.cpuprofile` in Chrome DevTools; `node --inspect` for live profiling; Clinic.js (`clinic doctor`, `clinic flame`) for a guided view.
- Browser: DevTools Performance panel; look for long tasks over 50 ms on the main thread.
- Benchmarks: `mitata` or `tinybench`, run in the same runtime and version as production.
- Event loop lag: `perf_hooks.monitorEventLoopDelay()` in Node.

## V8-aware habits

- **Stable shapes.** Create objects with the same properties in the same order. Avoid adding or deleting properties later (`delete obj.x` changes the hidden class). Initialize all fields in constructors.
- **Monomorphic hot functions.** A function that always sees the same argument shapes and types optimizes best. Mixing numbers and strings, or many object shapes, makes call sites polymorphic or megamorphic.
- **Arrays.** Keep element kinds consistent (all small integers, or all doubles). Avoid holes. Typed arrays (`Float64Array`, `Uint8Array`) for numeric data.
- **Avoid hidden allocation** in hot loops: closures created per iteration, spread operators copying arrays, `Array.prototype.map().filter()` chains on huge arrays (one loop can do both).
- **Strings.** Build with arrays and `join` or template literals; avoid repeated `+=` on very large strings in tight loops.

## Keep the event loop free

- CPU work over a few milliseconds blocks every request or every frame. Move it to `worker_threads` (Node) or Web Workers (browser), or split it into chunks.
- Use streaming APIs for big files and responses.
- Sync APIs (`fs.readFileSync`, `crypto.pbkdf2Sync`) only at startup.

## Native speed

- WebAssembly for heavy numeric or parsing work compiled from Rust, C, or C++.
- Node native addons (N-API, napi-rs) when Wasm is not enough.

## Pitfalls

- Micro-benchmarks that the JIT optimizes away or that run before warmup.
- `JSON.parse(JSON.stringify(x))` as a deep clone in hot paths; use `structuredClone` or avoid the copy.
- Unbounded `Promise.all` over thousands of network calls (`gas-code-async-io`).

## Checklist

- [ ] CPU profile from the real runtime and version
- [ ] Hot objects have stable shapes, hot functions see consistent types
- [ ] No CPU task over about 50 ms on the event loop or main thread
- [ ] Heavy compute moved to workers or Wasm where needed

## Sources

- Node.js profiling guide: https://nodejs.org/en/learn/getting-started/profiling
- V8 blog, "Fast properties in V8": https://v8.dev/blog/fast-properties
- V8 blog, "Elements kinds in V8": https://v8.dev/blog/elements-kinds
- Node.js worker_threads: https://nodejs.org/api/worker_threads.html
- Chrome DevTools Performance: https://developer.chrome.com/docs/devtools/performance
