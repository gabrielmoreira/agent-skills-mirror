---
name: gas-code-gpu-cuda-kernels
description: Use for /gas-code-gpu-cuda-kernels. Use when writing or tuning CUDA kernels and you need the core rules: coalesced memory access, shared memory tiling, occupancy, warp divergence, streams, and Nsight-driven optimization.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# CUDA kernel performance

## Before writing a kernel

- Can a library do it? cuBLAS, cuDNN, cuFFT, CUB, Thrust, CUTLASS, or a framework op. Library kernels are tuned by people who do this full time.
- Is the data already on the GPU? Host to device copies over PCIe often cost more than the kernel. Keep data resident and batch work.
- Is it memory or compute bound? Use the roofline (`gas-code-roofline-model`).

## Memory rules

- **Coalescing.** Threads in a warp (32 threads) should access consecutive addresses. Use struct of arrays and index by `threadIdx.x` in the fastest-varying dimension.
- **Shared memory tiling.** Load a tile from global memory once, reuse it many times from shared memory (classic tiled matrix multiply).
- **Bank conflicts.** Shared memory is split into banks; strided access can serialize. Pad arrays (for example a 32 x 33 tile) to avoid conflicts.
- **Registers.** Spilling to local memory is slow. Check register use in the compiler output (`-Xptxas -v`) or Nsight Compute.
- Use the read-only and constant caches where they fit, and vectorized loads (`float4`) for bandwidth.

## Execution rules

- **Warp divergence.** Branches that split a warp run both paths. Keep branches uniform per warp when possible.
- **Occupancy.** Enough resident warps hide latency, but maximum occupancy is not always fastest. Use the occupancy calculator in Nsight Compute and measure.
- **Launch configuration.** Block sizes in multiples of 32; try 128, 256, 512. Grid large enough to fill all SMs.
- **Atomics.** Global atomics on one address serialize. Reduce within a warp (warp shuffles) and block first.
- **Streams and overlap.** Overlap copies and kernels with CUDA streams and pinned host memory. CUDA Graphs cut launch overhead for many small kernels.
- **Tensor cores.** For matrix math use libraries or WMMA/CUTLASS with FP16, BF16, TF32, or FP8 where accuracy allows.

## Workflow

1. Nsight Systems for the timeline: copies, gaps, launch overhead.
2. Nsight Compute on the hot kernel: memory throughput, achieved occupancy, stall reasons.
3. Fix the top stall reason, re-measure.
4. Validate against a CPU reference within a tolerance (`gas-code-numerical-stability`).

## Pitfalls

- Timing kernels without `cudaDeviceSynchronize` or CUDA events; launches are asynchronous.
- Ignoring error checks after launches (`cudaGetLastError`).
- Race conditions in shared memory without `__syncthreads()`. Run `compute-sanitizer`.

## Checklist

- [ ] Library option ruled out
- [ ] Transfers minimized and overlapped
- [ ] Coalesced global access, shared memory tiles where reuse exists
- [ ] Nsight Compute stall reasons addressed one by one
- [ ] compute-sanitizer clean, results match a reference

## Sources

- CUDA C++ Best Practices Guide: https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/
- CUDA C++ Programming Guide: https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html
- Nsight Compute: https://docs.nvidia.com/nsight-compute/
- Compute Sanitizer: https://docs.nvidia.com/compute-sanitizer/
- Kirk, Hwu, El Hajj, *Programming Massively Parallel Processors*, 4th ed., Morgan Kaufmann, 2022.
