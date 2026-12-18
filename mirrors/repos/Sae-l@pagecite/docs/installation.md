# Installation and updates

[Home](../README.md) · [Usage examples](../references/gezielte-nutzung.md)

## Which route fits?

| Goal | Recommended start |
| --- | --- |
| As a plugin in Claude Code or Codex | Add this repository's [plugin marketplace](#plugin-marketplace) |
| Use the tool without an agent | Clone the repository, install the Python dependencies, use the CLI |
| Use the skill in one project | Create portable project copies with `install_projekt.py` |
| Download a fixed version without Git | Unpack the skill ZIP from [release v2.0.0](https://github.com/Sae-l/pagecite/releases/tag/v2.0.0) |
| Use one clone for several local agents | Set up global links from the full repository |
| Use GitHub Copilot cloud | Provide the skill files and suitable sources in the target repository |

## Requirements

Python 3.12 or newer; for the clone also Git. The required packages are in `scripts/requirements.txt`: `pypdfium2` and `Pillow`. An existing Python virtual environment can be used. `reportlab` is only needed for tests.

```sh
git clone --branch v2.0.0 --depth 1 https://github.com/Sae-l/pagecite.git
cd pagecite
python -m pip install -r scripts/requirements.txt
```

On macOS/Linux use `python3` if needed. The CLI calls are in the [quick start](../README.md#quick-start).

## Plugin marketplace

The repository is itself a marketplace (`sae-l-skills`) with the plugin `pagecite`. Python and `scripts/requirements.txt` must be available where the agent runs commands.

| Agent | Commands |
| --- | --- |
| Claude Code | `/plugin marketplace add Sae-l/pagecite`, then `/plugin install pagecite@sae-l-skills`. Invoke: `/pagecite:pagecite` |
| Codex CLI / app | `codex plugin marketplace add Sae-l/pagecite`, then `codex plugin add pagecite@sae-l-skills`, then a new session |
| Cursor, VS Code/Copilot | no shared plugin marketplace; use the [portable project installation](#portable-project-installation). Cursor reads `.agents/skills/`, VS Code also `.claude/skills/` |

The plugin content is in `plugins/pagecite/`. It is generated with `python scripts/plugin_paket.py` from `SKILL.md`, `scripts/` and `references/` and never edited by hand. Users get updates with a new version in `ARCHIVE.json` (`/plugin update` or `codex plugin marketplace upgrade`). ChatGPT in the browser and claude.ai have no access to local drives. There the plugin only helps with uploaded files and a Python environment with `pypdfium2`.

Tested on 2026-10-29 with Claude Code 2.1.300 and Codex CLI 0.163.0, each in empty configuration folders: `claude plugin validate --strict` passed, installation succeeded, `sichtung.py` runs from the plugin cache. Installing directly from GitHub also succeeded.

**Windows: `Filename too long`.** If adding the marketplace stops with `fatal: cannot create directory … Filename too long`, the path is longer than the Windows limit of 260 characters. This affects long user names or OneDrive profiles, because paths in the repository have up to 93 characters. Fix: `git config --global core.longpaths true`, then repeat the command.

## Portable project installation

```sh
python scripts/install_projekt.py "../My-Project"
```

The target project must already exist. The installer creates two complete copies:

- `.agents/skills/pagecite/`
- `.claude/skills/pagecite/`

They contain the instructions, scripts, references, licence and version record. Existing targets cause an abort. A `git pull` in the original clone does not update such copies.

Activate the skill in the agent. Codex uses `$pagecite`, Claude Code `/pagecite`. More paths and activation routes, and the separate test record, are in [Plattformen und Installation](../Obsidian-Plan/31%20Plattformen%20und%20Installation.md) (German planning notes). Providing the files alone is not a full agent acceptance test.

## Using the ZIP

Download the skill ZIP and `SHA256SUMS` from the same release page and compare the ZIP hash, for example with PowerShell:

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\pagecite-v2.0.0.zip
```

After unpacking, install the Python dependencies in the contained skill folder and run `scripts/install_projekt.py` if needed. The ZIP contains `SKILL.md`, `LICENSE`, `ARCHIVE.json`, `scripts/` and `references/`. The README, global installers and plan vault belong to the full repository, so run the full platform tests from the repository.

## Global links

From the full repository:

| System | Command |
| --- | --- |
| Windows | `powershell -File install.ps1` |
| macOS / Linux | `bash install.sh` |

The scripts link the clone into `.claude/skills/`, `.agents/skills/`, `.gemini/config/skills/` and `.gemini/antigravity-cli/skills/` in the user profile. Matching existing links are reused. Real copies or foreign links stay unchanged and lead to an error status.

If Windows blocks `.ps1`, use the portable Python project installation. Do not change the execution policy for this. Compare older copies under `.codex/skills/` separately so that an old version is not loaded by accident.

A clone checked out at `v2.0.0` stays at that version. If you deliberately use the development branch, linked installations update together with it; compare changes and test records first.

## GitHub Copilot cloud

Commit the generated skill files in the target repository and install the Python dependencies in its agent environment. Sources must be present and approved there; local drive paths and personal global links are not available in the cloud.

This repository contains a [GitHub entry point](../.github/skills/pagecite/SKILL.md) and [Copilot setup steps](../.github/workflows/copilot-setup-steps.yml). Extend the setup of other projects selectively, do not replace it. A setup run does not confirm a complete agent task or image access.

## Updating safely

1. Compare and back up the existing version, your own additions and review records.
2. Provide and check the new version separately. Existing copies are not overwritten automatically.
3. If PDF sources changed, extract into a new review folder:

```sh
python scripts/sichtung.py extract "../Material" "../Material_review_new" --alt "../Material_review"
```

Keep the old review, compare the results and adopt them only afterwards. Status and images are carried over only when the existing source checksum matches; working copies are not migrated automatically.
