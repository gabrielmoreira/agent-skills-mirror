# Run

Last verified: 2026-12-05

Start here to download Skillforge v1.0.0, set it up on Windows, and create your first Copilot skill. A skill is a reusable set of instructions in a folder with a `SKILL.md` file. Skillforge can draft that folder and help you test it before you install it for Copilot to use.

The [website](https://angelosp.github.io/skill-forge/) introduces the tool and its measured results. Upgrades, rollback and release packaging are in [DEPLOY.md](DEPLOY.md).

## Prerequisites

- **Windows.** It is the only platform tested live; others are untested.
- **[Node.js 26](https://nodejs.org/en/download)** is recommended and includes npm. The supported range is `^22.18.0 || ^24.0.0 || >=26.0.0`, per [package.json](../tools/copilot-skill-creator/package.json). CI checks Node 22, 24 and 26; live runs used Node 26.
- **PowerShell**, for the chat helper's launcher and the installer.
- **[GitHub CLI](https://cli.github.com/)**, signed in with `gh auth login` using an account with **GitHub Copilot access**. Signing in alone does not grant Copilot access. Token-based alternatives are in [Settings](#settings).
- **[VS Code](https://code.visualstudio.com/)** with Copilot chat available and signed in, for the recommended chat workflow. You can also use the command line without VS Code.
- **Git is optional**, needed only if you choose to clone instead of downloading the source ZIP.

Open a new terminal after installing prerequisites so it picks up changes to `PATH`. No Docker, WSL, Python, Claude installation or Anthropic account is needed.

## Set up

### 1. Download and extract the source

Download the [v1.0.0 source ZIP](https://github.com/AngelosP/skill-forge/archive/refs/tags/v1.0.0.zip) from the [v1.0.0 release](https://github.com/AngelosP/skill-forge/releases/tag/v1.0.0). Use **Extract All**, choose a location you will keep, and open PowerShell in the extracted root, usually `skill-forge-1.0.0`. You should see `README.md`, `install.ps1` and a `tools` folder there.

If you prefer Git, this gets the same tagged source instead:

```powershell
git clone --branch v1.0.0 --depth 1 https://github.com/AngelosP/skill-forge.git
Set-Location .\skill-forge
```

Run the second command only after the clone succeeds.

### 2. Prepare the tool

There is **no `package.json` at the repository root**. From that root, run these commands one at a time, stopping if any fails:

```powershell
Set-Location .\tools\copilot-skill-creator
npm ci --ignore-scripts
npm run skillforge -- doctor
[Environment]::SetEnvironmentVariable('SKILLFORGE_ROOT', (Get-Location).Path, 'User')
```

`doctor` checks Node, the SDK, sign-in, the default model and session isolation. It sends no prompt and costs no premium requests. Resolve failures before continuing; its [reference](../tools/copilot-skill-creator/docs/cli.md#skillforge-doctor) explains the checks. Skipping dependency install scripts is intentional: the tool uses the SDK's stdio transport, not the native transport that needs `koffi`'s install script.

**Keep this source folder.** `SKILLFORGE_ROOT` must name its `tools\copilot-skill-creator` directory, with source and dependencies intact. The chat helper does not embed the tool. An extracted compiled `.tgz` package has no `src` folder and is not a valid substitute for this setting. If you move the source later, update the variable and restart VS Code and your terminal.

### 3. Install the chat helper

From the same tool folder, preview what will be copied:

```powershell
..\..\install.ps1 -WhatIf
```

The installer copies `copilot-skill-creator` into your Copilot home's skills folder: normally `$HOME\.copilot\skills\copilot-skill-creator`, or under `COPILOT_HOME` if you set it. **Files with the same names are overwritten; nothing is deleted.** When you approve that copy, run:

```powershell
..\..\install.ps1
```

This installs the helper that drives Skillforge, not the skill you are about to create. If PowerShell blocks the script, follow your organization's approved script policy or contact its administrator; do not bypass managed controls. Installation options and rollback are in [DEPLOY.md](DEPLOY.md#install-the-chat-skill).

Restart VS Code and your terminal so they see `SKILLFORGE_ROOT`. Then **open your actual target project in VS Code**, not the Skillforge source folder.

## Create your first skill

### Recommended: use Copilot chat

In your target project's Copilot chat, paste:

```text
Use copilot-skill-creator to create a skill named meeting-actions in .skillforge\drafts\meeting-actions in this project. Turn meeting notes into action-items.md: one checklist item per action, with its owner and due date. Include only actions supported by the notes. Mark missing owners or dates as Not specified; do not invent information.

Use claude-sonnet-5.5 to author the skill. Preview every paid command, show its maximum session count, and wait for my approval of that command. Show me the draft and its assumptions, then help me review and test it. Ask again before installing it in this project.
```

Copilot should load the `copilot-skill-creator` helper. It checks the setup, previews the creation command for free, and asks before running it. Each approval covers one paid command, not all later testing or improvement. The helper's ask-first rule is an instruction to Copilot, not a code-enforced spending lock.

The prompt deliberately selects `claude-sonnet-5.5`, the author model in the [latest study](../tests/benchmarks/creator-comparison/look-alikes-results-20261205/RESULTS.md). The tool's cheaper default remains `claude-haiku-4.5`. The study used `claude-haiku-5.5` to test both creators' skills. This example is not a rerun of that study, and choosing a model does not promise the same result or price.

### Alternative: preview creation from the CLI

From the source's `tools\copilot-skill-creator` folder:

```powershell
npm run skillforge -- create 'Turn meeting notes into action-items.md: one checklist item per action, with its owner and due date. Include only actions supported by the notes. Mark missing owners or dates as Not specified; do not invent information.' --out .\.skillforge\drafts\meeting-actions --no-interview --model claude-sonnet-5.5 --dry-run
```

This is **free**: it previews at most **3 model sessions** (one draft and up to two repairs), sends no prompt, and writes no draft. `--no-interview` avoids a paid interview session. After you approve the plan and spending, run the same command without `--dry-run` to create the skill. The destination must be new or empty. A successful run prints the draft's location and its assumptions; a preview alone does not create `SKILL.md`.

In chat the draft is under your target project; in this CLI example it is under the tool folder. Either is a **draft**, not an installed skill. The new skill would produce `action-items.md` when you later use it on meeting notes; creating the skill does not process your notes yet.

## Review, test, then install

1. **Read the draft and its assumptions.** Make sure `SKILL.md` asks for the output you want and does not invent owners, dates or actions.
2. **Review the tests before trusting a score.** Ask Copilot to generate tests, preview that command and approve it separately. Include notes with missing owners or dates, and a look-alike request that wants only a meeting summary. The tests are model-written too.
3. **Check two things separately.** Does Copilot choose the skill for the right requests? Does it produce the right file? Preview and approve each test command. Open the resulting `review.html`, inspect the outputs, and revise or retest if needed. A syntax-valid draft is not proof that it works.
4. **Choose where it belongs.** Ask for an installation preview into your actual project, or explicitly choose a personal install. Approve the copy only after reviewing it, then start a new chat session.

For a CLI-created draft, replace `C:\Projects\my-project` below with the full path to your target project. From the same tool folder, this **only previews** a project install:

```powershell
npm run skillforge -- install .\.skillforge\drafts\meeting-actions --project 'C:\Projects\my-project'
```

Or, if you want it available in every project, preview a personal install instead:

```powershell
npm run skillforge -- install .\.skillforge\drafts\meeting-actions --scope personal
```

The project destination is `<your-project>\.github\skills\meeting-actions`; the personal destination is `$HOME\.copilot\skills\meeting-actions`. Only after approving the preview, add `--apply` to the chosen command. An existing different version needs explicit `--replace` and is archived first. Installation starts no model sessions, but it writes into a real skills folder.

**Do not rely on the default project location.** Without `--project`, installation chooses the nearest `.git` folder, or the current folder if none is found. From a clone that can be the Skillforge repository; from a ZIP it can be `tools\copilot-skill-creator`. Neither is necessarily your target project.

Outside this repository, `.skillforge\` is not automatically git-ignored. Add `.skillforge/` to your project's `.gitignore`; its records can contain prompts, outputs and local paths. Review records before sharing them. More: [cost and safety](../tools/copilot-skill-creator/README.md#cost-and-safety).

## Run the CLI

From the source's `tools\copilot-skill-creator` folder:

```powershell
npm run skillforge -- <command> [options]
```

Keep the `--`: without it, npm takes the options as its own. The commands are in [cli.md](../tools/copilot-skill-creator/docs/cli.md). If you use the compiled release package instead, follow [DEPLOY.md](DEPLOY.md#release-the-cli); it is a different setup from the source-based chat helper above.

**Cost:** commands that start AI sessions use Copilot premium requests. Preview with `--dry-run`; use `--max-runs` where supported to cap tests and improvement loops. The CLI runs what you tell it to and does not ask for spending approval. `--help`, creation previews and install previews do not create or evaluate a skill.

## Settings

The code reads no `.env` file. These environment variables are optional:

| Variable | What it does | Read by |
| --- | --- | --- |
| `SKILLFORGE_ROOT` | Where the chat skill's launcher finds the tool: the `tools/copilot-skill-creator` folder of a checkout. If it is set but wrong, the launcher stops; it doesn't look elsewhere. Unset, the launcher looks for the tool relative to its own folder, which works when it runs from a checkout, then for a `skillforge` command on `PATH`. | [skillforge.ps1](../skills/copilot-skill-creator/scripts/skillforge.ps1) |
| `COPILOT_HOME` | The Copilot home that `install.ps1` copies the skill into. Default: `$HOME\.copilot`. | [install.ps1](../install.ps1) |
| `SKILLFORGE_GITHUB_TOKEN`, `COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN` | A GitHub token for Copilot. The first one set wins, in this order. With none set, the runtime uses your GitHub CLI login. Never write a token into a file in this repo. | [cli.md](../tools/copilot-skill-creator/docs/cli.md#environment-variables) |
| `SKILLFORGE_EXTRA_PATH` | Extra folders to add to `PATH` for the Copilot runtime. The GitHub CLI's usual Windows folders are added automatically. | `src/runtime/isolation/env.ts` |
| `SKILLFORGE_LIVE` | Turns on the live tests in `tests/sdk-smoke`. `npm run test:live` sets it for you. | Set by `vitest.live.config.ts`; read by `tests/sdk-smoke/support.ts` |

The Copilot runtime gets only an allow-listed set of environment variables, and your token variables are not among them. If one is set, Skillforge gives the token to the Copilot SDK, which passes it to the runtime as `COPILOT_SDK_AUTH_TOKEN` so it can sign in. See [security.md](../tools/copilot-skill-creator/docs/security.md#the-model-is-policed-not-sandboxed).

## Test

From `tools/copilot-skill-creator`:

| What | Command |
| --- | --- |
| All offline tests | `npm test` |
| One test file | `npx vitest run tests/unit/<name>.test.ts` |
| Type check | `npm run typecheck` |
| Lint and format check | `npm run lint` (`npm run format` rewrites files) |
| Everything CI checks | `npm ci --ignore-scripts`, `npm run check`, `npm run build`, then `node dist/cli/index.js --version` |

The offline tests use no network and no credentials.

**Live tests spend premium requests.** Run them only by hand and on purpose: `npm run test:live`. One file costs nothing: `npm run test:live -- tests/sdk-smoke/compat.test.ts`. What each live test costs: [The live tests](../tools/copilot-skill-creator/docs/development.md#the-live-tests).

The benchmark tooling has its own offline tests. Run them from the repository root:

```powershell
node --test tests/benchmarks
```

They take a few minutes. Running a study costs money; see [BENCHMARKS.md](BENCHMARKS.md#reproducing).

The VS Code end-to-end check is a manual procedure: [vscode-smoke-test.md](../tools/copilot-skill-creator/docs/vscode-smoke-test.md).

## Troubleshooting

| Problem | Fix |
| --- | --- |
| npm can't find `package.json` | You are at the repository root. Run npm from `tools/copilot-skill-creator`. |
| Options are ignored or npm complains about them | Put `--` between `npm run skillforge` and the command. |
| Text with double quotes or blank lines arrives mangled | Windows PowerShell 5.1 passes such arguments wrongly to programs. The chat skill's launcher corrects for this. When you run Node or npm yourself, use single quotes and put long text in a file. See [PowerShell](../tools/copilot-skill-creator/docs/windows.md#powershell). |
| Captured output shows `├⌐` or similar | PowerShell 5.1 decoded UTF-8 with the console code page. See [PowerShell](../tools/copilot-skill-creator/docs/windows.md#powershell). |
| The chat helper cannot find the tool | Point `SKILLFORGE_ROOT` at the source's `tools\copilot-skill-creator` folder, not an extracted `.tgz`; run `npm ci --ignore-scripts` there and restart VS Code and the terminal. |
| PowerShell blocks the installer or launcher | Follow your organization's approved script policy. Do not bypass managed controls; the [CLI alternative](#alternative-preview-creation-from-the-cli) does not require installing the chat helper. |
| `doctor` reports no sign-in or the selected model is unavailable | Run `gh auth login` with an account that has Copilot access. Check a specific model with `npm run skillforge -- doctor --model claude-sonnet-5.5`; it sends no prompt. Resolve access or policy restrictions before creating a skill. |
| The first command ran, but there is no draft | A `--dry-run` only previews. Creation requires a separately approved run without that flag. |
| The skill was installed into the Skillforge folder | Preview again with an explicit `--project <your-project-folder>` or `--scope personal`. Review the old destination before removing anything. |
| Copilot does not see a newly installed skill | Start a new chat session in the target project. For the helper, also restart VS Code after setting `SKILLFORGE_ROOT`. |

More: [Windows troubleshooting](../tools/copilot-skill-creator/docs/windows.md#troubleshooting) and [CLI troubleshooting](../tools/copilot-skill-creator/docs/cli.md#troubleshooting).
