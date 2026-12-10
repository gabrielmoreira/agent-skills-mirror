---
name: gas-code-perf-python
description: Use for /gas-code-perf-python. Use when Python code is too slow and you need the Python-specific ladder: profile, vectorize with numpy, use the right data structures, compile hot loops with Numba or Cython, or move them to Rust with PyO3.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Python performance

## Profile first

- `py-spy record` for a low-overhead flame graph of a running program.
- Scalene for CPU, memory, and how much time is in Python versus native code.
- `cProfile` plus `snakeviz` for call counts. `line_profiler` for a single hot function.
- `pyperf` or `pytest-benchmark` for repeatable timing (`gas-code-benchmarking`).

## The ladder

1. **Algorithm and data structure.** Sets and dicts for membership, `collections.deque` for queues, `heapq` for top k, `bisect` for sorted lookups. This is where 100x wins live.
2. **Do less Python per item.** Built-ins (`sum`, `min`, `sorted`, `str.join`), comprehensions over manual loops, local variable aliases in very hot loops, avoid attribute lookups in the loop.
3. **Vectorize.** numpy, pandas, or Polars whole-column operations instead of row loops. Never `df.iterrows()` in a hot path. `df.apply(axis=1)` is a Python loop in disguise.
4. **Batch I/O and use async for waiting** (`gas-code-async-io`).
5. **Compile the hot loop.**
   - Numba `@njit` for numeric loops over numpy arrays.
   - Cython with typed memoryviews for C-level loops.
   - Rust via PyO3 and maturin for complex logic, with `py.allow_threads` to release the GIL.
   - mypyc for type-annotated pure Python modules.
6. **Parallelism.** Processes for CPU-bound Python (`ProcessPoolExecutor`), threads only when the work releases the GIL. Free-threaded CPython (3.13+, PEP 703) is experimental; check that your extensions support it before relying on it.
7. **Interpreter version.** Newer CPython releases have been noticeably faster (the Faster CPython work since 3.11). Upgrading can be the cheapest win. PyPy helps pure-Python loops but check C-extension compatibility.

## Memory

- `__slots__` or dataclasses with `slots=True` for millions of small objects.
- numpy arrays with explicit dtypes instead of lists of floats.
- Generators for streaming large inputs.
- Profile with memray or tracemalloc (`gas-code-memory-profiling`).

## Pitfalls

- `+=` on strings in loops; use `"".join`.
- Regex compiled inside a loop (the `re` module caches, but a precompiled pattern is clearer and avoids cache misses with many patterns).
- Mixing pandas object dtype columns into numeric work; they fall back to Python objects.
- Copying huge arrays by accident (`np.append` in a loop allocates every time).

## Checklist

- [ ] Profile shows where Python time goes
- [ ] Algorithm and data-structure fix tried first
- [ ] Row loops replaced by vectorized ops where possible
- [ ] Remaining hot loop compiled, with tests comparing outputs
- [ ] Python version and key library versions recorded with the benchmark

## Sources

- Python profilers: https://docs.python.org/3/library/profile.html
- Scalene: https://github.com/plasma-umass/scalene
- NumPy user guide: https://numpy.org/doc/stable/user/
- Numba: https://numba.readthedocs.io/
- PyO3 user guide: https://pyo3.rs/
- PEP 703, Making the Global Interpreter Lock Optional: https://peps.python.org/pep-0703/
- Micha Gorelick and Ian Ozsvald, *High Performance Python*, 2nd ed., O'Reilly, 2020.
