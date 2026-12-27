# Feature map

A `README.md` index and one file per user-facing feature, in the verification skill's `features/` folder.

## The README

- **Baseline preconditions**: the fake world every journey starts from: the address, the run's own storage, the seed data, the stand-ins for outside services, what Doctor must report, and that only instances this run started get driven.
- **Driving conventions**: every journey starts from the baseline; stable handles; commands taken literally; which harness command drives which surface; seed data restored after a change, evidence kept.
- **Proof and skip reporting**: what each kind of evidence holds (a UI: an accessibility snapshot and a screenshot with the app visible; a CLI: the command, stdout, stderr, and exit code; a stored change: a second, read-only view of the value), with the feature ID and entry point beside every artifact. An entry point the run couldn't reach is reported apart, with the attempted command and the unmet precondition.
- **Features**: one line per feature file, linking it and saying what it covers.

## Feature files

An H1 title and one paragraph on what the user sees, then exactly four H2s in this order:

1. `Sub-features`: short IDs, one line each.
2. `How to get to it (user POV)`: every entry point a user has.
3. `Driving it with <harness>`: opens with `Preconditions:`, then labeled bullets pairing each user action with its exact command and observable result.
4. `Gotchas`: traps that waste a run or invalidate its proof.

Leave out implementation details. When the seed data lacks a precondition a journey needs, the journey reports a failure and the reason goes in `Gotchas`.

## Example

For Burrow, a made-up bookmark manager with a TUI and a CLI, driven through the helper `scripts/drive.sh`:

````markdown
# Tag a bookmark

Tagging lets a user attach a tag to a saved bookmark from the TUI or the CLI, then narrow the list to that tag.

## Sub-features

- `tag-add` adds a tag to the selected bookmark.
- `tag-filter` narrows the list to bookmarks carrying a tag.
- `tag-cli` adds a tag from the terminal.

## How to get to it (user POV)

- In the TUI, select a bookmark and press `t`.
- In the TUI, press `#` and type a tag name.
- Run `burrow tag <bookmark-id> <tag>` in a terminal.

## Driving it with drive.sh

Preconditions:

- `scripts/drive.sh doctor` reports the expected build and this run's `BURROW_HOME`.
- The seed data holds `Field guide to moss` (ID `b2`) with no tags, among 3 bookmarks.

- **Open the TUI.** Run `scripts/drive.sh tui start` and `scripts/drive.sh tui wait "3 bookmarks"`. The status line reads `3 bookmarks`.
- **Add a tag.** Select the moss bookmark, press `t`, type `reading`. Run `scripts/drive.sh tui keys "/moss" Enter t "reading" Enter`. The row shows `#reading`.
- **CLI entry.** Run `scripts/drive.sh cli -- burrow tag b2 reading --json`. Exit code `0`, and stdout lists `reading` among the tags of `b2`.
- **Proof.** Press `#`, filter by `reading`, and capture the screen: `scripts/drive.sh tui keys "#" "reading" Enter` and `scripts/drive.sh tui capture artifacts/tag/filtered.txt`. Read the stored tags from a second view: `scripts/drive.sh cli -- burrow show b2 --json --out artifacts/tag/b2.json`. Both show `reading` on `Field guide to moss`.

## Gotchas

- With the filter prompt open, `t` types the letter instead of adding a tag.
- Tags are stored in lowercase: assert `reading`, whatever case was typed.
- `burrow tag` exits `0` when the tag already exists; check the stored tags, beyond the exit code.
````
