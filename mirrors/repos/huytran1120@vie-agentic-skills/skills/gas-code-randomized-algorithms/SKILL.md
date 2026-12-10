---
name: gas-code-randomized-algorithms
description: Use for /gas-code-randomized-algorithms. Use when a deterministic algorithm is too slow or too complex and randomization can help, such as sampling, randomized selection, hashing, or Monte Carlo estimates, and you need correct seeding and error bounds.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Randomized algorithms

## Two kinds

- **Las Vegas:** always correct, random running time (randomized quicksort, randomized quickselect, treaps). Expected time bounds.
- **Monte Carlo:** fixed time, answer correct with high probability (Miller-Rabin primality, Freivalds' matrix product check, Karger's min cut, sketches in `gas-code-sketching-streaming`). Error probability drops exponentially with repetitions.

## Useful tools

- **Random sampling** to estimate a mean or proportion. With Hoeffding's inequality, n >= ln(2/delta) / (2 epsilon^2) samples give error at most epsilon with probability at least 1 - delta for values in [0, 1].
- **Reservoir sampling** for a uniform sample of k items from a stream of unknown length.
- **Random pivots** to avoid adversarial worst cases.
- **Universal and keyed hashing** for hash tables that resist crafted inputs.
- **Random projections** (Johnson-Lindenstrauss) to reduce dimensions while roughly preserving distances; target dimension grows with log(n) / epsilon^2.
- **Randomized numerical linear algebra:** randomized SVD (Halko, Martinsson, Tropp) for low-rank approximations of huge matrices (`sklearn.utils.extmath.randomized_svd`).
- **Monte Carlo integration** with error shrinking like 1 / sqrt(n); quasi-Monte Carlo (Sobol sequences, `scipy.stats.qmc`) often converges faster in moderate dimensions.

## Engineering rules

- **Seed explicitly** and log the seed so failures reproduce. Use independent streams per thread or process (`numpy.random.SeedSequence.spawn`, `jax.random.split`).
- **Use the right generator.** Fast non-cryptographic PRNGs (PCG64, Xoshiro) for simulation; a CSPRNG (`secrets`, `/dev/urandom`, `getrandom`) for anything security related.
- **State the error bound** in the docstring or report: "estimate within 1% with 99% probability".
- **Amplify** Monte Carlo success by repetition and majority vote or taking the median of means.
- Test statistical behavior with enough trials and a fixed seed, and test the distribution, not one value.

## Pitfalls

- `random()` modulo n for ranges produces bias for large n; use the library's range function.
- Reusing the same seed in every worker so all workers do identical work.
- Treating a Monte Carlo answer as exact in downstream logic.

## Checklist

- [ ] Las Vegas or Monte Carlo identified
- [ ] Error or time bound stated with its parameters
- [ ] Seeds logged, independent streams per worker
- [ ] CSPRNG used wherever security matters

## Sources

- Rajeev Motwani and Prabhakar Raghavan, *Randomized Algorithms*, Cambridge University Press, 1995.
- Mitzenmacher and Upfal, *Probability and Computing*, 2nd ed., Cambridge University Press, 2017.
- Halko, Martinsson, Tropp, "Finding Structure with Randomness: Probabilistic Algorithms for Constructing Approximate Matrix Decompositions", SIAM Review 53(2), 2011.
- Jeffrey S. Vitter, "Random Sampling with a Reservoir", ACM TOMS 11(1), 1985.
- NumPy random generator and seeding: https://numpy.org/doc/stable/reference/random/index.html
