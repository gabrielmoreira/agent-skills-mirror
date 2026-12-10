---
name: game-localization
description: Use for any task that touches a game's translations or player-facing text - adding a string, a key or a language, wiring text through tr() or a string table, sending strings to translators or merging their files, or when translated text shows raw keys or placeholders, garbled characters, crashes a format call, overflows its label or uses the wrong plural form. Checks Godot CSV and .po/.pot, Unity Localization CSV exports, Unreal .po exports and key + locale CSVs without the engine - placeholders that differ from the source ({0}, {name}, %s, %d), broken rich-text tags, translations much wider than the source, missing and fuzzy entries, duplicate or empty keys, unquoted commas that shift columns, non-UTF-8 files saved by Excel, Plural-Forms headers that are wrong for the language, .po files behind their .pot, Godot translations not registered in project.godot, and tr() keys no table defines.
license: MIT
compatibility: Python 3.10+, standard library only. No engine required.
metadata:
  author: gamedev-toolkit
  version: "0.1.0"
category: game-development
author: SDF-01
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Game localization

Translation bugs reach players because nobody reads every string in every language.
Most of them can be caught mechanically: a translator renamed `{name}` to `{nom}`, swapped
`%d` and `%s`, dropped a `[/b]`, or Excel saved the file in the wrong encoding.

## Run the checker

`${CLAUDE_SKILL_DIR}` is this skill's folder, where its scripts are. Run the commands from the
project folder as shown, without searching for the script. If the variable was not filled
in, use the base directory shown when the skill loaded.

```bash
python "${CLAUDE_SKILL_DIR}/scripts/loc_check.py" locale/                          # every .csv/.tsv/.po/.pot below
python "${CLAUDE_SKILL_DIR}/scripts/loc_check.py" locale/ui.csv locale/fr.po       # specific files
python "${CLAUDE_SKILL_DIR}/scripts/loc_check.py" . --code .                       # Godot: also check tr() keys in scripts
python "${CLAUDE_SKILL_DIR}/scripts/loc_check.py" locale/ --strict                 # release gate: missing/fuzzy = error
python "${CLAUDE_SKILL_DIR}/scripts/loc_check.py" locale/ --max-ratio 1.3          # tighter length-ratio limit (default 1.5, 0 = off)
python "${CLAUDE_SKILL_DIR}/scripts/loc_check.py" locale/ --json
```

Exit code `0` = no errors, `1` = errors, `2` = no translation files found. Folder scans skip
CSVs that aren't string tables (Godot `.import` with `importer="keep"`, or fewer than two
language columns). `--source fr` picks the source column when it isn't `en`.

| Code | Severity | Meaning |
| --- | --- | --- |
| `placeholder-mismatch` | error | `{x}` / `%s` / `%1$s` / `%(x)s` placeholders differ from the source. Missing ones lose data; unknown ones throw (`string.Format`) or print raw. Non-positional `%` placeholders must keep count, order and type |
| `malformed-row` | error | More cells than the header: a comma in unquoted text. Quote the cell |
| `duplicate-key`, `empty-key` | error | One of the duplicates is silently lost (`msgctxt` + `msgid` for PO) |
| `not-utf8` | error | Usually Excel's default "CSV" save. Re-save as "CSV UTF-8" |
| `bad-locale` | error | Godot CSV header that isn't a locale code (`English` instead of `en`). Prefix with `_` for a comment column |
| `plural-count` | error | Number of `msgstr[n]` differs from `nplurals` in the Plural-Forms header |
| `po-syntax` | error | Broken PO line. `msgfmt` and engines reject the file |
| `registered-file-missing` | error | `project.godot` lists a translation that doesn't exist |
| `missing-translation`, `fuzzy`, `outdated-po` | warning (error with `--strict`) | Coverage per locale. Godot skips fuzzy entries. `outdated-po`: run the `msgmerge` command in the message |
| `tag-mismatch` | warning | Rich-text tags differ: BBCode `[b]`, `<color=..>`, TextMesh Pro tags, UE rich text `<Style>..</>` |
| `whitespace-mismatch`, `key-whitespace` | warning | Leading/trailing spaces differ, or a key has spaces `tr()` won't match |
| `plural-forms-language` | warning | `nplurals` is wrong for the file's language, usually a header copied from another `.po` (Polish, Russian, Czech need 3 forms, Japanese 1, Arabic 6). Every string can look right and some numbers still get the wrong form. Use the header in the message, then add the missing `msgstr[n]` to every plural entry. CLDR's 3-form headers for French, Spanish, Italian, Portuguese and Catalan (an extra form for 1 000 000) are accepted |
| `not-registered` | warning | Godot only loads files listed in Project Settings > Localization > Translations |
| `unknown-key` | warning | `tr("KEY")` with no table entry (`--code`) |
| `length-ratio` | info | Translation's display width is over `--max-ratio` (default 1.5) times the source's: likely to overflow a button or label. Placeholders and tags are not counted, CJK and other full-width characters count 2 columns, sources under 12 columns are skipped, plural forms are compared with the longer of `msgid` / `msgid_plural` |
| `same-as-source`, `newline-mismatch`, `unused-keys`, `obsolete-entries` | info | Worth a look, often fine |

