---
name: gas-code-build-speed
description: Use for /gas-code-build-speed. Use when local or release builds are slow and you want to measure where build time goes, then cut it with incremental builds, caching, parallelism, and dependency hygiene.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Build speed

## Measure the build

- Rust: `cargo build --timings` (HTML report per crate).
- C and C++: Clang `-ftime-trace` per file, Ninja's `.ninja_log` (visualize with ninjatracing), ClangBuildAnalyzer.
- Bazel: `--profile` and the Starlark profile view; Gradle: `--scan` or `--profile`; TypeScript: `tsc --extendedDiagnostics` and `--generateTrace`; webpack or Vite build stats.
- Separate clean build time from incremental (edit one file, rebuild). Developers feel incremental.

## Levers

| Lever | Examples |
|---|---|
| Compiler cache | ccache or sccache (C, C++, Rust), Gradle build cache, Turborepo or Nx cache |
| Remote cache | Bazel remote cache, sccache with S3 or GCS, Gradle remote cache |
| Parallelism | Ninja over Make, `-j` set to cores, Cargo splits by crate and codegen unit |
| Faster linker | mold or lld instead of GNU ld; often a large share of incremental time |
| Fewer dependencies | Drop unused crates or packages, disable default features, avoid huge transitive trees |
| Smaller units | Split giant crates or modules so incremental rebuilds touch less |
| Headers (C++) | Forward declarations, include-what-you-use, precompiled headers, C++20 modules where the toolchain is ready |
| Faster type check | `isolatedModules` and project references in TypeScript, swc or esbuild for transpile with `tsc --noEmit` separately |
| Dev profile | Lower optimization in dev builds, but optimize heavy deps (Rust `[profile.dev.package."*"]`) |

## Workflow

1. Record clean and incremental times on a known machine.
2. Read the timing report. Name the top 3 crates, files, or steps.
3. Apply one lever, rebuild, record.
4. Put the winning settings in the repo config so every developer and CI gets them.

## Pitfalls

- Caches keyed on absolute paths or timestamps miss across machines. Configure path remapping and deterministic builds.
- LTO and `codegen-units = 1` slow builds a lot; keep them in release profiles only (`gas-code-compiler-optimization`).
- Generated code rebuilt every time because a build script always reports changes.

## Checklist

- [ ] Clean and incremental times measured
- [ ] Timing report read, top costs named
- [ ] Cache, linker, and parallelism levers tried one at a time
- [ ] Winning settings committed to the repo

## Sources

- Cargo build timings: https://doc.rust-lang.org/cargo/reference/timings.html
- sccache: https://github.com/mozilla/sccache
- ccache: https://ccache.dev/
- mold linker: https://github.com/rui314/mold
- Clang `-ftime-trace`: https://clang.llvm.org/docs/ClangCommandLineReference.html
- Bazel remote caching: https://bazel.build/remote/caching
- TypeScript performance wiki: https://github.com/microsoft/TypeScript/wiki/Performance
