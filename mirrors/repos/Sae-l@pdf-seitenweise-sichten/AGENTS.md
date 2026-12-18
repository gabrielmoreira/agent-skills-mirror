# Notes for AI agents

This repository contains the skill `pagecite`: review local PDFs economically through a page index and per-page Markdown files. The instructions for using it are only in [SKILL.md](SKILL.md).

## Installation for users

If a user asks you to set up the tool:

1. Check for Python 3.12 or newer (`python --version`, on macOS/Linux `python3`). If `pypdfium2` or `Pillow` is missing, ask the user and then run `python -m pip install -r scripts/requirements.txt` from the skill folder. Do not change system settings or execution policies.
2. Choose the matching route:
   - **Claude Code:** `/plugin install pagecite --marketplace Sae-l/pagecite`
   - **Codex:** `codex plugin marketplace add Sae-l/pagecite` and `codex plugin add pagecite@sae-l-skills`, then a new session
   - **Cursor, VS Code/Copilot or one specific project:** clone the repository, then `python scripts/install_projekt.py "<existing-project-folder>"`
   If Windows reports `Filename too long`, ask the user whether `git config --global core.longpaths true` may be set, then retry.
3. Check: `python <skill-folder>/scripts/sichtung.py --help` must list the commands `extract`, `check`, `search`, `read`, `render`, `save`.
4. First use: `extract <pdf-folder> <new-output-folder>`, then `search` and `read` as in SKILL.md. Never put the output folder inside the PDF folder and never overwrite it.

Details and limits (cloud without local drives, updates): [docs/installation.md](docs/installation.md).

## Working on the repository

- Checks as in CI (need `reportlab`):
  ```sh
  python -m pip install -r scripts/requirements.txt reportlab
  python scripts/selbsttest.py
  python scripts/plattformtest.py
  python Obsidian-Plan/Pruefung/vault_pruefen.py
  python scripts/plugin_paket.py --check
  python scripts/pruefsummen.py
  ```
- After changes to `SKILL.md`, `scripts/`, `references/` or `ARCHIVE.json`: `python scripts/plugin_paket.py`. `plugins/` is a generated copy and is never edited by hand.
- Then `python scripts/pruefsummen.py --fix`. The script renews `SHA256SUMS` and `skill_sha256` in `ARCHIVE.json`. Add new files to `SHA256SUMS` as a line first.
- `.gitattributes` sets `* -text`: keep every file's line endings unchanged (`CHANGELOG.md` has CRLF, the scripts have LF). Write control characters such as `U+FFFE` in source code as the escape `\ufffe`, never as the real character.
- Teaching material, course PDFs and generated reviews do not belong in the repository (see `.gitignore`); for tests, create synthetic PDFs with `reportlab`.
- Keep `README.de.md` (German) in line with `README.md` (English, entry point), including version numbers at releases.
- Add entries to `CHANGELOG.md` under "Unreleased"; keep commit titles short, e.g. `fix: …`, `feat: …`, `docs: …`. More in [CONTRIBUTING.md](CONTRIBUTING.md).
