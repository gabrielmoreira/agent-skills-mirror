---
name: gas-code-compiler-optimization
description: Use for /gas-code-compiler-optimization. Use when the code is already reasonable and you want free speed from the toolchain: optimization levels, LTO, PGO, BOLT, target CPU flags, and reading the generated assembly.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Compiler and toolchain optimization

## Baseline sanity

- Release mode, always: `-O2` or `-O3` (C, C++), `cargo build --release`, `go build` (optimizes by default), `dotnet -c Release`. Debug builds can be 10x slower.
- Check that dependencies are also built optimized (Rust `[profile.dev.package."*"] opt-level = 3` helps debug builds of heavy deps).

## Levers, roughly in order of effort

| Lever | What it does | How |
|---|---|---|
| Target CPU | Use newer instructions | `-march=x86-64-v3` or `-march=native` (local only), Rust `-C target-cpu=...` |
| LTO | Optimize across translation units or crates | `-flto` (Clang, GCC), Rust `lto = "thin"` or `"fat"`, `codegen-units = 1` |
| PGO | Optimize using a real run's profile | Clang `-fprofile-generate` then `-fprofile-use`, GCC similar, Rust `cargo pgo`, Go 1.21+ `default.pgo`, .NET Dynamic PGO is on by default since .NET 8 |
| BOLT | Reorder binary layout after link using profiles | LLVM BOLT, mainly large C and C++ binaries |
| Allocator | Swap malloc | jemalloc, mimalloc (`gas-code-allocation-reduction`) |

PGO commonly gives low double-digit percent gains on branchy code such as compilers, interpreters, and servers. Train it on representative workloads; a skewed profile can slow other paths.

## Read the assembly

- Compiler Explorer (godbolt.org) for snippets. `objdump -d`, `cargo asm` (cargo-show-asm), `go tool objdump` for real builds.
- Look for: was it inlined, was it vectorized, are there bounds checks or calls in the inner loop.

## Undefined behavior and correctness

- Aggressive optimization exploits undefined behavior in C and C++. Signed overflow, out-of-bounds, and strict-aliasing violations can turn into "impossible" bugs at `-O2`. Run UBSan and ASan in CI (`gas-code-sanitizers`).
- `-ffast-math` and `-Ofast` change floating-point semantics. Avoid globally.

## Inlining hints

- Let the compiler decide first. Force inline (`[[gnu::always_inline]]`, `#[inline(always)]`) only with a measured win; it can bloat code and hurt the instruction cache.
- Mark cold error paths as cold (`[[unlikely]]`, `#[cold]`) to keep hot code compact.

## Pitfalls

- Benchmarking with different flags for A and B.
- Shipping `-march=native` builds.
- Assuming LTO or PGO always help. Measure each; build times also go up (`gas-code-build-speed`).

## Checklist

- [ ] Release build confirmed for the binary and its dependencies
- [ ] Each lever measured on its own
- [ ] PGO profile collected from a representative workload
- [ ] Sanitizer builds in CI if UB is possible
- [ ] Deployment target ISA written down

## Sources

- Clang PGO: https://clang.llvm.org/docs/UsersManual.html#profile-guided-optimization
- GCC optimize options: https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html
- Go PGO: https://go.dev/doc/pgo
- Rust profiles: https://doc.rust-lang.org/cargo/reference/profiles.html
- LLVM BOLT: https://github.com/llvm/llvm-project/tree/main/bolt
- Panchenko et al., "BOLT: A Practical Binary Optimizer for Data Centers and Beyond", CGO 2019.
