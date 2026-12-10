---
name: gas-code-program-synthesis
description: Use for /gas-code-program-synthesis. Use when code should be generated from a specification, examples, or a sketch, including LLM-proposed code, and you want search plus verification, such as enumerative search, CEGIS, SyGuS, and verifier-in-the-loop generation.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Program synthesis

Synthesis means: given a specification, find a program that satisfies it. The specification can be input and output examples, a logical formula, a reference implementation, or tests.

## Approaches

| Approach | Idea | Examples |
|---|---|---|
| Enumerative search | Enumerate programs in a DSL from small to large, prune equivalent ones by observational equivalence on examples | SyGuS enumerative solvers |
| Version space algebra and DSL-specific search | Compactly represent all programs consistent with examples | FlashFill (Excel) |
| Constraint based | Encode the program space with holes as SMT constraints | Sketch, Rosette |
| CEGIS (counterexample-guided inductive synthesis) | Propose from finite examples, verify against the full spec, add the counterexample, repeat | Sketch, many SyGuS solvers |
| Neural or LLM guided | A model proposes candidates; a checker accepts or rejects | Modern code generation with tests or verifiers |
| Superoptimization | Search for the shortest equivalent instruction sequence | STOKE, Souper for LLVM |

## Practical pattern: propose, check, refine

This is CEGIS with any proposer, including an LLM agent:

1. Write the specification as executable checks: tests, properties (`gas-code-property-based-testing`), a reference implementation for differential checks, or a formal spec for a verifier (`gas-code-dafny-verification`, `gas-code-smt-solvers`).
2. Propose a candidate.
3. Check it. If it fails, extract a minimal counterexample.
4. Feed the counterexample back and propose again.
5. Stop when the checker passes; the result is only as trustworthy as the checker.

## DSL design for synthesis

- Small DSLs with few, composable operators make search tractable.
- Type information prunes the search space heavily.
- Rank candidates by size or a learned prior to prefer general programs over ones that memorize the examples.

## Pitfalls

- Overfitting to examples: the program returns the right answers only on the given inputs. Hold out examples or use a full spec.
- Weak checkers. A synthesized program that passes three unit tests is not verified.
- Search spaces that explode; cap program size and time, and report what was explored.

## Checklist

- [ ] Specification is executable and stronger than a few examples
- [ ] Propose, check, refine loop with counterexamples
- [ ] Held-out examples or a formal spec guard against overfitting
- [ ] Result reported with the checker that accepted it

## Sources

- Gulwani, Polozov, Singh, "Program Synthesis", Foundations and Trends in Programming Languages 4(1-2), 2017.
- Sumit Gulwani, "Automating String Processing in Spreadsheets Using Input-Output Examples", POPL 2011 (FlashFill).
- Armando Solar-Lezama, "Program Synthesis by Sketching", PhD thesis, UC Berkeley, 2008.
- Alur et al., "Syntax-Guided Synthesis", FMCAD 2013; SyGuS: https://sygus.org/
- Torlak and Bodik, "A Lightweight Symbolic Virtual Machine for Solver-Aided Host Languages", PLDI 2014 (Rosette).
- Schkufza, Sharma, Aiken, "Stochastic Superoptimization", ASPLOS 2013 (STOKE).