## Fixing findings

1. **Fix the translation, not the source**, unless the source string itself is wrong.
   Placeholders are code: copy them exactly, only move them inside the sentence. For `%`
   placeholders that must change order, switch both source and translations to positional
   (`%1$s`) or named (`{name}`) placeholders, and confirm the engine call supports them.
2. **Don't fill missing translations with machine translation silently.** Ask the user
   first. If they agree, mark the entries for review (`#, fuzzy` in PO, or a comment column
   in CSV) so a translator checks them. Fuzzy PO entries are ignored by Godot and `msgfmt`
   until the flag is removed.
3. Show coverage per locale (the header lines) when reporting, then the errors.
4. Re-run until it exits 0. Use `--strict` as the release check in CI.

## Engine notes

**Godot 4.** CSV: the first column holds the keys (case-sensitive), the top-left cell is
ignored, and every other header must be a locale code (`en`, `pt_BR`, `zh_Hans`) or start
with `_` (comment column). Godot 4.6+ also reads `?context` and `?plural` columns. Save as
UTF-8 without BOM, then add the generated `.translation` files (or `.po` files) under
Project Settings > Localization > Translations. Translate in code with `tr()`, `tr_n()`
(plurals) and a context argument (`tr("Shop", "Main Menu")`); in C# `Tr()` / `TrN()`.
`Label` and `Button` text that equals a key is translated automatically. For gettext,
generate the `.pot` from Project Settings > Localization > POT Generation, then
`msgmerge --update fr.po messages.pot` for each language.

**Unity (Localization package).** String Tables round-trip through CSV with the CSV
extension: a `Key` and/or `Id` column plus one column per locale named like `English(en)`,
with optional `... Comments` columns. Check the CSV after translators send it back, then
import with "CSV (Merge)" to keep existing entries. Smart Strings (`{count:plural:one|{} items}`)
are compared by their selector name (`{count}`).

**Unreal Engine.** Localization Dashboard: Gather Text, Export Text (one `.po` per culture
under `Content/Localization/<Target>/<culture>/`), translate, Import Text, Compile Text. Run
the checker on the exported `.po` files before importing. `msgctxt` is `Namespace,Key`;
`FText::Format` placeholders are `{0}` or `{Name}`. String Table CSVs (`Key,SourceString`)
hold only the source language, so the checker skips them.

## Rules for agents writing localizable code

1. **Never build sentences by concatenating translated pieces** (`tr("You have") + str(n) + tr("coins")`).
   Word order differs between languages. Use one string with placeholders.
2. Prefer **named placeholders** (`{player}`) over positional ones: translators can reorder them.
3. Plurals need the engine's plural API (`tr_n`, Smart Strings `plural`, FText `|plural(...)`),
   not `if n == 1`. Many languages have more than two forms.
4. Give ambiguous short strings a context (`"Close"` the verb vs the adjective).
5. Leave UI room for longer text (German and French often run 30% longer; `length-ratio` flags
   the outliers) and check that the font has the glyphs (CJK, Cyrillic, accents) before adding a language.
6. Keep text out of textures and out of code constants. New keys go into the table, then run
   the checker with `--code` to confirm every key exists.
