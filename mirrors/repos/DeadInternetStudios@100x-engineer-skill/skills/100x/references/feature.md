# Feature

One thing to add or change in a project that exists. It should look as if the people who wrote the project had added it, and it should work when someone uses it.

Done when `100x proof done` prints the receipt, or you said in plain words what you could not show and why.

No `100x init`, no pipeline and no report page. When it turns out to be several features or a rewrite, say so and take the full run in `SKILL.md` from step 3 of Stage 0.

If the shell cannot find `100x`, call `~/.100x/bin/100x`. If that is missing too, do the work by these steps all the same, show what you ran and what it printed, and say there is no receipt because the tool is not installed.

## Steps

1. Read the owner's rules (`references/rules.md` says which files). There is no `project.md` and no decisions log here: follow the rules you find, and what you decided on your own goes in the reply. Then find the feature in this project most like the one asked for. Its files, names, states, tests and error messages are your pattern. `git status` says which files the owner has open. Leave those edits alone.
2. `100x proof start feature "<the ask, in the owner's words>"`.
3. Send at most five lines and keep working: what you will build, what done looks like (two to four things someone can do when it is there), what you leave out, and what you assumed. Two readings that build different things: ask that one question first.
4. Build the thinnest version that works from end to end. Then the states real use brings: nothing there yet, wrong input, slow, failed, a long name, a phone when it has a screen.
5. Reuse what the project has: its components, its colours, its way to fetch and save. A new library needs a reason you can say in one line.
6. Tests follow the project's habit. Then the rules in the ledger:
   - A project with a `verify/ledger.tsv`: `100x verify cover <file>` on what you changed. A covered file gets `100x verify run`, a read of what changed, and `100x verify sync`.
   - New logic that moves money, signs people in, decides who may see or do what, or can lose data gets a property, as `references/properties.md` says, and one line about it in the reply.
   - Everything else goes on without one. The tool says `NO RULE` for it and names a longer procedure, which belongs to a full run.
7. Use it the way its user will, once for each thing from step 3. Click it in a real browser, call it, run it.
   - `100x proof try "<what you did>" --run "<command>"`, with `--expect "<text>"` when exit 0 is not enough. A short browser script that clicks through and exits 1 when something is missing is a good command.
   - `100x proof try "<what you looked at>" --shot <file.png>` for how it looks. Open the picture yourself. Keep it outside the project or under `.100x/`.
   - The thing next to it that your change could break, and the project's own checks with `--check`.
8. One second look. `100x proof review "<how to run it>"` writes the ask and says how to start the judge.
   - The owner chose a judge: `100x review-call --loop <id>` starts that one.
   - None chosen: start one fresh subagent with the line the command printed and nothing else. The same model with fresh eyes counts here. Another company's model catches more, so say which one looked with `--judge "<model>"` in step 11, and "same model as the builder" when it is.
   - `100x ref apps waiting` says how to wait. Fix what is right and answer every finding in `answers.md`.
   - Your app can start no second agent, or the owner's rules forbid it: `--no-review "<why>"` in step 11, and the receipt says nobody else looked.
9. `100x proof again` after the last edit, and take each picture again.
10. Commit only the files you changed, on the branch you are on, unless the owner's rules say otherwise. Never push.
11. `100x proof done --not-checked "<what you did not try>"`. Refused: do what it names.

## Reply

Line 1, what they can do now and where to click or what to run. Then the receipt as `100x proof done` printed it. Read it first: it shows the last line of each command, so nothing private may be in it. Then at most three likely next asks, one line each. Build none of them.
