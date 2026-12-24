# Stage 4. Polish in several passes

For a run with `polish.passes` above 1 or `polish.judge` on, which is what a grind and an overnight run use. Read `references/polish.md` first: each pass is the loop there, with N in place of 1, and these changes.

Done when the last pass is tagged `100x/polish-N`, every pass has a log row with counts, the last `100x shots` run is at 0 broken, and with `polish.judge` on every pass was judged and answered. `polish.passes` sets the number (`100x config set polish.passes N --local`).

## Pass themes by count

- **1 pass.** The list in `references/polish.md`.
- **2 passes.** Pass 1 is structure. Pass 2 is craft and the moment together.
- **3 passes.** Structure, craft, then the moment.

## Pass themes

**Pass 1. Structure.** Hierarchy, layout, spacing and type. One spacing scale, at most five type sizes with named roles, one source of truth for color, radius and shadow tokens. Navigation that makes sense on a phone. Every screen has one clear primary action. Works at 1440, 768 and 390 wide.

**Pass 2. Craft.** The details that separate designed from generated.
- Real assets. See the next section.
- One icon family at one stroke weight.
- Color with depth. Tints and shades from the palette, not new hues.
- Motion at 150 to 300 ms with one easing, on state changes that matter.
- Every state looks designed. Hover, active, focus, disabled, loading, empty and error.
- Copy. `100x shots` saves every string the page showed in `.100x/shots/<label>/texts.txt`. Lint that file with `100x text lint <file> --profile ui`, fix what it flags in the source, and shoot again. Lint the source file itself only when it is plain prose.

**Pass 3. Moment.** The signature moment and its surroundings.
- Choreograph the first ten seconds. What appears, in what order, with what motion.
- Transitions between the key states. Feedback on every tap or click that feels physical.
- For games and toys, juice. Particles, screen response, number pops, satisfying completion.
- Sound as files or synthesized in code, off until the user turns it on. Never played while you test.
- Then propagate. Find the best looking screen and bring every other screen up to it. Polishing only the hero is the usual trap. Shoot each main screen and bring it up to the best one.

With no screen the themes are the same. Structure is command names, flags, defaults and the shape of the output. Craft is aligned and colored output that degrades without a terminal, errors that name the fix, and help with examples. The moment is a demo command or sample data, and a README that opens with it.

## The judge of a pass

Only with `polish.judge` on. These steps come after the commit and before the boundary.

1. Judge. A pass you grade yourself does not count, except in a solo run, where the written loop challenge of `100x ref solo` is the judge. Write `.100x/loops/pass-N/ask.md`: the pass theme, the moment, the Rules, Scope and Do not lines from `.100x/project.md` when it has them, how to run it (command and address), the main flow to walk through, the before and after contact sheets (`.100x/shots/pass-N-before/contact-sheet.png` and `.100x/shots/pass-N/contact-sheet.png`), and what you changed. The judge judges with its eyes, so the ask must let it run the app and see the single screenshots, not only the counts. Then `100x review-call --loop pass-N`. With a judge chosen it prints how to start it, as steps 5 and 6 of the `100x-judge` skill explain. With none chosen it says so: take the `none` bullet of step 5 in the `100x-judge` skill and log the choice. It is a different model, it gets 20 minutes, and it is asked to be brutal. Wait the way `references/apps.md` says, then read `.100x/loops/pass-N/judge.md`.
2. Answer. Fix every blocker and major now. In `.100x/loops/pass-N/answers.md` write one line per finding: fixed in which commit, or why it stays, with evidence. Commit the fixes. `Drifting: yes` means the next pass starts with that fix, before its own theme. A judge that says it cannot see images did not judge a visual pass: start the backup judge instead, and log it. In a solo run there is no backup judge (`100x ref solo`): a chat that cannot see images says so, ends the file `Better: no` and does not claim the pass was looked at.

A judge that ends `Better: no` is saying the pass made things worse, so fix that before the next pass and say so in `answers.md`. `100x finish` only warns about it, so nothing else stops a pass that is not better.

## Stop conditions

A pass ends when its list is done, `100x shots --label pass-N` has 0 broken, and its judge, when it has one, has been answered. After a HANDOFF at the boundary, do not start the next pass in this session. Stop at the configured count even if more could be done, because the review comes next and finds what matters.
