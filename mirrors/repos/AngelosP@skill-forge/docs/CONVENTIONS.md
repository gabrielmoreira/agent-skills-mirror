# Conventions

Last verified: 2026-11-29

Patterns to follow and pitfalls to avoid when changing this repository. How to set up and run the tests: [RUN.md](RUN.md).

## Code

The CLI is TypeScript that Node runs directly from source.

| Area | Rule | Set in |
| --- | --- | --- |
| Formatting | 2-space indent, 100-character lines, LF, double quotes, sorted imports. `npm run format` applies it; `npm run lint` checks it. Biome skips Markdown. | [biome.json](../tools/copilot-skill-creator/biome.json) |
| Linting | Biome's recommended rules. | [biome.json](../tools/copilot-skill-creator/biome.json) |
| Types | `strict`, with `noUncheckedIndexedAccess`, `noImplicitOverride` and `noFallthroughCasesInSwitch`. | [tsconfig.json](../tools/copilot-skill-creator/tsconfig.json) |
| Syntax Node can run | `erasableSyntaxOnly`: no enums, namespaces or constructor parameter properties. `verbatimModuleSyntax`: use `import type` for types. Relative imports end in `.ts`. | [tsconfig.json](../tools/copilot-skill-creator/tsconfig.json) |

## Shared pieces to reuse

The CLI's code rules are in [Rules the code keeps](../tools/copilot-skill-creator/docs/architecture.md#rules-the-code-keeps). In short:

- Reach the Copilot SDK only through `sdk-port.ts`. Tests use a fake in its place.
- Reach the file system through `fs-safe.ts` and `paths.ts`. They refuse links and paths that leave their folder.
- Map every failure to an exit code in `errors.ts`. The seven codes never change.
- Treat AI output as data: validate it, limit it and escape it.

Step-by-step guides:

- To add a command, follow [Adding a command](../tools/copilot-skill-creator/docs/development.md#adding-a-command). Every command that starts AI sessions needs `--dry-run`. If its session count can grow, it also needs `--max-runs`.
- To change a prompt, follow [Changing a prompt](../tools/copilot-skill-creator/docs/development.md#changing-a-prompt). The offline tests check each prompt's placeholders and some required wording, such as the no-shell rule and relative paths. They don't check how well a prompt steers the AI. A wording change that affects what the AI does needs a live run, and you should ask before spending premium requests on one.

## Line endings

| Files | Endings | Why |
| --- | --- | --- |
| `tools/copilot-skill-creator/**` | LF everywhere, whatever your git settings | [package .gitattributes](../tools/copilot-skill-creator/.gitattributes) keeps formatting checks and hashes stable. |
| `tests/benchmarks/creator-comparison/**` and `tools/copilot-skill-creator/tests/fixtures/runs/**` | Exactly as recorded; git never converts them | [Decision 0004](decisions/0004-byte-exact-benchmark-records.md) |
| `tests/benchmarks/creator-validation/` | Fixed: CRLF for `.mjs` and `.md`, LF for `.json` | [Decision 0004](decisions/0004-byte-exact-benchmark-records.md) |
| `*.sh` anywhere | LF | [Root .gitattributes](../.gitattributes) |
| Other root files, including these docs | Git's default: LF in git, CRLF in a Windows checkout with `core.autocrlf=true` | No rule set |

## Docs

- Change docs in the same commit as the code they describe.
- The tool's docs in `tools/copilot-skill-creator/docs/` ship inside the package. They are for people using the CLI. This folder, `docs/`, is for people changing the repository.
- State only what was checked, and say how it was checked. Write "not tested" or "only tested on …" rather than guessing.
- The files under `tests/benchmarks/` are study records, not docs. Leave them as they are.

## Commits

- The subject is a short, imperative sentence with no prefix. Examples: "Tighten first-draft skill description guidance" and "Fix harness halts and launcher quoting; add delivery and trigger studies".
- The body says why, and gives the evidence, such as test counts or study results.
- Commits written with Copilot end with a `Co-authored-by: Copilot` trailer.

## Pitfalls

- **Windows PowerShell 5.1 mangles arguments** that contain double quotes, backslashes or blank lines. Test launcher changes with arguments like those. See [PowerShell](../tools/copilot-skill-creator/docs/windows.md#powershell).
- **Commands read `ctx`, not `process`.** They take their environment, folders and output from the context passed to them, so tests can replace each one.
- **Live tests and AI sessions cost money.** Use `--dry-run` and the offline tests first, and run live tests only on purpose.
- **Historical pins point at `AngelosP/my-copilot-config`.** Old studies record commits and paths from that repository. Don't rewrite them; see [decision 0003](decisions/0003-own-repository-keeping-the-layout.md).
- **A sealed study stops for good** if its inputs change or a `stop.json` appears. Don't edit a study's folder, its runner or the tool while it runs. See [BENCHMARKS.md](BENCHMARKS.md#records-and-integrity).
