# The person's fingerprint

A fingerprint is the person's sense of good work, as raea has learned it on their Mac from their notes, marks and
approvals: a list of axes (blur, a black frame, hiss, clipping, a glow over everything, a frozen picture, and taste
axes in their words), each a small model over on-device encoders. You use it to catch what they would catch before
they see it, and you help them teach it. Every command is in [reference/cli.md](reference/cli.md) under
`raea fingerprint`; the long version is raea.io/docs/fingerprint.

Each step says where it runs, as in SKILL.md: **HEADLESS** (the CLI alone), **PAGE** (their feed open), **PERSON**
(only they can do it).

## What it reads

Every axis reads one sense, on this Mac: pictures through SigLIP 2, sound through CLAP and YAMNet, motion from the
frames, and text (scripts, briefs) through EmbeddingGemma 2. Each axis judges a two-second moment, so a file is judged
only on the senses it has, and a whole piece's story or pace isn't judged at all. Picture axes can learn where in the
frame; sound axes judge the whole sound in each moment. raea has no shipped axis for whether a sound is recorded or
generated: never tell the person the fingerprint says a sound is real, or AI-made.

## Reading it before you make the piece — HEADLESS

```sh
raea fingerprint which out/cut.mp4   # which fingerprint is the person's eye for this piece, and why
raea fingerprint report              # what each axis has learned, in the person's words, and what it can't judge yet
```

- The fingerprint is context: read what it has learned before you make the piece, and make it to that. It never
  grades your work, and you don't score your own cut with it. `raea fingerprint score` is a report for the person,
  when they ask for one.
- References the person admires: `raea fingerprint profile REFS... --as NAME`, then `score --profile NAME` says which
  measures fall outside their ranges, where, and which way to move.

## The person's rules

Their standing rules are taste files, nearest first: the project's own `taste.ts`, the workspace's house rules
(`taste.ts` at the workspace's root), then their own (`~/.raea/taste/taste.ts`, and `motion.ts`, `games.ts`,
`sound.ts`, `ui.ts` for each kind of work). A rule may say when it applies and what holds it: a check raea measures, a
script in the project, a fingerprint axis, or nothing but an eye. The file's `about` export keeps these (raea reads
only its default export).

- In the app, `rules_read` lists every rule. Keep to them as you make the work: raea's one check runs after each
  render and measures what it can, and the person reviews the rest.
- When the person states a preference for all the work from now, add it with `rule_add` (the project's rules, or the
  workspace's): one plain sentence, why, when it applies, and the axis when one guards against it. It waits in
  Fingerprint › Rules, where they keep, reword, move or drop it (PERSON).
- A rule linked to an axis is only as sure as the axis: one that is **learning** only advises. Linking a rule to an
  axis, or teaching the axis from the notes a rule came from, is the person's (Fingerprint › Rules), not yours.

## Reading their notes

- A note on the picture can carry a mark (a pin, a box, a lasso): fix what's inside it.
- A note on the sound can carry a box drawn on the spectrogram. You read it as "Marked on the sound (box, T0 to T1, LO
  to HI)": a span of time and a band of pitch. The note is about that band in that span (a hiss up high, a hum down
  low), not the whole track: fix it there and leave the rest of the sound alone.
- Notes teach the fingerprint that judged the piece. They become evidence only once the person has checked how they
  were read: `raea fingerprint read PROJECT` reads the pinned notes into kinds and axes (HEADLESS);
  `raea fingerprint readings PROJECT --ask 50` puts them to the person in the app (PERSON); once they agree with 45
  kinds and 40 axes in 50, `raea fingerprint learn-notes PROJECT` makes them evidence. A box's band is kept in the
  label.

## Only when the person asks

These change their fingerprints or commit into their folders. Do each when they ask, not on your own:

| They want to... | Run |
|---|---|
| start a fingerprint, or one for a kind of work that builds on theirs | `raea fingerprint new NAME --about "WHAT IT'S FOR" [--extends me]` |
| teach it from their finished renders | `raea fingerprint bootstrap FILES...` (on-device training; the app's Learn from renders does the same) |
| label a moment, approve a piece, or say one version is better | `teach FILE --axis A --at T --bad`, `approve FILE...`, `pair WORSE BETTER --axis A` |
| keep a fingerprint with a project or workspace, so the team judges with it | `raea fingerprint share NAME --in project PATH` then `raea fingerprint use NAME --in project PATH` (`--in workspace` for all its projects). In the app it's the fingerprint chip beside the project's name: Keep with this project, Keep with the workspace (PERSON) |
| see where two people's tastes differ | `raea fingerprint diff A B` |
| move a lesson from a client's fingerprint up into their own | `raea fingerprint move --fp CHILD --axis A` |
| look back on a finished project | `raea fingerprint postmortem PROJECT` (at most ten yes/no questions in the app, PERSON), then `--tally` |

## Its files

A fingerprint's axes are `~/.raea/fingerprints/NAME/fingerprint.ts`, typed by `raea/fingerprint`
([reference/sdk.md](reference/sdk.md)): add, remove or reword an axis there when the person asks, never its evidence.
Which one judges a piece is decided by where it lives: the project's first, then the workspace's, then the person's
own; at each level the one whose `applies` matches the piece's kind, else that level's default.
