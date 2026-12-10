---
name: gas-code-roofline-model
description: Use for /gas-code-roofline-model. Use when deciding whether a numeric kernel on a CPU or GPU is limited by compute or by memory bandwidth, so you optimize the right thing and know the ceiling.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Roofline model

The roofline plot tells you the best speed a kernel can reach on a given machine and which wall it hits.

## The idea

- **Arithmetic intensity (AI)** = floating-point operations / bytes moved from memory.
- **Attainable performance** = min(peak FLOP/s, AI x peak memory bandwidth).
- Kernels with low AI sit under the sloped memory roof. Kernels with high AI hit the flat compute roof.

## Use it

1. Get machine peaks: peak FLOP/s for your precision and memory bandwidth (vendor spec sheet, or measure bandwidth with STREAM for CPUs).
2. Compute or measure the kernel's FLOPs and bytes. Tools: Intel Advisor roofline, NVIDIA Nsight Compute roofline section, or count by hand.
3. Plot the point.
   - Under the memory slope and far below it: poor memory access. Coalescing, layout, fewer passes.
   - On the memory slope: memory bound at the limit. Raise AI by fusing kernels, tiling, keeping data in cache or shared memory, using smaller types.
   - Near the compute roof: compute bound. Use SIMD, FMA, tensor cores, lower precision, or a better algorithm.

## Examples

- Vector add `c = a + b` in float32: 1 FLOP per 12 bytes. Hopelessly memory bound. Fuse it with neighbors.
- Large dense matrix multiply: AI grows with size. Compute bound when tiled well. That is why GEMM libraries hit near peak.

## Pitfalls

- Using cache bandwidth as the roof when the data does not fit in cache. Use hierarchical rooflines (L1, L2, DRAM) when tools support them.
- Counting FLOPs but forgetting integer and memory-address work in non-numeric kernels. The roofline fits dense numeric code best.

## Checklist

- [ ] Machine peaks recorded for the precision used
- [ ] Kernel AI computed or measured
- [ ] Bound type named and the fix chosen accordingly
- [ ] Achieved fraction of the roof reported after the fix

## Sources

- Williams, Waterman, Patterson, "Roofline: An Insightful Visual Performance Model for Multicore Architectures", Communications of the ACM 52(4), 2009.
- John McCalpin, STREAM benchmark: https://www.cs.virginia.edu/stream/
- NVIDIA Nsight Compute documentation: https://docs.nvidia.com/nsight-compute/
