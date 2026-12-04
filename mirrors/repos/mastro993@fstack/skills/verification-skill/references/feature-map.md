# Feature map

The feature map lives in the verification skill's `features/` folder: a `README.md` index and one file per user-facing feature. It is the repo's maintained source for verification, so a proof that drives one convenient entry point stays incomplete while the map lists others.

## The README

The index carries what every journey shares, then lists the features:

- **Baseline preconditions**: the fake world every journey starts from: the address, the run's own storage, the synthetic seed data, the stand-ins for outside services, what Doctor must report, and that only instances this run started get driven.
- **Driving conventions**: every journey starts from the baseline; stable handles; commands taken literally; which harness command drives which surface; seed data restored after a change, evidence kept.
- **Proof and skip reporting**: what each kind of evidence holds (a UI: an accessibility snapshot and a screenshot with the app visible; a CLI: the command, stdout, stderr, and exit code; a stored change: a second, read-only view of the stored value), with the feature ID and entry point recorded beside every artifact. An entry point the run couldn't reach is reported as unreachable, with the attempted command and the unmet precondition, apart from the entry points it verified.
- **Features**: one line per feature file, linking it and saying what it covers.

## Feature files

Each opens with an H1 title and one paragraph on what the user sees, then exactly four H2s in this order:

1. `Sub-features`: short IDs, one line each.
2. `How to get to it (user POV)`: every entry point a user has.
3. `Driving it with <harness>`: opens with `Preconditions:`, then labeled bullets pairing each user action with its exact command and observable result.
4. `Gotchas`: traps that waste a run or invalidate its proof.

Write user paths, stable handles, required state, commands, and observable proof; implementation details stay in the source.

A journey stays as demanding as the feature it proves. When the seed data lacks a precondition a journey needs, the journey reports a failure and the reason goes in that feature's `Gotchas`.

## Example

One feature file for a made-up terminal app, Burrow, a bookmark manager with a TUI and a CLI, driven through the verification skill's helper `scripts/drive.sh`:

````markdown
# Tag a bookmark

Tagging lets a user attach a tag to a saved bookmark from the TUI or the CLI, then narrow the list to that tag.

## Sub-features

- `tag-add` adds a tag to the selected bookmark.
- `tag-filter` narrows the list to bookmarks carrying a tag.
- `tag-remove` removes a tag and keeps the bookmark.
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
- **Filter.** Press `#` and type `reading`. Run `scripts/drive.sh tui keys "#" "reading" Enter`. The status line reads `1 of 3 bookmarks` and only `Field guide to moss` is listed.
- **Remove the tag.** Clear the filter, select the row, press `T`. Run `scripts/drive.sh tui keys Escape "/moss" Enter T`. The row loses `#reading` and the status line still reads `3 bookmarks`.
- **CLI entry.** Run `scripts/drive.sh cli -- burrow tag b2 reading --json`. Exit code `0`, and stdout lists `reading` among the tags of `b2`.
- **Proof.** Filter by `reading` again and capture the screen: `scripts/drive.sh tui keys "#" "reading" Enter` and `scripts/drive.sh tui capture artifacts/tag/filtered.txt`. Read the stored tags from a second view: `scripts/drive.sh cli -- burrow show b2 --json --out artifacts/tag/b2.json`. Both show `reading` on `Field guide to moss`.

## Gotchas

- With the filter prompt open, `t` types the letter instead of adding a tag.
- Tags are stored in lowercase: assert `reading`, whatever case was typed.
- The TUI redraws after a short delay; wait for the status line instead of sleeping a fixed time.
- `burrow tag` exits `0` when the tag already exists; check the stored tags, beyond the exit code.
````
