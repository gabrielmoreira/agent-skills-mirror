---
name: gas-code-simd-vectorization
description: Use for /gas-code-simd-vectorization. Use when a numeric or byte-processing loop is CPU bound and you want SIMD speedups through auto-vectorization, array libraries, or portable intrinsics.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# SIMD and vectorization

SIMD runs one instruction on 4 to 64 lanes at once. Done right it gives 2x to 16x on tight loops. Done wrong it gives unreadable code for nothing.

## Ladder, cheapest first

1. **Use a vectorized library.** numpy, PyTorch, Eigen, BLAS, `simdjson`, Arrow compute. Someone already wrote the intrinsics.
2. **Let the compiler auto-vectorize.** Write simple loops the compiler can prove safe.
3. **Portable SIMD libraries.** Google Highway (C++), `std::experimental::simd` (C++), `std::simd` (Rust nightly) or crates like `wide`, .NET `Vector<T>`, Java Vector API (incubator).
4. **Raw intrinsics** (SSE, AVX2, AVX-512, NEON, SVE) only for the last few percent, behind runtime CPU detection.

## Help the auto-vectorizer

- Simple counted loops, no early exits, no function calls that cannot be inlined.
- Contiguous arrays, unit stride, SoA layout (`gas-code-cache-locality`).
- No aliasing doubts: `__restrict` in C and C++, slices in Rust already carry this.
- No loop-carried dependency except reductions. For float reductions the compiler will not reorder adds unless allowed (`-ffast-math` or `-fassociative-math`), because float addition is not associative. Prefer manual multiple accumulators over global fast-math.
- Build for the target: `-O3 -march=native` locally, or a fixed baseline like `-march=x86-64-v3` for deployment.

## Check what the compiler did

- GCC: `-fopt-info-vec-missed`. Clang: `-Rpass=loop-vectorize -Rpass-missed=loop-vectorize`.
- Look at the assembly in Compiler Explorer (godbolt.org). Packed instructions such as `vaddps` or `fmla` mean it vectorized.

## Python and array languages

- Replace Python loops with whole-array numpy operations, broadcasting, and `np.einsum`.
- Avoid temporaries on huge arrays with `out=` parameters or numexpr.
- If the loop cannot be expressed as array ops, use Numba `@njit` or move it to Rust or C via PyO3 or Cython.

## Pitfalls

- AVX-512 frequency effects on some older Intel parts can slow down the rest of the program. Measure whole-program speed.
- Unaligned tails: handle the remainder loop correctly and test lengths that are not multiples of the vector width, including 0 and 1.
- `-ffast-math` changes results and breaks NaN and infinity handling. Never enable globally in numeric code without tests (`gas-code-numerical-stability`).
- Shipping `-march=native` binaries to machines with older CPUs crashes with illegal instruction.

## Checklist

- [ ] Library option checked first
- [ ] Vectorization report or assembly confirms packed instructions
- [ ] Tails, lengths 0, 1, and width plus 1 tested
- [ ] Results compared against the scalar version within a tolerance
- [ ] Target ISA for deployment written down, runtime dispatch if needed

## Sources

- GCC auto-vectorization: https://gcc.gnu.org/projects/tree-ssa/vectorization.html
- LLVM auto-vectorization: https://llvm.org/docs/Vectorizers.html
- Google Highway: https://github.com/google/highway
- Intel Intrinsics Guide: https://www.intel.com/content/www/us/en/docs/intrinsics-guide/index.html
- NumPy broadcasting: https://numpy.org/doc/stable/user/basics.broadcasting.html
- Compiler Explorer: https://godbolt.org/
