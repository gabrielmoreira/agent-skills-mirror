# Example: a brief from one ask

A real run, 30 Nov 2026. The product is a made-up command-line tool, `cutnote`, which writes release notes from merged pull requests. build-hyperframes-video built the film from this BEATS.md.

## The ask

```text
Make a launch video for cutnote. Plan it first; build nothing yet.
```

## What the skill produced

**SPEC.md, the one thing**

- What it is: You can now get release notes from your merged pull requests with one command.
- What the viewer remembers: "I type one line and the changelog is written."
- One viewer, one task: a maintainer on release day, from 14 merged pull requests to a published v2.4. The same 14 PR titles travel through every beat.
- Facts apart from choices: the command, its three printed steps and the three groups come from the product notes. "14 pull requests" and every PR title are examples, and the caption says the product is made up.
- Output: 1440 × 960 (3:2), because the film shows on a 3:2 tile, a card and a skill page, and read text is at least 40 px so it is still 11 px on a 390 phone.

**hits/README.md** listed six product UI films with their public views and likes. The pick was Raycast's "New Raycast. Coming 2026" (118,801 views, 4,441 likes, 3.74%, the highest likes per view): a tool you type into, filmed as its own UI, silent-safe. How close: structure. Its scene cuts were read with ffmpeg; none of its footage, type or mark is used.

**STORYLINES.md** held three storylines, the recommendation first.

1. *Release-day panic* (a moment in someone's day, one continuous take): a calendar says Release v2.4 today, 14 merged PRs stack up behind it, they collapse into one terminal line, the note writes itself, Publish.
2. *The note first* (the result first, pull back): the published note plays, then the camera pulls back into the terminal that made it.
3. *Fourteen to one* (split screen to one): fourteen PR panes tick at once, then fold into one line of output.

**BEATS.md** (planned at 24.0 s, synced to 21.6 s after polishing):

| Ours (s) | Ref (s) | Reference | Ours |
| --- | --- | --- | --- |
| 0.0–2.0 | 1.2–4.0 | search bar in close-up, slow drift | calendar card in close-up, "Release v2.4 · today" |
| 2.0–5.0 | 4.0–5.6 | pull back to the bar and its results | pull back: 14 merged PR rows stack in behind the card |
| 5.0–6.9 | 33.0–35.0 | the name in mono | the rows collapse into one bar; "cutnote" lands |
| 6.9–12.4 | 22.4–26.2 | ask typed; tool rows arrive one at a time | `cutnote --since v2.3` typed; three steps tick one at a time |
| 12.4–16.3 | 26.2–28.3 | the answer settles | the v2.4 note fills group by group; Publish pressed |
| 16.3–19.0 | 28.3–30.0 | one mono label | "One line. The whole changelog." |
| 19.0–21.6 | 35.0–38.5 | the mark alone, held | cutnote over `npm i -g cutnote`, held 1.9 s |

Each beat was checked on the four columns (start, action, result, hand-off). **Holds**, measured on the render: "14 merged since v2.3" 1.67 s, the claim 2.13 s (5 words want 2.0 s), Published 1.97 s, the install line 1.9 s (within 45 dB of the last frame; 2.0 s fails while the wipe settles).

## What it caught

The earlier example's made-up name, `relnote`, is a real npm package, so the end card would have advertised someone else's tool; `npm view cutnote` answered E404, so the film uses cutnote. The first plan was 16:9, which shows 28 px terminal text at 5 px on a 390 phone; the brief moved to 3:2 with 40 px read text before anything was built.
