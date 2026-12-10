---
name: gas-code-ci-speed
description: Use for /gas-code-ci-speed. Use when CI pipelines take too long and you want to shorten the critical path with caching, parallel jobs, sharding, affected-only runs, and fewer flaky retries.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# CI speed

## Measure the pipeline

- Export job and step durations for the last 20 to 50 runs from the CI system. Look at median and p90, not a single run.
- Draw the critical path: the longest chain of dependent jobs. Only shortening that chain shortens the pipeline.

## Levers

1. **Cache dependencies** keyed on lockfile hashes (`actions/cache`, setup actions with built-in caching, Docker layer caching).
2. **Cache build outputs** (sccache, Gradle, Bazel, Turborepo, Nx remote caches) (`gas-code-build-speed`).
3. **Parallelize independent jobs.** Lint, typecheck, unit tests, and build can run side by side.
4. **Shard tests** across runners by historical timing (`gas-code-test-suite-speed`).
5. **Run only what changed.** Path filters, `nx affected`, Bazel's dependency graph, or test impact analysis. Keep a full run on the main branch or nightly as a safety net.
6. **Fail fast.** Cheap checks first; cancel superseded runs on the same branch (concurrency groups in GitHub Actions).
7. **Right-size runners.** Bigger runners can be cheaper per minute of developer wait. Measure cost and time.
8. **Slim containers.** Prebuilt CI images with toolchains installed instead of installing each run.

## Flaky tests

Retries hide flakiness and add time. Track flake rate per test, quarantine with an owner and a deadline, and fix root causes (timing assumptions, shared state, order dependence, network).

## Pitfalls

- Cache keys too broad (stale results) or too narrow (always missing). Check hit rates.
- Caching huge directories that take longer to restore than to rebuild.
- Skipping tests on PRs without a full run anywhere.

## Checklist

- [ ] Median and p90 durations from recent runs
- [ ] Critical path drawn
- [ ] Dependency and build caches with measured hit rates
- [ ] Independent jobs parallel, tests sharded
- [ ] Affected-only runs with a full-run safety net
- [ ] Flake list with owners

## Sources

- GitHub Actions dependency caching: https://docs.github.com/actions/using-workflows/caching-dependencies-to-speed-up-workflows
- GitHub Actions concurrency: https://docs.github.com/actions/using-jobs/using-concurrency
- Nx affected: https://nx.dev/ci/features/affected
- Bazel remote caching: https://bazel.build/remote/caching
- Luo, Hariri, Eloussi, Marinov, "An Empirical Analysis of Flaky Tests", FSE 2014.
