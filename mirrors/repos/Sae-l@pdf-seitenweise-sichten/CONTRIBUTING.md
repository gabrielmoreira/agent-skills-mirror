# Contributing

Thank you for reproducible bug reports and small, focused improvements.

## Reporting a bug

Open an [issue](https://github.com/Sae-l/pagecite/issues/new) with:

- the release or commit used;
- operating system, Python version and the command you ran;
- expected and actual result, plus the relevant error message;
- if possible, a small sample file you made yourself.

Do not publish confidential documents, credentials or other people's teaching material. For wrong formulas, name the PDF page and the extraction difference you observed; keep technical errors and subject-matter review apart.

## Preparing a change

Keep the existing Python patterns and output formats. Cover new non-trivial logic with a small, meaningful regression test. Preserve original files, manual evidence and existing working copies. Do not add a new runtime dependency for a few lines of helper code.

For development, use the full repository on your own branch. Keep commit titles short and concrete, for example `fix: reject missing rendered images` or `docs: clarify project installation`.

## Checking locally

After installing the dependencies in the repository:

```sh
python -m pip install -r scripts/requirements.txt reportlab
python scripts/selbsttest.py
python scripts/plattformtest.py
python Obsidian-Plan/Pruefung/vault_pruefen.py
```

Report blocked local platform tests explicitly as skipped. Do not bypass security policies; the required CI must run all platform cases without skips. A technical check does not confirm mathematical correctness or full agent compatibility.

After changes to `SKILL.md`, `scripts/`, `references/` or `ARCHIVE.json`, regenerate the plugin package with `python scripts/plugin_paket.py`. Then run `python scripts/pruefsummen.py --fix`; it renews `SHA256SUMS` and `skill_sha256` in `ARCHIVE.json`. For intentional vault changes, renew its manifest with `vault_pruefen.py --write`. Checksums document the state; they do not replace the review.

The pull request describes the problem, the resulting behaviour, the checks you ran and open limits. The required Windows/Linux checks must pass before the merge. Details of the release process are in the [repository configuration](docs/repository-konfiguration.md).
