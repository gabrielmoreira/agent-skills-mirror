---
name: gas-code-static-analysis
description: Use for /gas-code-static-analysis. Use when you want to find bugs across a codebase without running it, using dataflow analysis, abstract interpretation ideas, and tools such as CodeQL, Semgrep, Infer, clang-tidy, the Clang Static Analyzer, and strict type checkers.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Static analysis

## What static analysis can and cannot do

- By Rice's theorem, any nontrivial semantic property of programs is undecidable in general. Every analyzer either misses bugs (unsound), reports false alarms (incomplete), or both. Know which way your tool leans.
- Abstract interpretation formalizes sound over-approximation: compute properties over an abstract domain (intervals, signs, nullness) that safely covers all executions. Tools like Astree use it to prove absence of runtime errors in critical C code.
- Most industrial bug finders trade soundness for low false-positive rates.

## Tool map

| Goal | Tools |
|---|---|
| Fast lint, style, simple bug patterns | Language linters: ESLint, Ruff, Clippy, golangci-lint, clang-tidy |
| Custom pattern rules for your codebase | Semgrep, CodeQL queries, ast-grep |
| Interprocedural dataflow, taint (injection, untrusted input to sink) | CodeQL, Semgrep taint mode, Pysa |
| Memory and null safety in C, C++, Java | Clang Static Analyzer, Infer (separation logic based), Coverity |
| Types as analysis | mypy or pyright strict, TypeScript `strict`, Rust borrow checker |
| Proof of no runtime errors (critical C) | Astree, Frama-C EVA, Polyspace |

## Workflow

1. Turn on strict type checking and the standard linter first. Cheapest wins.
2. Run a dataflow tool (CodeQL or Semgrep) with the default security and correctness query packs.
3. Triage: mark false positives with a reason, fix true positives, and write a custom rule when a bug class shows up twice.
4. Gate CI on new findings only (baseline the old ones) so the team is not drowned.
5. Track the false-positive rate. If developers ignore the tool, it is not working.

## Writing a custom rule

- Start from a real bug. Write the rule, run it on the codebase, check every hit, refine until precision is high.
- Add test cases for the rule (positive and negative).

## Pitfalls

- Turning on every rule at once and burying signal.
- Suppressing warnings without comments.
- Assuming a clean scan means no bugs. Report what the tool checks.

## Checklist

- [ ] Strict types and linter on
- [ ] Dataflow or taint analysis in CI
- [ ] Baseline for old findings, gate on new ones
- [ ] Custom rule for each recurring bug class
- [ ] Suppressions documented

## Sources

- Patrick Cousot and Radhia Cousot, "Abstract Interpretation: A Unified Lattice Model for Static Analysis of Programs by Construction or Approximation of Fixpoints", POPL 1977.
- Nielson, Nielson, Hankin, *Principles of Program Analysis*, Springer, 1999.
- Anders Moller and Michael I. Schwartzbach, *Static Program Analysis*, lecture notes, Aarhus University (revised regularly).
- CodeQL: https://codeql.github.com/docs/
- Semgrep: https://semgrep.dev/docs/
- Infer: https://fbinfer.com/
- Bessey et al., "A Few Billion Lines of Code Later: Using Static Analysis to Find Bugs in the Real World", Communications of the ACM 53(2), 2010.
