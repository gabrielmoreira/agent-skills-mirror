---
name: gas-code-perf-dotnet
description: Use for /gas-code-perf-dotnet. Use when C# or .NET code is slow or allocates heavily, and you want BenchmarkDotNet, dotnet-trace and dotnet-counters, Span-based zero-copy code, pooling, and GC and tiered compilation settings.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# .NET performance

## Measure

- **BenchmarkDotNet** with `[MemoryDiagnoser]` for time and allocations per operation. Always Release configuration.
- **dotnet-counters** for live GC, thread pool, and exception rates.
- **dotnet-trace** plus PerfView, or the Visual Studio profiler, for CPU and allocation stacks.
- **dotnet-gcdump** for heap contents.

## Common wins

- **Span<T> and Memory<T>** for slicing without copying. `ReadOnlySpan<char>` parsing instead of `Substring`.
- **ArrayPool<T>.Shared** and `ObjectPool` for large temporary buffers.
- **Structs** for small immutable data, `readonly struct` to avoid defensive copies, `in` parameters for large structs.
- **Avoid boxing**: generic collections, no `object`-typed hot paths, careful with interfaces on structs.
- **LINQ in hot loops** allocates enumerators and delegates. Use plain loops there; keep LINQ for clarity elsewhere.
- **Async**: `ValueTask` for frequently synchronous completions, avoid `async void`, never block on `.Result` (thread pool starvation).
- **System.Text.Json** with source generators for fast serialization without reflection.
- **String building**: `StringBuilder`, `string.Create`, or interpolated string handlers.

## Runtime settings

- Tiered compilation and Dynamic PGO are on by default in .NET 8 and later. ReadyToRun or Native AOT help startup.
- Server GC for throughput services, workstation GC for desktop apps. Concurrent GC reduces pauses.
- Check thread pool starvation with dotnet-counters (queue length growing, thread count climbing slowly).

## Pitfalls

- Benchmarking in Debug or with the debugger attached.
- Exceptions for control flow.
- `Task.Run` wrapping already-async I/O.

## Checklist

- [ ] BenchmarkDotNet with MemoryDiagnoser, Release build
- [ ] Allocation and CPU stacks reviewed with dotnet-trace
- [ ] Span, pooling, or structs used on the measured hot path
- [ ] No sync-over-async; thread pool healthy under load

## Sources

- BenchmarkDotNet: https://benchmarkdotnet.org/
- .NET diagnostics tools: https://learn.microsoft.com/dotnet/core/diagnostics/
- Memory and spans guidance: https://learn.microsoft.com/dotnet/standard/memory-and-spans/
- Garbage collection fundamentals: https://learn.microsoft.com/dotnet/standard/garbage-collection/fundamentals
- Stephen Toub's annual "Performance Improvements in .NET" posts on the .NET Blog: https://devblogs.microsoft.com/dotnet/
