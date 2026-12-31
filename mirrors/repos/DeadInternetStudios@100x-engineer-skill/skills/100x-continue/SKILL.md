---
name: 100x-continue
description: "Use for /100x-continue, or when a 100x run stopped and the owner says to pick it up: 'continue the run', 'resume the 100x run'. A watchdog message asks for the same. Resumes the unfinished run in this folder from its last true state."
license: MIT
compatibility: "Needs the 100x command line tool on PATH (Node 22 or newer, and git) and the other skills of the 100x suite that this one names. Loads in any app that reads a SKILL.md folder; the installer knows 74 of them and docs/harnesses.md lists each app's folder. The owner installs the tool from the pinned release named in docs/install.md of the repository, whose commands check its SHA-256 first, and the agent installs nothing. Browser checks use Playwright, which `100x browsers` installs."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
---

# Continue

Pick up the unfinished run in this folder. Nothing new is planned and nothing is asked. A watchdog message and a retried night child ask for the same thing. A retried night mockup is the one exception: it starts its mockup again and never calls this skill.

Done when the run is back at work from its last true state, or you told the owner in one line why there is nothing to pick up.

Messages to the owner follow `100x ref voice`: the answer first, one idea per line, one question last, every fact kept.

## Steps

1. Run `100x status`. If the Handoff line says PENDING, and this is a new clean session, run `100x handoff resume` first: it prints and archives the previous thread's note and logs the resume row. Read that note before anything else, with `STATE.md`, `.100x/project.md` (the asks, the moment, the modifiers, and its rules and do-nots when it has them), the last ten rows of `.100x/decisions.tsv` and `git log --oneline -10`. If the Handoff line says PENDING and this thread is the one that wrote the handoff, or already holds this run's work, stop here: tell the owner in one line to open a new clean session in this folder and call `100x-continue` there, and do no more steps. Replying in the filled thread does not reset it. Say so too when the Handoff line is PENDING and the note is already gone.
2. Decide by what you found.
   - No `.100x` folder, or no run in it: say so in one line and ask for the brief.
   - `100x status` says FINISHED, step 1 resumed no handoff, and no grind is still going (`project.md` has no `Grind: yes`, or `100x config print` shows `review.grind` off, because a grind turns it off as its last act): say so in one line with the verdict and point to `100x-report`. Start no work. When the owner added an ask, treat it as a new brief and run `100x init --fresh` first.
   - NOT FINISHED, FINISHED after step 1 resumed a handoff, or FINISHED with a grind still going: go on. A grind of a finished run keeps the old finished marker until it finishes again, so the marker alone does not say the work is over.
3. Do not run `100x init` or `100x log --start`. They would begin a second run. Log one row: `100x log resume "continuing at <stage>" "<why it stopped, or that the owner said continue>" "<the Stage line of STATE.md, as written>"`. Skip this when step 1 ran `100x handoff resume`: that command already logged the resume row.
4. Read the modifiers and the mode in `project.md`. Keep the `tagPrefix` in `100x run show` for every remaining stage tag, if set.
   - A night run (`Mode: overnight`) or a fill clock uses the `100x-overnight` skill. Arm the watchdog again when `.100x/watchdog.json` is missing and the clock is still running or the night is open (`100x watchdog record` refuses otherwise, so carry on without one).
   - A mockup (`run.json` says mode mockup) keeps the `100x-mockup` skill and skips step 5, because a mockup never updates `STATE.md`, so its `Next:` line is still the one `100x init` wrote. Look at what the folder holds (`index.html`, screenshots, `MOCKUP.md`), go on at the first step of that skill the folder does not show as done, keep its 15 minute clock (`100x clock`) and start no judge.
   - A cook (`Mode: cook`, which also has `Grind: yes`) keeps the `100x-cook` skill. Apply this rule before the grind rule.
     - Turn `review.grind` on again when it is off and the run is NOT FINISHED. Check `100x clock` and keep the existing deadline. When the owner's time limit is still running and `.100x/watchdog.json` is missing, arm it again as `100x ref watchdog` says.
     - After restoring those settings and before more work, repeat the short pre-flight in step 4 of `100x-cook` with the remaining time and the effective settings.
     - Use step 5 below to find where work stopped. When judge rounds have begun, pick up the first unfinished action in step 8 of `100x-cook`. Check the current round files and the log. When a judge is already running, wait for that judge. Close any new asks from its findings with evidence before the next round.
     - Before the first judge, while an ask in `project.md` is open, go on building at `Next:`. When every ask is closed with evidence, finish any pending polish and must-not-break checks in step 6 of `100x-cook`. Do the fresh-copy stranger test in step 7 if the run has no evidence of it. Go to the first judge in step 8 after those checks are done.
   - Any other grind (`Grind: yes`) keeps the `100x-grind` skill. Turn `review.grind` on again when it is off and the run is NOT FINISHED, repeat the pre-flight in step 3 of that skill with the current settings and remaining time, then continue at step 4.
   - A wrap up (`WRAPUP.md`, tag `100x/wrapup`) keeps the `100x-wrapup` skill.
   - A solo run (`run.json` says mode solo) keeps the `100x-solo` skill. Start no helper, go on at `Next:` in `STATE.md`, and let `100x solo check` say which challenge files are still owed.
5. Go on at `Next:` in `STATE.md` (after a handoff, at the note's `Next:` and its First action, unless `100x handoff resume` printed STALE or found no note: then the commits went past the note, so go on from `STATE.md` and `git log` and read the note only for what it explains). When the code disagrees with it (uncommitted changes, a half made file), finish that one step first. When it cannot be finished, set it aside with `git stash push -u -m "100x continue"`, which keeps every change, and say so in your reply. When that command fails, change nothing more and tell the owner what `git status` and `git stash list` show. Never reset, check out over or delete changes. Then make `STATE.md` true again.
6. Reply in at most three lines: where the run stood (the stage in plain words, from `100x ref words`), what you do now, the time left when a clock runs. Then keep working.
