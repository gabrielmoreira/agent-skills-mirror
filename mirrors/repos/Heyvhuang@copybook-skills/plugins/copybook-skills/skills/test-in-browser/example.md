# Example: a tool library's reservation flow

Run on 30 Nov 2026 with Claude Code 2.1.332 and Opus 5.5, headless (`claude -p`), in a sample repo under the system temp folder: no user or global instructions, only this skill installed, Playwright in the project.

## Input

Lendshed, a made-up tool library: a page that lists what is on the shelf today, filters it, and reserves a tool with a name, email, membership number and a collection day. A small model (Haiku 5.5) built it in one pass and never opened it in a browser.

## Task

```text
Open the page in a browser and check that reserving a tool works from start to finish, at desktop and phone widths, with a screenshot of each step in shots/. Fix anything broken you find. Nobody will answer questions during this run, so make every call yourself.
```

## What the agent did (4 min 23 s, $0.64, 24 turns)

1. Loaded test-in-browser on its own from those words.
2. Served the page on a free port (3000 was taken) and wrote a Playwright script outside the repo with seven steps: the shelf shows 6 of 10 tools available, the Available filter, the nav link to the form, the empty form's five errors with focus on the first, a bad email, the confirmation with the right tool, day and membership number, and a reload.
3. Ran it in four browser configurations at three widths: desktop at 1280, a phone at 375 and a small phone at 320 (both with touch and mobile scaling), and 320 without them. That is 28 checks, each with an assertion and a screenshot.
4. Fixed three things in `index.html`:
   - the tool cards spilled 9px past their list at 320 (`FAIL narrow-320 shelf-loaded: content overflows: tool-list`); the grids now shrink to fit
   - screen readers read each error as part of the field's name ("Full name Please enter your full name."); the errors are now descriptions
   - the collection-day choice had no name and was not marked missing when left blank
5. Ran the same script again: all 28 passed, with no console errors. It ran the new checks against the original page too, and they fail there, so they catch these problems.
6. Left one finding to the person instead of fixing it: nothing is sent or saved, so the same drill can be "reserved" any number of times while the page says "Your request is noted". Fixing that needs a booking system only the owner can choose.

It stopped the server it started and said what it had not checked: real iOS and Android browsers, keyboard-only use beyond where focus lands, and dark mode.

## Result

The agent's final script run against the page before its fix gave 12 passed and 16 failed: step 4 in every configuration, and every step in both 320 configurations. After the fix, 28 passed.

![The checks before and after the fix, and the page at 320 before it](images/lendshed-flow.png)

## A second run

The same skill on a bakery's pre-order page, also built in one pass by Haiku 5.5, with the same kind of task at desktop and phone widths (7 min 31 s, $0.94, 34 turns). Every text assertion passed, but the screenshots showed the confirmation listing the loaves as bullet points with the price run into the name ("Country sourdough£10.40"). The agent added a layout check that fails on the original, fixed the one line in `showConfirmed()`, and finished with 22 of 22 checks passing.
