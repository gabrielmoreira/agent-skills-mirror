---
name: gas-code-autodiff
description: Use for /gas-code-autodiff. Use when you need exact derivatives of code for optimization, sensitivity analysis, or machine learning, and want to choose forward versus reverse mode, use JAX or PyTorch autograd correctly, write custom gradients, and verify them.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Automatic differentiation

Autodiff computes exact derivatives (up to floating-point rounding) of programs by applying the chain rule to each operation. It is not symbolic differentiation and not finite differences.

## Forward or reverse mode

- **Forward mode** (dual numbers, JVPs): cost proportional to the number of inputs. Best when inputs are few and outputs many.
- **Reverse mode** (backpropagation, VJPs): cost proportional to the number of outputs, roughly a small constant factor over the function itself for scalar outputs. Best for a scalar loss over many parameters.
- Jacobians: forward mode column by column or reverse mode row by row; choose by shape. Hessian-vector products are cheap with forward-over-reverse.

## Tools

| Stack | Tool |
|---|---|
| Python, functional | JAX (`grad`, `jvp`, `vjp`, `jacfwd`, `jacrev`, `hessian`) |
| Python, deep learning | PyTorch autograd, `torch.func` for functional transforms |
| Julia | ForwardDiff.jl, Zygote.jl, Enzyme.jl |
| C, C++, Rust, any LLVM language | Enzyme (differentiates LLVM IR) |
| C++ | CppAD, Adept |

## Practices

- **Check gradients** against finite differences on small inputs: `torch.autograd.gradcheck` in float64, `jax.test_util.check_grads`. Use central differences and relative error.
- **Custom gradients** for numerically unstable or non-differentiable pieces: `jax.custom_vjp`, `torch.autograd.Function`. Example: a stable gradient for `log(1 + exp(x))`.
- **Non-differentiable points** (abs at 0, ReLU at 0, max, sorting): frameworks pick a subgradient convention. Know it when it matters.
- **Control flow:** data-dependent Python branches are fine in PyTorch's eager mode; in JAX under `jit` use `lax.cond`, `lax.while_loop`, `lax.scan`. Reverse mode through `while_loop` is not supported in JAX; use `scan` with a fixed length or a custom rule.
- **Memory:** reverse mode stores intermediates. Use checkpointing (rematerialization: `jax.checkpoint`, `torch.utils.checkpoint`) for long chains.
- **Implicit differentiation** for fixed points and optimization layers: differentiate the optimality condition instead of unrolling the solver.

## Pitfalls

- In-place operations that overwrite values needed for the backward pass (PyTorch raises an error; do not work around it blindly).
- Gradients through `float32` finite differences giving false alarms. Check in float64.
- Detaching tensors by accident (`.item()`, `.numpy()`, `.detach()`) and getting zero gradients silently.

## Checklist

- [ ] Mode chosen by input and output sizes
- [ ] Gradients checked against finite differences in float64
- [ ] Custom rules for unstable or non-differentiable pieces
- [ ] Memory handled with checkpointing if needed

## Sources

- Baydin, Pearlmutter, Radul, Siskind, "Automatic Differentiation in Machine Learning: a Survey", JMLR 18(153), 2018.
- Andreas Griewank and Andrea Walther, *Evaluating Derivatives: Principles and Techniques of Algorithmic Differentiation*, 2nd ed., SIAM, 2008.
- JAX autodiff cookbook: https://jax.readthedocs.io/en/latest/notebooks/autodiff_cookbook.html
- PyTorch autograd mechanics: https://pytorch.org/docs/stable/notes/autograd.html
- Moses and Churavy, "Instead of Rewriting Foreign Code for Machine Learning, Automatically Synthesize Fast Gradients", NeurIPS 2020 (Enzyme).
