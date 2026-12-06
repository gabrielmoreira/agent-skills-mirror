# Contributing

Last updated: 2026-12-05

Skillforge has one maintainer, [@AngelosP](https://github.com/AngelosP).

## Branches and pull requests

- Work lands on `main`. Keep the history linear and do not rewrite published history.
- [CLI CI](.github/workflows/copilot-skill-creator.yml) runs the offline package checks on pushes to `main` and on pull requests that touch `tools/copilot-skill-creator/` or that workflow.
- [Pages CI](.github/workflows/pages.yml) separately checks changes to `site/`, `tests/site/` or its workflow, using Node 26 without installing dependencies. Pull requests and private-repository runs check only; deployment requires public `main`.
- Changes to the chat skill, the installer or the benchmarks get no CI, so check them yourself.

## Before you commit

1. From `tools/copilot-skill-creator`, run what CI runs: `npm ci --ignore-scripts`, `npm run check`, `npm run build`, then `node dist/cli/index.js --version`.
2. If you changed anything under `tests/benchmarks/`, run `node --test tests/benchmarks` from the repository root. One failure is expected; see [the known failure](docs/BENCHMARKS.md#offline-checks-free).
3. If you changed the site, its tests or the Pages workflow, run `node --test tests\site` from the repository root. Preview the page and check keyboard navigation and a narrow viewport; the link checks do not establish accessibility. See [local preview and deployment](docs/DEPLOY.md#check-and-preview-locally).
4. Run a live test only when the change needs one, such as a prompt change that affects what the AI does. Live tests spend premium requests, so ask the maintainer first. See [RUN.md](docs/RUN.md#test).
5. Update the docs in the same commit:
   - the doc that describes what you changed;
   - [CHANGELOG.md](CHANGELOG.md) under `Unreleased`, for anything users would notice;
   - the docs table in [README.md](README.md), if you add or remove a doc.

Commit message style: [CONVENTIONS.md](docs/CONVENTIONS.md#commits).

## Benchmarks

- Never edit a recorded study. Put new evidence in a new study folder.
- Don't change the tool or a study's inputs while a sealed study runs.
- Ask the maintainer before starting a study that spends money.

The details: [BENCHMARKS.md](docs/BENCHMARKS.md#records-and-integrity).

## Security problems

Use [GitHub private vulnerability reporting](https://github.com/AngelosP/skill-forge/security/advisories/new), not a public issue. See [SECURITY.md](SECURITY.md) for what to include and the tool's [security boundaries](tools/copilot-skill-creator/docs/security.md).
