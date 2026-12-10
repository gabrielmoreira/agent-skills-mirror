---
name: gas-code-sanitizers
description: Use for /gas-code-sanitizers. Use when native or concurrent code may have memory errors, undefined behavior, or data races, and you want AddressSanitizer, UBSan, ThreadSanitizer, MemorySanitizer, Valgrind, Miri, or the Go race detector in tests and CI.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Sanitizers and dynamic analysis

Sanitizers instrument code so bugs crash loudly at the faulty line instead of corrupting memory silently.

## Which one

| Tool | Finds | Use with |
|---|---|---|
| AddressSanitizer (ASan) | Out-of-bounds, use-after-free, double free, leaks (LeakSanitizer) | C, C++, unsafe Rust (nightly `-Zsanitizer=address`) |
| UndefinedBehaviorSanitizer (UBSan) | Signed overflow, misaligned access, invalid shifts, null deref, and more | C, C++ |
| ThreadSanitizer (TSan) | Data races | C, C++, Rust nightly, Go uses its own race detector built on it |
| MemorySanitizer (MSan) | Reads of uninitialized memory | C, C++ with Clang; needs all code instrumented |
| Valgrind memcheck | Similar to ASan without recompiling, much slower | Legacy binaries |
| Miri | Undefined behavior in unsafe Rust, including aliasing rule violations | `cargo +nightly miri test` |
| Go race detector | Data races | `go test -race` |
| compute-sanitizer | CUDA memory errors and races | GPU kernels |

## Setup

- Build flags (Clang or GCC): `-fsanitize=address,undefined -fno-omit-frame-pointer -g -O1`. TSan is separate: `-fsanitize=thread`. ASan and TSan cannot be combined in one build.
- Run the full test suite under each sanitizer in CI, as separate jobs.
- Combine with fuzzing for the best results (`gas-code-fuzzing`).
- For UBSan, add `-fno-sanitize-recover=all` so the first error fails the test.

## Reading reports

- ASan prints the access, the allocation stack, and the free stack. The bug is usually at the access or in whoever freed too early.
- TSan prints two conflicting accesses with stacks. One of them lacks synchronization. Fix the design, not with a random lock (`gas-code-concurrency-primitives`).

## Pitfalls

- Suppressing reports to make CI green. Every suppression needs an issue and a reason.
- Only running sanitizers on unit tests that do not exercise concurrency or real inputs.
- Expecting sanitizers to find bugs on paths the tests never execute. Coverage matters.

## Checklist

- [ ] ASan plus UBSan job in CI
- [ ] TSan or race detector job for concurrent code
- [ ] Miri for crates with unsafe code
- [ ] Recover disabled so errors fail tests
- [ ] Suppressions listed with reasons

## Sources

- Clang AddressSanitizer: https://clang.llvm.org/docs/AddressSanitizer.html
- Clang UndefinedBehaviorSanitizer: https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html
- Clang ThreadSanitizer: https://clang.llvm.org/docs/ThreadSanitizer.html
- Serebryany et al., "AddressSanitizer: A Fast Address Sanity Checker", USENIX ATC 2012.
- Miri: https://github.com/rust-lang/miri
- Go race detector: https://go.dev/doc/articles/race_detector
