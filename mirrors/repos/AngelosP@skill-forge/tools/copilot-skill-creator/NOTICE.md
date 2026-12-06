# Notices

copilot-skill-creator (the `skillforge` command-line tool)
Copyright 2026 The copilot-skill-creator authors

Licensed under the Apache License, Version 2.0. The full text is in [LICENSE](LICENSE).

## Anthropic's skill-creator

Part of this tool is adapted from Anthropic's skill-creator, which is licensed under the Apache
License, Version 2.0 (the same text as [LICENSE](LICENSE)):

- Source: <https://github.com/anthropics/claude-plugins-official>, folder
  `plugins/skill-creator`, commit `a2e251d9b97b909bf728b3e84fc8d17e6aba0063`.
- License: [`plugins/skill-creator/LICENSE`](https://raw.githubusercontent.com/anthropics/claude-plugins-official/a2e251d9b97b909bf728b3e84fc8d17e6aba0063/plugins/skill-creator/LICENSE).

Upstream has no NOTICE file, and the adapted script has no copyright header, so there are no
other notices to carry forward.

**Adapted code (modified).** [`src/interop/anthropic-benchmark.ts`](src/interop/anthropic-benchmark.ts)
reimplements, in TypeScript, `calculate_stats` and `generate_markdown` from
`skills/skill-creator/scripts/aggregate_benchmark.py`, so that an exported benchmark summarizes
the way Anthropic's aggregator would. It was changed: the computation is rewritten for
JavaScript numbers (Python's summation and rounding are reproduced explicitly), it reads
skillforge's run records rather than a folder tree, and the Markdown has a column only for each
configuration that ran, a delta only when there are two, and escaped text.

**Formats followed, no code copied.** [`src/interop/anthropic.ts`](src/interop/anthropic.ts) and
[`src/reporting/anthropic-export.ts`](src/reporting/anthropic-export.ts) read and write the file
formats that skill-creator uses (`evals/evals.json`, the trigger eval set, `grading.json`,
`timing.json`, `eval_metadata.json`, `benchmark.json`), so that suites and benchmarks can be
moved between the two tools. The rest of skillforge was written for the GitHub Copilot SDK and
uses skill-creator only as a description of features.

## Dependencies

No dependency is bundled. npm installs each one separately, under its own license:

| Package | License | Notes |
| --- | --- | --- |
| `@github/copilot-sdk` | MIT | Its platform package (for example `@github/copilot-sdk-win32-x64`) ships the Copilot runtime, with license files of its own. |
| `ajv` | MIT | Depends on `fast-uri` (BSD-3-Clause) and other MIT packages. |
| `yaml` | ISC | |
| `zod` | MIT | |

The development dependencies (`typescript` and `@typescript/*` under Apache-2.0, `@biomejs/biome`
under MIT or Apache-2.0, and `vitest`, `jsdom`, `marked` and `@types/node` under MIT) are used only
to build, lint and test. They are not part of a release.
