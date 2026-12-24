# Fix

Something in a project that exists is wrong. Show it going wrong, change as little as fixes the cause, and show the same steps working.

Done when `100x proof done` prints the receipt, or you said in plain words what you could not show and why.

No pre-flight, no `100x init`, no pipeline and no judge. The receipt is the report.

If the shell cannot find `100x`, call `~/.100x/bin/100x`. If that is missing too, do the work by these steps all the same, show what you ran and what it printed, and say there is no receipt because the tool is not installed.

## Steps

1. Read the owner's rules (`references/rules.md` says which files), then only the code the bug runs through. There is no `project.md` and no decisions log here: follow the rules you find, and what you decided on your own goes in the reply. `git status` says which files the owner has open. Leave those edits alone.
2. `100x proof start fix "<the bug, in the owner's words>"`.
3. Show the bug on the old code, the way the owner met it. In a browser, a terminal, a request: whatever they used.
   - A command that shows it: `100x proof try "<the steps>" --before --run "<command>"`. It has to fail. When it exits 0 and prints the wrong thing, add `--expect "<the right text>"`. Read the output: it has to fail because of this bug, not a typo in your command.
   - A server: one command that starts it on a free port, waits until it answers, makes the request and stops it, so the same line works on the old code and the new.
   - The project has tests: write the test for this bug now. It is a good `--before` try, and it stays.
   - Something you can only see: take a PNG and record it with `--shot <file> --before`. Keep it outside the project or under `.100x/`.
   - It will not fail for you: do not guess at a fix. Try the owner's inputs, data and version. Still nothing: say what you tried and ask the one question that would let you see it.
4. Find the cause and say it in one sentence. "It crashed on null" is what happened, not why. Look for the same mistake beside it, and name it in the reply if you leave it.
5. Fix the cause with the smallest change that follows how this project does things. No clean-up, no new library, no renames on the way.
6. Only when the project has a `verify/ledger.tsv`: `100x verify cover <file>` on what you changed. A covered file gets `100x verify run`, a read of what changed, and `100x verify sync`. `NO RULE` asks for nothing here. The test from step 3 is enough for a fix, and the longer procedure the tool names belongs to a full run.
7. Run the same steps again, the same command without `--before`. Then the thing next to it that your change could break. Then the project's own checks, with `--check`.
8. Commit only the files you changed, on the branch you are on, unless the owner's rules say otherwise. Never push.
9. `100x proof done --not-checked "<what you did not try>"`. Refused: do what it names. When only the files moved since your last try, `100x proof again` runs every command once more.

Three fixes that did not hold means the cause is somewhere else. Stop, say what you know now, and drop the proof with `100x proof drop "<why>"`.

## Reply

Line 1, what was wrong and that it works now. Then the receipt as `100x proof done` printed it. Read it first: it shows the last line of each command, so nothing private may be in it. Then at most one line on what you noticed and left alone.
