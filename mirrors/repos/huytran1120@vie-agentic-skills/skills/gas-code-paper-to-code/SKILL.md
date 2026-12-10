---
name: gas-code-paper-to-code
description: Use for /gas-code-paper-to-code. Use when implementing an algorithm or model from a research paper, such as an arXiv preprint, and you need a disciplined path from reading to a verified implementation that reproduces the paper's reported numbers.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Implementing a paper

## Read in passes

1. **Pass 1, ten minutes.** Title, abstract, figures, conclusion. What problem, what claim, what number.
2. **Pass 2, the method.** Write down every equation, algorithm box, and hyperparameter you will need, with the section or equation number.
3. **Pass 3, the gaps.** List what the paper does not say: initialization, normalization constants, data preprocessing, tie-breaking, learning-rate schedule, evaluation protocol. Check the appendix, supplementary material, official code, and author errata before guessing.

## Prepare

- Find the official code if any, and the paper version (arXiv v1 versus v3 can differ). Record which version you implement.
- Check the license of any code you read or reuse.
- Get the exact benchmark data and evaluation script the paper used. Many reproduction failures are evaluation differences, not method differences.

## Implement

- Start with the smallest faithful version on a toy problem where you know the answer or can compute it by brute force.
- Name variables after the paper's notation in comments (`# eq. (7): alpha_t`), so reviewers can map code to math.
- Unit test each component: shapes, invariants, gradients (`gas-code-autodiff`), and small hand-computed examples.
- Keep a `DEVIATIONS.md`: every place you chose something the paper did not specify, and every intentional change.

## Reproduce

- Reproduce one headline number first, on the paper's setting, before any extension.
- Run several seeds and report mean and spread (`gas-code-experiment-rigor`). A single-seed match may be luck.
- If your number differs, bisect: data pipeline, then model, then training, then evaluation. Compare intermediate statistics against official code if it exists.

## Report

- Paper title, authors, venue or arXiv id and version.
- Your number versus the paper's, with seeds and hardware.
- Deviations and their measured effect.

## Pitfalls

- Implementing from a blog summary instead of the paper.
- Silent preprocessing mismatches (normalization, tokenization, image resizing).
- Tuning on the test set to "match" the paper.
- Citing results or equations from memory. Check every number against the PDF.

## Checklist

- [ ] Paper version and official resources recorded
- [ ] Gap list resolved or recorded in DEVIATIONS.md
- [ ] Components unit tested on toy cases
- [ ] One headline number reproduced over several seeds
- [ ] Report lists deviations and their effect

## Sources

- S. Keshav, "How to Read a Paper", ACM SIGCOMM Computer Communication Review 37(3), 2007.
- Pineau et al., "Improving Reproducibility in Machine Learning Research (A Report from the NeurIPS 2019 Reproducibility Program)", JMLR 22(164), 2021.
- arXiv help on versions: https://info.arxiv.org/help/versions.html
