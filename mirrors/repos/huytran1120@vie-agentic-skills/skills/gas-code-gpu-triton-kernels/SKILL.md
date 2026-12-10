---
name: gas-code-gpu-triton-kernels
description: Use for /gas-code-gpu-triton-kernels. Use when a PyTorch workload needs a custom fused GPU kernel and you want to write it in OpenAI Triton or let torch.compile generate one, with autotuning and correctness checks.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Triton and compiled GPU kernels

## Try the compiler first

- `torch.compile(model)` fuses many elementwise and reduction ops into generated Triton kernels. Often enough without hand-written kernels.
- Check graph breaks (`TORCH_LOGS=graph_breaks`) that block fusion.

## When to hand-write a Triton kernel

- A fused operation the compiler does not produce, such as a custom attention variant, a fused normalization plus activation, or a specialized quantized matmul.
- The profiler shows several memory-bound kernels in a row over the same tensors. Fusing them cuts global memory traffic.

## Triton basics

- You write a program for one block of data (`tl.program_id`, `tl.arange`), and Triton handles threads within the block.
- Load with masks for edges: `tl.load(ptr + offs, mask=offs < n)`.
- Use `@triton.autotune` with a few `BLOCK_SIZE` and `num_warps` configurations keyed on input sizes.
- Accumulate in float32 even with fp16 or bf16 inputs.

## Workflow

1. Write a PyTorch reference implementation.
2. Write the Triton kernel and test against the reference with `torch.testing.assert_close` over random shapes, including non-multiples of the block size.
3. Benchmark with `triton.testing.do_bench` against the reference and against `torch.compile`.
4. Profile with Nsight Compute if it underperforms (`gas-code-gpu-cuda-kernels`).

## Pitfalls

- Testing only power-of-two shapes.
- Comparing fp16 kernels to fp32 references with a too-tight tolerance, or a too-loose one that hides bugs.
- Autotune spaces so large that compile time dominates short jobs.

## Checklist

- [ ] torch.compile tried and graph breaks checked
- [ ] Reference implementation and randomized shape tests
- [ ] Autotune over a small, sensible config set
- [ ] Benchmarked against both the reference and torch.compile

## Sources

- Philippe Tillet, H. T. Kung, David Cox, "Triton: An Intermediate Language and Compiler for Tiled Neural Network Computations", MAPL 2019.
- Triton documentation and tutorials: https://triton-lang.org/
- torch.compile: https://pytorch.org/docs/stable/torch.compiler.html
