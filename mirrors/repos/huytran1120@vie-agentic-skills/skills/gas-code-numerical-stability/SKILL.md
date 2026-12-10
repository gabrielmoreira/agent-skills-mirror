---
name: gas-code-numerical-stability
description: Use for /gas-code-numerical-stability. Use when floating-point results are wrong, noisy, platform dependent, or blow up, and you need conditioning analysis, stable formulations, compensated summation, sane tolerances, and reproducibility rules.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Numerical stability and floating point

## Two different problems

- **Conditioning** is a property of the problem: how much the exact answer changes when the input changes slightly. Condition number kappa. An ill-conditioned problem loses about log10(kappa) digits no matter how good the algorithm.
- **Stability** is a property of the algorithm: whether it adds much more error than the conditioning forces. Fix the algorithm, not the problem.

## Classic traps and fixes

| Trap | Fix |
|---|---|
| Catastrophic cancellation: subtracting nearly equal numbers | Rewrite algebraically: `log1p`, `expm1`, `hypot`; stable quadratic formula that avoids subtracting close values |
| Summing many numbers of different size | Kahan or Neumaier compensated summation, pairwise summation (numpy uses pairwise), `math.fsum` for exact rounding in Python |
| Variance by `E[x^2] - E[x]^2` | Welford's online algorithm or two-pass |
| `exp` overflow in softmax or log-sum-exp | Subtract the max first |
| Solving linear systems via explicit inverse | Use LU, QR, or Cholesky solves; check the condition number |
| Normal equations for least squares (squares the condition number) | QR or SVD based solvers (`numpy.linalg.lstsq`) |
| Comparing floats with `==` | Relative plus absolute tolerance (`math.isclose`, `numpy.allclose`, `assert_allclose`) |
| Accumulating in low precision (fp16) | Accumulate in fp32 or fp64, cast at the end |

## Tolerances

- Pick tolerances from the analysis: machine epsilon for the type (about 1.1e-16 for float64 unit roundoff, about 6e-8 for float32), times a modest factor for the operation count and the condition number.
- Use relative tolerance for large values and absolute tolerance near zero. Both together.
- Test with values near the edges: zero, subnormals, very large, NaN, infinity, negative zero.

## Reproducibility across runs and machines

- Parallel and SIMD reductions change summation order, so results vary in the last bits (`gas-code-parallelism`).
- `-ffast-math` and fused multiply-add contraction change results. Fix compiler flags for reproducible builds.
- GPU libraries may pick nondeterministic algorithms; frameworks have deterministic modes (for example `torch.use_deterministic_algorithms(True)`), often slower.
- If bitwise reproducibility is a requirement, use fixed reduction trees or reproducible summation libraries, and say so in the spec.

## Tools

- Higher precision as a check: rerun in float64 or with mpmath and compare.
- Herbie suggests more accurate rewrites of floating-point expressions.
- Interval arithmetic for guaranteed bounds when needed.

## Checklist

- [ ] Condition number estimated for the core problem
- [ ] Known unstable formulas replaced
- [ ] Reductions compensated or pairwise where accuracy matters
- [ ] Tolerances derived, both relative and absolute
- [ ] Edge values tested; reproducibility requirements written down

## Sources

- David Goldberg, "What Every Computer Scientist Should Know About Floating-Point Arithmetic", ACM Computing Surveys 23(1), 1991.
- Nicholas J. Higham, *Accuracy and Stability of Numerical Algorithms*, 2nd ed., SIAM, 2002.
- Trefethen and Bau, *Numerical Linear Algebra*, SIAM, 1997.
- IEEE 754-2019, Standard for Floating-Point Arithmetic.
- Panchekha et al., "Automatically Improving Accuracy for Floating Point Expressions", PLDI 2015 (Herbie): https://herbie.uwplse.org/
- B. P. Welford, "Note on a Method for Calculating Corrected Sums of Squares and Products", Technometrics 4(3), 1962.
