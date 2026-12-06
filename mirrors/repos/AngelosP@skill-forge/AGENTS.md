# AGENTS.md

## Commands

Run these from `tools/copilot-skill-creator`. The repository root has no `package.json`.

| Task | Command |
| --- | --- |
| Install | `npm ci` |
| Run the CLI | `npm run skillforge -- <command> [options]` |
| One test | `npx vitest run tests/unit/<name>.test.ts` |
| All offline tests | `npm test` |
| Type check, lint, tests | `npm run check` (or `npm run typecheck`, `npm run lint`) |
| Format | `npm run format` |
| Build | `npm run build` |
| Live tests (cost money, ask first) | `npm run test:live` |
| Benchmark tooling tests (from the repo root) | `node --test tests/benchmarks` |
| Static site checks (from the repo root, Node 26) | `node --test tests\site` |

## Gotchas

- Commands that start AI sessions, and the live tests, spend Copilot premium requests. Preview with `--dry-run`; cap with `--max-runs`.
- Windows PowerShell 5.1 mangles native-program arguments that contain double quotes, and misreads captured UTF-8. Use single quotes, and put long text in files.
- CLI CI covers `tools/copilot-skill-creator/` and its workflow. Pages CI separately checks `site/`, `tests/site/` and `.github/workflows/pages.yml`; only public `main` deploys. The chat skill, `install.ps1` and `tests/benchmarks/` get no CI.
- Benchmark records must keep their exact bytes. Never reformat, re-save or normalize their line endings.
- A sealed head-to-head study stops for good if its inputs, its runner or the tool change, or a `stop.json` appears.
- Old study records pin commits and paths in `AngelosP/my-copilot-config`. Leave them as they are.
- `node --test tests/benchmarks` has one known failure, in the halted `look-alikes-followup-20261202/packets.test.mjs`. It is a frozen record, so don't fix it: [BENCHMARKS.md](docs/BENCHMARKS.md#offline-checks-free).

## Boundaries

- Never edit recorded study files, or `tools/copilot-skill-creator/tests/fixtures/runs/`: [decision 0004](docs/decisions/0004-byte-exact-benchmark-records.md).
- Ask first before:
  - live tests, or any command that starts AI sessions: [RUN.md](docs/RUN.md#test);
  - starting a study: [BENCHMARKS.md](docs/BENCHMARKS.md#reproducing);
  - writing to a real skills folder (`apply --apply`, `install --apply`, `install.ps1`): [DEPLOY.md](docs/DEPLOY.md).
- Before finishing, run `npm run check`. Run `node --test tests/benchmarks` too if you touched `tests/benchmarks/`: [CONTRIBUTING.md](CONTRIBUTING.md#before-you-commit).
- If you changed `site/`, `tests/site/` or `.github/workflows/pages.yml`, also run `node --test tests\site` from the repository root. These offline checks do not replace a browser or accessibility review.

## Docs

- Doc index: [README.md](README.md). Code patterns: [docs/CONVENTIONS.md](docs/CONVENTIONS.md).
- Update docs in the same change as the code.
- Keep the docs table in `README.md` in sync with the docs that exist.
- Add notable user-visible changes to `CHANGELOG.md` under `Unreleased`.
