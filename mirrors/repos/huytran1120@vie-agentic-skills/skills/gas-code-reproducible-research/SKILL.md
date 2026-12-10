---
name: gas-code-reproducible-research
description: Use for /gas-code-reproducible-research. Use when research or scientific code must produce the same results on another machine or months later, and you need pinned environments, seeds, data versioning, provenance, and a one-command rerun.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Reproducible research code

Target: someone else, on another machine, runs one command and gets your numbers within the stated tolerance.

## Environment

- Lock dependencies with exact versions and hashes: `uv lock` or `pip-tools` with hashes, `conda-lock`, `renv` for R, `Manifest.toml` for Julia, `Cargo.lock`, Nix flakes for full-system pinning.
- Containerize when system libraries matter (Docker or Apptainer for HPC clusters). Pin the base image digest, not a moving tag.
- Record hardware and drivers for GPU work (CUDA, cuDNN versions); results can differ across GPUs.

## Randomness

- One top-level seed, derived seeds for each component and worker (`gas-code-randomized-algorithms`).
- Enable deterministic modes where they exist and note their cost (`gas-code-numerical-stability`).
- Even with seeds, some GPU operations are nondeterministic. State the tolerance you guarantee.

## Data

- Version data with checksums. Tools: DVC, git-annex, LakeFS, or simply immutable object storage paths plus SHA-256 hashes in a manifest.
- Keep raw data read-only. Every derived file comes from a script.
- Document data provenance and license.

## Pipeline

- One entry point (`make all`, `snakemake`, `nextflow run`, `dvc repro`) that goes from raw data to figures and tables.
- No manual steps, no notebooks with hidden state as the source of truth. Notebooks can call library code and must run top to bottom (`jupyter nbconvert --execute` in CI).
- Configuration files for every parameter, saved alongside outputs.

## Provenance

- Each result file records git commit, config, seed, environment hash, and date. Experiment trackers (MLflow, Weights & Biases, Sacred) or a simple JSON sidecar.
- Tag the commit used for a paper or report.

## Checklist

- [ ] Locked environment, container with pinned digest if needed
- [ ] Seeds derived from one top-level seed and logged
- [ ] Data versioned with checksums, raw data read-only
- [ ] One command regenerates every figure and table
- [ ] Outputs carry commit, config, seed, and environment
- [ ] A clean-machine rerun was actually done

## Sources

- Sandve, Nekrutenko, Taylor, Hovig, "Ten Simple Rules for Reproducible Computational Research", PLOS Computational Biology 9(10), 2013.
- Wilson et al., "Good Enough Practices in Scientific Computing", PLOS Computational Biology 13(6), 2017.
- The Turing Way: https://the-turing-way.netlify.app/
- DVC: https://dvc.org/doc
- Snakemake: https://snakemake.readthedocs.io/
