---
name: gas-code-advanced-type-systems
description: Use for /gas-code-advanced-type-systems. Use when you want the type checker to rule out whole bug classes, using algebraic data types, exhaustive matching, newtypes, typestate, phantom types, GADTs, refinement types, or dependent types, in Rust, TypeScript, Haskell, OCaml, Scala, or Lean.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Advanced type systems in practice

Make illegal states unrepresentable. Every invariant the type checker enforces is a test you never have to write.

## Techniques, from everyday to research grade

1. **Algebraic data types and exhaustive matching.** Model states as a sum type (`enum` in Rust and Swift, discriminated unions in TypeScript, variants in OCaml, sealed classes in Kotlin and Java 21). The compiler forces every case to be handled. Replace boolean flags and nullable fields that only make sense together.
2. **Newtypes.** `UserId(u64)` and `OrderId(u64)` cannot be swapped. Units of measure: `Meters(f64)` versus `Feet(f64)` (F# has units of measure built in).
3. **Parse, don't validate.** Turn raw input into a type that proves it was checked (`NonEmptyList`, `Email`, `ValidatedConfig`) at the boundary, then pass only that type inside.
4. **Typestate.** Encode a protocol in types so wrong-order calls do not compile: `Connection<Closed>` has `open()` returning `Connection<Open>`, and only `Connection<Open>` has `send()`. Common in Rust builders and embedded HALs.
5. **Phantom types** carry compile-time tags with no runtime cost (`PhantomData<T>` in Rust, branded types in TypeScript).
6. **GADTs** (Haskell, OCaml, Scala 3) let constructors refine the result type, for example a typed expression language where `eval : Expr a -> a` is total.
7. **Refinement types** attach predicates: Liquid Haskell (`{v:Int | v > 0}`), F*, and refinement checks in some verifiers. The checker proves predicates with an SMT solver (`gas-code-smt-solvers`).
8. **Dependent types** (Lean, Agda, Idris, Rocq) let types depend on values, such as vectors indexed by length. Full specifications in types (`gas-code-lean-proofs`).
9. **Linear and affine types** control resource use: Rust ownership is affine; Linear Haskell and others offer linear arrows. Prevent use-after-close and double free by construction.
10. **Effect tracking**: checked errors via `Result` types, effect systems (Koka, OCaml 5 effects, Unison abilities) make side effects visible in signatures.

## TypeScript specifics

- `strict: true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`.
- Discriminated unions with a `never` check in the default branch for exhaustiveness.
- Branded types for IDs. Template literal types and conditional types for typed APIs, used sparingly; type-level programs that take seconds to check hurt everyone.

## Pitfalls

- Type-level cleverness nobody on the team can maintain. Use the simplest level that removes the bug class.
- Escape hatches (`any`, `as`, `unsafe`, `Obj.magic`, `unsafeCoerce`) that quietly undo guarantees. Ban or flag them in lint.
- Encoding everything in types and nothing in tests. Types prove shape, tests check behavior.

## Checklist

- [ ] States modeled as sum types with exhaustive matching
- [ ] IDs and units are newtypes
- [ ] Boundary parsing returns proof-carrying types
- [ ] Protocols with call order use typestate where it pays
- [ ] Escape hatches linted

## Sources

- Benjamin C. Pierce, *Types and Programming Languages*, MIT Press, 2002.
- Alexis King, "Parse, don't validate", 2019: https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/
- Yaron Minsky, "Effective ML" talk and *Real World OCaml*: https://dev.realworldocaml.org/
- Vazou et al., "Refinement Types for Haskell", ICFP 2014 (Liquid Haskell).
- Edwin Brady, *Type-Driven Development with Idris*, Manning, 2017.
- TypeScript handbook, narrowing and unions: https://www.typescriptlang.org/docs/handbook/2/narrowing.html
