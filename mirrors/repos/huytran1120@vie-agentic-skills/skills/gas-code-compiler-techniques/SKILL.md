---
name: gas-code-compiler-techniques
description: Use for /gas-code-compiler-techniques. Use when building a parser, interpreter, compiler, DSL, query engine, or code transformation, and you need the standard pipeline: grammars, ASTs, intermediate representations, SSA, dataflow analysis, optimization passes, and LLVM or MLIR back ends.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Compiler and language implementation techniques

## Pipeline

1. **Lexing and parsing.** Hand-written recursive descent with Pratt parsing for expressions is the most common industrial choice (good errors, easy to maintain). Parser generators (ANTLR, tree-sitter for editor tooling, LALRPOP, Menhir) for complex grammars. PEG parsers for quick DSLs.
2. **AST** with source spans on every node for error messages.
3. **Name resolution and type checking.** Symbol tables with scopes; Hindley-Milner inference for ML-style languages; bidirectional type checking for richer systems.
4. **Lowering to an IR.** A simpler, explicit representation: three-address code, a control-flow graph of basic blocks.
5. **SSA form.** Each variable assigned once, with phi nodes at merges. Makes many analyses simple and fast.
6. **Analysis and optimization passes.** Constant propagation and folding, dead code elimination, common subexpression elimination, inlining, loop-invariant code motion, strength reduction, escape analysis.
7. **Code generation.** Emit LLVM IR, Cranelift IR, WebAssembly, C, or bytecode for your own VM. Instruction selection, register allocation, and scheduling are handled by LLVM and Cranelift if you target them.

## Dataflow analysis

- Define a lattice of facts, a transfer function per instruction, and a meet at merges; iterate to a fixed point with a worklist.
- Forward analyses: reaching definitions, constant propagation. Backward: liveness.
- This is the same machinery as abstract interpretation (`gas-code-static-analysis`).

## Interpreters

- Tree-walking interpreters are simplest. Bytecode VMs with a compact instruction set are typically several times faster.
- Use a dispatch loop with computed gotos (where available) or threaded code. Keep the value representation compact (NaN boxing or pointer tagging).
- JIT compilation only after a bytecode VM is profiled and insufficient.

## MLIR and domain compilers

MLIR provides reusable infrastructure for multi-level IRs (tensor, affine loops, GPU). Use it for ML and HPC compilers instead of building every layer from scratch.

## Testing a compiler

- Golden tests on source to output; FileCheck-style tests on IR.
- Differential testing against another implementation and random program generation (`gas-code-differential-testing`).
- Fuzz the parser (`gas-code-fuzzing`).
- Translation validation or verified compilation (CompCert, CakeML) for the highest assurance.

## Pitfalls

- Poor error messages. Spans and recovery matter as much as correctness for adoption.
- Optimizations that assume undefined behavior is impossible without the language spec saying so.
- Growing a DSL into a general-purpose language by accident. Keep scope written down.

## Checklist

- [ ] Grammar written, parser with spans and error recovery
- [ ] IR and SSA used for analyses beyond trivial folding
- [ ] Each optimization pass has golden or FileCheck tests
- [ ] Parser fuzzed, output differentially tested

## Sources

- Aho, Lam, Sethi, Ullman, *Compilers: Principles, Techniques, and Tools*, 2nd ed., Addison-Wesley, 2006.
- Keith Cooper and Linda Torczon, *Engineering a Compiler*, 3rd ed., Morgan Kaufmann, 2022.
- Robert Nystrom, *Crafting Interpreters*: https://craftinginterpreters.com/
- Cytron et al., "Efficiently Computing Static Single Assignment Form and the Control Dependence Graph", ACM TOPLAS 13(4), 1991.
- Lattner and Adve, "LLVM: A Compilation Framework for Lifelong Program Analysis and Transformation", CGO 2004.
- Lattner et al., "MLIR: Scaling Compiler Infrastructure for Domain Specific Computation", CGO 2021.
- Vaughan Pratt, "Top Down Operator Precedence", POPL 1973.
