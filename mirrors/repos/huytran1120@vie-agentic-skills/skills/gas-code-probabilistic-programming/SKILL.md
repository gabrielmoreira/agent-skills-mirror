---
name: gas-code-probabilistic-programming
description: Use for /gas-code-probabilistic-programming. Use when building Bayesian models in code with Stan, PyMC, NumPyro, or Turing.jl, and you need a workflow for priors, inference choice, MCMC diagnostics, and posterior predictive checks.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Probabilistic programming

## Pick a tool

| Tool | Notes |
|---|---|
| Stan (CmdStanPy, brms in R) | Mature NUTS sampler, strong diagnostics, own modeling language |
| PyMC | Python, NUTS via PyTensor, good ecosystem with ArviZ |
| NumPyro | JAX based, fast NUTS and variational inference, good on GPU |
| Turing.jl | Julia, flexible samplers |
| Pyro | PyTorch based, deep probabilistic models, variational inference focus |

## Bayesian workflow

1. **Write the generative story.** How the data came to be, with parameters and their priors.
2. **Prior predictive check.** Simulate data from the priors alone. If the fake data look absurd (negative heights, billions of events), fix the priors.
3. **Fit on simulated data with known parameters.** Recover them. If you cannot, the model or the sampler has a problem (simulation-based calibration is the rigorous version).
4. **Fit the real data.**
5. **Diagnostics** (below). Do not interpret anything until they pass.
6. **Posterior predictive check.** Simulate data from the posterior and compare with observed data on the summaries you care about.
7. **Compare and expand models** with LOO cross-validation (PSIS-LOO in ArviZ or the `loo` package) rather than only in-sample fit.

## MCMC diagnostics

- **R-hat** close to 1 (current recommendation: below about 1.01) across at least 4 chains.
- **Effective sample size** (bulk and tail ESS) large enough for the quantities you report; a few hundred is a common minimum.
- **Divergent transitions** in NUTS mean the sampler could not explore part of the posterior. Do not ignore them. Reparameterize (non-centered parameterization for hierarchical models) or increase `adapt_delta` modestly.
- Trace plots and rank plots for a visual check.

## Inference choice

- NUTS (Hamiltonian Monte Carlo) by default for continuous parameters.
- Discrete parameters: marginalize them out where possible, or use samplers that support them.
- Variational inference (ADVI, SVI) for speed on large data, accepting approximation error; validate against MCMC on a subset.

## Pitfalls

- Flat priors on scale parameters causing poor geometry and nonsense.
- One chain only.
- Reporting posterior means without intervals or checks.

## Checklist

- [ ] Prior predictive check done
- [ ] Parameter recovery on simulated data
- [ ] R-hat, ESS, and divergences pass on 4 or more chains
- [ ] Posterior predictive check on relevant summaries
- [ ] Model comparison with LOO if several models

## Sources

- Gelman et al., *Bayesian Data Analysis*, 3rd ed., CRC Press, 2013.
- Gelman et al., "Bayesian Workflow", arXiv:2011.01808, 2020.
- Vehtari, Gelman, Simpson, Carpenter, Burkner, "Rank-Normalization, Folding, and Localization: An Improved R-hat for Assessing Convergence of MCMC", Bayesian Analysis 16(2), 2021.
- Hoffman and Gelman, "The No-U-Turn Sampler", JMLR 15, 2014.
- Stan User's Guide: https://mc-stan.org/docs/
- ArviZ: https://python.arviz.org/
