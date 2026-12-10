---
name: gas-code-async-io
description: Use for /gas-code-async-io. Use when a service or tool spends its time waiting on network, disk, or databases, and you want more concurrency with async I/O, bounded parallelism, and backpressure.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Async I/O

Async helps when the program waits. It does not make CPU work faster.

## Decide if async is the fix

- Profile wall time versus CPU time. Low CPU and high wall time means waiting. That is the async case.
- If CPU is saturated, async adds overhead. Go to `gas-code-parallelism`.

## Core patterns

- **Fan out with a bound.** Run many requests concurrently, but cap in-flight work with a semaphore or a worker pool. Unbounded fan-out hits rate limits, file descriptor limits, and memory.
  - Python: `asyncio.Semaphore`, `asyncio.TaskGroup` (3.11+).
  - JS: `p-limit`, or batches with `Promise.all`.
  - Rust: `futures::stream::iter(...).buffer_unordered(n)`, `tokio::sync::Semaphore`.
  - Go: goroutines plus a buffered channel as a semaphore, or `errgroup.SetLimit`.
- **Timeouts on every external call.** No timeout means one stuck dependency hangs everything.
- **Cancellation.** Propagate it (context in Go, `CancellationToken` in .NET, task cancellation in asyncio, dropping futures in Rust) so abandoned work stops.
- **Backpressure.** Bounded queues between stages. When full, slow the producer or shed load; do not grow forever.
- **Batching.** Group small writes or queries (`gas-code-serialization-io`), and use connection pooling.

## Never block the event loop

- Blocking calls (sync file I/O, `time.sleep`, CPU-heavy parsing, sync DB drivers) inside async code stall every task.
- Move them to a thread pool (`asyncio.to_thread`, `tokio::task::spawn_blocking`, Node worker threads).
- Detect it: asyncio debug mode (`PYTHONASYNCIODEBUG=1`) warns on slow callbacks; Node event loop lag metrics; tokio-console for Rust.

## Kernel-level options

- Linux epoll is what most runtimes use. io_uring can cut syscall overhead for heavy disk and network loads; use it through a runtime that supports it (for example `tokio-uring`, `glommio`, liburing) and measure.

## Pitfalls

- `await` in a for loop that could run concurrently (serial awaits). Gather them with a bound.
- Fire-and-forget tasks whose errors vanish. Keep handles or use structured concurrency (task groups).
- Holding a mutex across `await`.
- Retry storms: retries without exponential backoff and jitter multiply load during an outage.

## Checklist

- [ ] Waiting confirmed as the bottleneck
- [ ] Concurrency bounded, timeouts and cancellation on every external call
- [ ] No blocking calls on the event loop, checked with the runtime's debug tooling
- [ ] Backpressure or load shedding at queue boundaries
- [ ] Retries use backoff with jitter

## Sources

- Python asyncio: https://docs.python.org/3/library/asyncio.html
- Tokio tutorial: https://tokio.rs/tokio/tutorial
- Node.js event loop guide: https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick
- Jens Axboe, "Efficient IO with io_uring": https://kernel.dk/io_uring.pdf
- AWS Architecture Blog, "Exponential Backoff and Jitter": https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
