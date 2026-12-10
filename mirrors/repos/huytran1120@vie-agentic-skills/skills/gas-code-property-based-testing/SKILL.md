---
name: gas-code-property-based-testing
description: Use for /gas-code-property-based-testing. Use when example-based tests are not enough and you want generated inputs that check general properties, with shrinking to minimal failing cases, using Hypothesis, proptest, fast-check, QuickCheck, or jqwik.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Property-based testing

Instead of "for input 3 expect 9", state a rule that must hold for all inputs, and let the tool search for a counterexample.

## Tools

| Language | Library |
|---|---|
| Python | Hypothesis |
| Rust | proptest, quickcheck |
| TypeScript, JavaScript | fast-check |
| Haskell | QuickCheck, Hedgehog |
| JVM | jqwik (Java), Kotest property testing, ScalaCheck |
| Go | `testing/quick` (basic), rapid |
| Erlang, Elixir | PropEr, StreamData |

## Properties that find real bugs

- **Round trip:** `decode(encode(x)) == x` (serializers, parsers, compressors).
- **Oracle or model:** compare against a simple, obviously correct implementation (a list instead of your fancy tree, a slow sort).
- **Invariants:** a balanced tree stays balanced, a sorted output is sorted and is a permutation of the input, totals are conserved.
- **Idempotence:** `f(f(x)) == f(x)` (normalizers, formatters, deduplication).
- **Commutativity or associativity** where the spec claims it (merges, CRDTs in `gas-code-crdts`).
- **Metamorphic relations:** changing the input in a known way changes the output in a known way (`gas-code-differential-testing`).
- **No crash:** any valid input runs without exceptions. The cheapest property and still useful.

## Stateful testing

Model a system as a state machine. The tool generates sequences of operations and checks the real system against a model after each step. Hypothesis `RuleBasedStateMachine`, proptest-state-machine, fast-check `commands`, QuickCheck state machine testing. This is how you find bugs that need 7 specific calls in order.

## Generators

- Generate valid inputs by construction rather than filtering. Heavy filtering (`assume`) slows the search.
- Include edge cases: empty, one element, duplicates, unicode, NaN and infinities for floats, huge and negative numbers.
- Keep generated sizes small by default; most bugs show up with small inputs.

## Shrinking and replay

- When a test fails, the tool shrinks to a minimal example. Read it; it is usually the bug report.
- Save failing seeds or examples (Hypothesis database, proptest regression files) and commit them as regression tests.

## Pitfalls

- Restating the implementation as the property. The property must be simpler than the code.
- Too few examples in CI. Raise the count in a nightly job.
- Non-deterministic code under test (time, randomness) without control. Inject clocks and seeds.

## Checklist

- [ ] At least one property beyond "no crash"
- [ ] Generators produce valid inputs with edge cases
- [ ] Stateful test for any API with a sequence of operations
- [ ] Failing examples saved as regression tests
- [ ] Nightly run with a larger example count

## Sources

- Koen Claessen and John Hughes, "QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs", ICFP 2000.
- Hypothesis documentation: https://hypothesis.readthedocs.io/
- proptest book: https://proptest-rs.github.io/proptest/
- fast-check: https://fast-check.dev/
- John Hughes, "Experiences with QuickCheck: Testing the Hard Stuff and Staying Sane", 2016.
