# Stage 4. Polish

One pass on the look, with a measured before and after. Heavy testing waits until it is done.

Done when the pass is committed and tagged `100x/polish-1`, it has a log row with counts, and the last `100x shots` run is at 0 broken.

When `polish.passes` is above 1, or `polish.judge` is true, read `references/polish-full.md` too (`100x config get polish.passes`). It has the theme of each pass and how a pass is judged. `polish.dudPasses` applies after a needs-work verdict.

## The pass

1. Shoot the before. `100x shots <url> --label pass-1-before --matrix standard` with `--steps` to reach the screens that matter. Open `contact-sheet.png`. The after shots in step 4 use the label `pass-1` and would overwrite this folder if it had the same name.
2. Decide. Write the list in `.100x/STATE.md`, in this order: `Broken things` from the shots, then structure, then what a stranger sees in the first minute. Both are below.
3. Implement. Replace, do not only remove. Removing clutter is good when it has no job, and removal alone leaves a page that is plain. Each thing you take out needs something stronger in its place.
4. Shoot again with `100x shots <url> --label pass-1 --matrix standard` and the same `--steps`. Open both contact sheets side by side. If the page got plainer, put the character back.
5. Log. `100x log polish "pass 1. <what changed>" "<why>" "shots broken 3 to 0, weak 11 to 4, from `100x shots` before and after" keep`.
6. Commit and tag `100x/polish-1`, using the Stage 0 prefix when set. Check `100x run show` before tagging. For example, `tagPrefix` of `100x/glow` means `100x/glow/polish-1` and the same prefix on each later pass. A title alone does not identify a run. Then `100x run set polishPasses 1`.
7. Boundary. Run `100x handoff check <the used tokens your app reports>` (never an estimate; no argument when the app gives none). If it says HANDOFF, follow `100x ref handoff` and end the turn.

No judge looks at this pass. The review in stage 6 sees the result. In a solo run the pass still ends with the written challenge of `100x ref solo`.

## What to fix

- **Structure.** Hierarchy, layout, spacing and type. One spacing scale, at most five type sizes, one source for color, radius and shadow. One clear primary action on every screen. Works at 1440, 768 and 390 wide.
- **The first minute.** Real assets in place of placeholders. Every state of the main screen looks designed: hover, focus, disabled, loading, empty and error. The moment from `project.md` answers every tap or click.
- **Copy.** `100x shots` saves every string the page showed in `.100x/shots/<label>/texts.txt`. Lint that file with `100x text lint <file> --profile ui`, fix what it flags in the source, and shoot again.

What you saw and did not fix goes in with `100x run push nextAsks "<ask>"`.

## Real art

Art assets are the owner's most repeated iteration. Treat placeholders as unfinished.

- If the `boneworks` skill is available, read it and use it for sprite sheets, tiles, textures, palettes, UI kits, effects and sound.
- Otherwise draw. Hand written SVG on a 24 or 32 unit grid, CSS shapes and gradients, canvas drawn procedurally with a seeded generator. Pick the palette first. Keep one style, flat or pixel or line, across every asset.
- Never use emoji for icons or art. Never ship a gray box where a picture belongs.
- Check every asset at 1x and 3x. Blur and stretch are findings.

## When there is no screen

A command line tool, an API or a library has no pixels to shoot. Work on the first run instead: command names, flags, defaults and the shape of the output, error messages that name the fix, help text with examples, and a demo command that shows the point in ten seconds. Write the output before and after in `.100x/loops/pass-1/notes.md`, because `polishPasses` may only claim passes that are on disk. The hero is a picture of the real output: a small script writes the demo command's output into a page (`demo.html`, the command above a block of monospace text), `100x shots demo.html --label final` shoots it, and that picture is the hero. Never type the output by hand.
