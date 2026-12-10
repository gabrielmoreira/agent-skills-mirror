---
name: gas-code-mutation-testing
description: Use for /gas-code-mutation-testing. Use when you want to know whether the test suite actually detects bugs, not just executes lines, by running mutation testing with tools such as PIT, mutmut, cargo-mutants, or Stryker.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Mutation testing

Coverage says a line ran. Mutation testing says whether a test would notice if the line were wrong.

## How it works

The tool makes small changes (mutants) to the code, such as flipping `<` to `<=`, replacing `+` with `-`, deleting a call, or returning a constant, and runs the tests. A mutant that no test catches "survives" and points at a weak test.

## Tools

| Language | Tool |
|---|---|
| Java, JVM | PIT (pitest) |
| Python | mutmut, Cosmic Ray |
| Rust | cargo-mutants |
| JavaScript, TypeScript, C#, Scala | Stryker |
| C, C++ | Mull, Dextool |
| Go | go-mutesting variants, Gremlins |

## Workflow

1. Run on one module with good tests, not the whole repo. Mutation testing is expensive.
2. Read surviving mutants. For each, decide: missing assertion (write it), equivalent mutant (same behavior, ignore), or dead code (delete).
3. Track the mutation score for critical modules over time. Use incremental modes (only changed code) in CI.

## Pitfalls

- Chasing 100% scores. Equivalent mutants make that impossible and the last few percent cost the most.
- Running on slow test suites without parallelism or incremental mode.
- Tests that assert on implementation details just to kill mutants. Assert behavior.

## Checklist

- [ ] Run scoped to a critical module
- [ ] Every surviving mutant triaged
- [ ] New assertions for real gaps
- [ ] Incremental mutation run on changed code in CI

## Sources

- DeMillo, Lipton, Sayward, "Hints on Test Data Selection: Help for the Practicing Programmer", IEEE Computer 11(4), 1978.
- Jia and Harman, "An Analysis and Survey of the Development of Mutation Testing", IEEE TSE 37(5), 2011.
- Petrovic and Ivankovic, "State of Mutation Testing at Google", ICSE SEIP 2018.
- PIT: https://pitest.org/
- cargo-mutants: https://mutants.rs/
- Stryker: https://stryker-mutator.io/
