---
name: gas-code-fuzzing
description: Use for /gas-code-fuzzing. Use when code parses untrusted input or has complex input handling, and you want coverage-guided fuzzing with libFuzzer, AFL++, cargo-fuzz, Go native fuzzing, Jazzer, or Atheris, plus sanitizers and corpus management.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Fuzzing

Coverage-guided fuzzers mutate inputs, keep the ones that reach new code, and run millions of executions. They find crashes, hangs, memory errors, and assertion failures that humans never think to test.

## Good targets

- Parsers, decoders, deserializers, file format readers, protocol handlers, compilers and interpreters, anything that takes bytes from outside.
- Functions with complex branching on input.

## Tools

| Language | Fuzzer |
|---|---|
| C, C++ | libFuzzer, AFL++, Honggfuzz |
| Rust | cargo-fuzz (libFuzzer), afl.rs |
| Go | native fuzzing, `func FuzzX(f *testing.F)`, `go test -fuzz=FuzzX` (Go 1.18+) |
| Python | Atheris |
| Java, JVM | Jazzer |
| Continuous | OSS-Fuzz for open-source projects, ClusterFuzzLite in CI |

## Write a harness

1. One entry point that takes a byte buffer and calls the target. Keep it fast and deterministic.
2. No global state carried between runs. No network, no disk writes, no sleeps.
3. For structured inputs, convert bytes to a typed value (`arbitrary` crate in Rust, `FuzzedDataProvider` in libFuzzer and Atheris) or use a grammar or dictionary.
4. Add assertions and invariants inside the harness (round trip checks, model comparisons). Crashes are not the only bugs.

## Make it effective

- **Sanitizers on.** ASan and UBSan for C, C++, and unsafe Rust; they turn silent memory corruption into crashes (`gas-code-sanitizers`).
- **Seed corpus.** Real sample files and edge cases. Fuzzers progress much faster from good seeds.
- **Dictionaries** for keywords and magic numbers.
- **Run long.** Hours to days for real coverage. Track coverage over time.
- **Minimize corpus** periodically (`-merge=1` in libFuzzer) and keep it in version control or storage.

## When it finds something

- Minimize the crashing input, add it as a regression test, fix, and keep it in the corpus.
- Triage duplicates by stack trace.

## Pitfalls

- Harnesses that spend most time in setup, so executions per second are tiny.
- Fuzzing with checksums or signatures enforced; disable verification in fuzz builds or fix it up in the harness.
- Running for 30 seconds in CI and calling the code fuzzed. Use short CI runs for regressions and long runs elsewhere.

## Checklist

- [ ] Harness is deterministic, fast, and stateless
- [ ] Sanitizers enabled
- [ ] Seed corpus and dictionary checked in
- [ ] Long-running fuzz job with coverage tracking
- [ ] Every finding becomes a regression test

## Sources

- libFuzzer: https://llvm.org/docs/LibFuzzer.html
- AFL++: https://aflplus.plus/
- Go fuzzing: https://go.dev/doc/security/fuzz/
- Rust Fuzz Book: https://rust-fuzz.github.io/book/
- Atheris: https://github.com/google/atheris
- OSS-Fuzz: https://google.github.io/oss-fuzz/
- Zeller, Gopinath, Bohme, Fraser, Holler, *The Fuzzing Book*: https://www.fuzzingbook.org/
