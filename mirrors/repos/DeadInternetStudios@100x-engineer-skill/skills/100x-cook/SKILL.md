---
name: 100x-cook
description: "Use for /100x-cook, or when the owner gives one simple idea and wants the finished product back: 'let it cook', 'cook me a booking app', 'build the whole thing until it is ready to ship', 'one prompt to a finished product'. Works out everything a finished product of that kind needs, builds it, and keeps testing and fixing until a separate judge says it is ready to ship. It stops when it is done, or says what is in the way. Not for one bug or one feature, which 100x does, and not for judging work that is already built, which is 100x-grind."
license: MIT
compatibility: "Needs the 100x command line tool on PATH (Node 22 or newer, and git) and the other skills of the 100x suite that this one names. Loads in any app that reads a SKILL.md folder; the installer knows 74 of them and docs/harnesses.md lists each app's folder. The owner installs the tool from the pinned release named in docs/install.md of the repository, whose commands check its SHA-256 first, and the agent installs nothing. Browser checks use Playwright, which `100x browsers` installs."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
---

# Cook

One sentence in, a finished product out. A normal run builds what the owner asked for. A cook first works out what the finished thing needs, builds all of that, and does not come back until a fresh judge says it is ready to ship.

It stops when it is done. It does not use up time for its own sake.

Done when every ask in `.100x/project.md` is closed with evidence, `100x triage` said Green light and `100x finish` accepted the run. Or it stopped on a stall, the round limit or the owner's time limit, and the final message says which in plain words and what is missing.

Messages to the owner follow `100x ref voice`: the answer first, one idea per line, one question last, every fact kept.

## Steps

1. Read the message.
   - An idea, however short: go on. A simple prompt is what this is for, so do not ask for a longer one. Ask one short question only when two readings would build different products.
   - No idea, and a project here that is not finished: cook that. Read what exists, keep what works, and let step 3 find what is missing.
   - No idea and no project: one line asking what to make. Create nothing.
   - A solo run (`run.json` says mode solo) cannot cook, because a fresh judge has to say it is ready. Say so in one line and stop.
2. Follow the `100x` skill from Stage 0, as an app, with these changes at step 6.
   - Under Modifiers in `.100x/project.md` write `Mode: cook` and `Grind: yes`.
   - `100x config set review.grind true --local`, then `100x config preset full --local --keep-mine`.
   - `100x config set depth.max 0 --local`, unless the owner asked for extras. The product list is the scope, and nothing is built past it.
   - A time from the owner ("by 6am", "at most 8 hours") is a limit and not a target: `100x clock set <when>` without `--fill`, because a cook ends when it is done. Then arm the watchdog as `100x ref watchdog` says. With no time there is no clock and no watchdog.
   - The other number phrases work as in `100x`.
3. Write the product list. Read `100x ref product` and go through every heading. What fits becomes an ask with how to check it, after the owner's own asks. What does not fit gets its reason under Assumptions. Most products end up with 10 to 25 asks. Put them in the order a user meets them, the one main job first.
4. Send step 8 of the `100x` skill before building. Split owner asks from product asks. Read `100x config` after overrides and name the actual polish passes, which get a judge, the judge and usual review rounds. State the owner's deadline, or no clock without a deadline. Cook can take hours and use a large share of a plan. Stop on a green light, three ship tests in a row with no improvement, 15 review rounds, or too little time. Use the `judge` row from `100x doctor --json` for any review warning. When `100x config get deploy.preview` says `auto`, warn that signed-in hosting may publish a preview automatically. From here on use `100x ref unattended`.
5. Build in slices. The main job first, thin and working from end to end, then one ask at a time.
   - After each slice use the product as a stranger would: a fresh start, no knowledge of the code. Fix what stops you before the next slice.
   - Close an ask only with evidence from the running product. Commit after each one.
   - Keep `.100x/STATE.md` true, with the next ask in `Next:`. A cook outlives a context window, and `100x-continue` picks it up from that file.
6. Polish and the one thing that must not break, stages 4 and 5 of the `100x` skill. Look at the empty, wrong and failed states as hard as at the pretty one.
7. The stranger test, before the first judge. Copy the project as git has it into an empty folder, follow the README word for word, and do the main job in the real build. Whatever you had to know and the README did not say is a bug.
8. Judge, fix, judge again. Follow steps 4 to 8 of the `100x-grind` skill: a fresh judge each round, until `100x triage` says Green light, Stalled or Round limit. Add this to Judge focus in `project.md` first: "Could a stranger use this today with nobody to help? What would they get stuck on?" A finding that shows a gap in the product list becomes a new ask.
9. Finish as the `100x` skill says, and turn the grind off as step 6 of `100x-grind` says. Follow `100x ref ship` for previews. Production needs explicit permission.

## When something only the owner has is missing

A paid key, a domain, a store account: build everything around it, as the last headings of `100x ref product` say, and go on. Never stop the whole cook for one of these.

## Reply

The output of `100x finish` is the final message. Put one line above it:

- Green light: "It's ready. A fresh judge said ship after N rounds." When something waits for the owner, it goes on this line too.
- Stopped: "Not ready yet. Stopped after N rounds, <why>. Missing: <what>." Never call a stopped cook finished.

The output ends with the closing line, and nothing goes after it. No questions.
