---
title: "raea check"
summary: "The one check: a project against every rule it holds, or an export against the floor: text, contrast, safe areas, freezes, flashing, cues and loudness."
order: 43
sources: ["sdk/goal/src/run.ts", "sdk/goal/src/world.ts", "apps/check/src/source.rs", "apps/check/src/lib.rs", "apps/direction/src/check.rs", "engine/core/facts/src/record.rs", "sdk/raea/src/check.ts"]
---

`raea check` is the one check. A render runs it on its own export at its end and keeps what it found in
OUT.check.json beside it; run it yourself to check an export again. On an exported video, it measures everything the
floor asks of a finished piece. Each finding is an error, a warn or a note (raea's one finding, as `raea scene lint` and a
render's manifest have it), says on which frames and how to fix it, and the command exits 1 while an error stands.
A check of a file in a raea project keeps its findings in the project's record (`.raea/record/`), beside its
renders', and says what changed since the check before it (below); `raea goal next` reads it too.

```sh
raea render piece.tsx -o piece.mp4 --manifest render.json
raea check piece.mp4 --manifest render.json
```

What the floor can see depends on what the render left beside the export. The file alone gives loudness, true peak,
sound that stops dead, frozen stretches and blotching in dark areas. The render's manifest (beside the export, or
named with `--manifest`) adds text clipped off the frame, text under the networks' buttons (the strictest zones for
its shape), captions held too briefly and caption contrast. Text clipped off the frame is one finding, the render's
own (`render.clipped`): its end checks measured the same text as it drew it.

On a render made in a raea project, the check also uses the project's record. A finding an earlier export of the
same composition had at the same moment ends `[also in …]`: the change between them didn't move it, so don't do that
again; try something else, or say why it stands. A rule an encode can cause (blotching) is measured again on the
composition drawn without encoding, so what the footage already holds is a note and only what the encode added is an
error. A take or a download under the project's `assets/` or `media/` is a source, not a delivery: its loudness is
reported as a note, since the mix sets the delivery's level.

## Against the record

Every `raea check` and `raea render` of a file in a raea project keeps what it found in the project's record,
`.raea/record/`: one entry a run, with what was checked or rendered, what it wrote and the commit the project was at
(with a `+` when the file had changes not yet committed). Each check is set against the entry before it of the same
thing and kind (a check against a check), so each finding is new or carried, with the entry it has stood since, and
what the check before found that this one hasn't is fixed.

```sh
raea check out/piece.mp4 --json                       # each finding's status and since; "fixed": what's gone
raea check out/piece.mp4 --open                       # only what stands
raea check piece.tsx --about crate                    # only what is about the crate
raea check out/piece.mp4 --since 20261110-165445      # against that entry instead of the one before
```

A finding is the same one in a later run when its rule and what it is about (or, about nothing, its words) are the
same, whatever frames it is on, so a clip that moves as the piece is cut stays one finding. Nothing is fixed by hiding
it: a part renamed without moving reads as carried, with the name it had (`was`), and a clip the camera turns away
from is still said, as a note that it stands in the scene unseen.

## Every rule a composition holds

On a composition's file (`raea check edit.tsx`), `raea check` runs every rule that applies to each of its compositions
over its frames, then the floor and the render's end checks on its newest render, as on any export. The rules are
every line with a check in your taste, the workspace's `taste.ts` and the project's own, and the notes' asks; their
findings name the source `world` (`world.caption`), and `--only` takes a rule's id bare or that way. A rule is such a
line: its words, and the check that holds it, one of raea's six measured forms, one of raea's checks by name with its
values, or a `.ts` check of your own by its path.

raea's reading check, `text-read`, runs on the newest render too, with nothing asking for it. Each text's reading
time (0.3 s a word, at least a second) is held to the frames it can be read on (in the frame, at an opacity, size and
contrast that read, and not covered), not the frames it's on, and the finding says which frames were lost and why.
Text that can be read where OCR doesn't read it is an error: it's broken. Render with `--layers` so what covers a
text is counted.

```ts
// taste.ts, in the project
{ text: "Captions clear the button band", check: "checks/caption.ts", values: { band: 0.8 } }
```

A check is a system over the composition's world, the same world `raea world` prints, so it reads a caption, a
footage cut, a cue and a 3D part the same way. It says which frames it ranges over and whether it needs a render, and
calls `found` for each thing that breaks the rule; it never prints.

```ts
// checks/caption.ts
import { check, found, type Layer, type Text } from "raea/check";

export default check({ id: "caption", text: "a caption clears the platform's button band" }, (world, _frame, values) => {
  const band = Number(values.band ?? 0.8);
  for (const t of world.find({ with: ["Text", "Layer"] })) {
    if (world.component<Layer>(t, "Layer")!.medium !== "2d-type") continue;
    const box = world.component<Text>(t, "Text")!.box; // in frame fractions: left, top, right, bottom
    if (box && box[3] > band) found({ about: [t], says: `the caption reaches ${Math.round(box[3] * 100)}% down the frame` });
  }
});
```

What needs a render and has none waits, and the report says what it waits for. A render older than the composition's
last change is still joined, with a note that what it measured may have moved.

<!-- generated:begin by tools/manual-ref/cli.ts from `raea help --json`; edit only the flag descriptions -->

## Usage

```sh
raea check [FILE...] [--at edit|render|publish|done] [--goal NAME] [--only ID,...] [--manifest render.json] [--since ENTRY] [--open] [--about NAME] [--json]   (the one check (docs/check.feature): every rule each goal of brief.ts holds at that moment, real faults only, one line a rule a file; with no goal, the floor. A render runs it on its output at its end and keeps OUT.check.json beside it; publish and done read that and never run it again. review/goal.json, and what it found kept in the project's record, each finding new or carried since which entry, and what the check before it found that is fixed (--since ENTRY: against that entry; --open: only what stands; --about NAME: one part's or text's); exit 1 on an error. `raea goal check` is its old name)
raea check EDIT.tsx|NAME.story.ts [--composition ID] [--only ID,...] [--render OUT | --no-render] [--since ENTRY] [--open] [--about NAME] [--json]   (a composition's own rules over its frames (docs/direction.feature DR4): the person's, the workspace's and the project's taste.ts lines and the notes' asks, each one of raea's checks by name or a project's .ts check, then its newest render's file checks; a story's checks with no frames; --only takes a rule's id (world.ID or ID); what needs a render and has none waits, and says so)
raea check TAKE IN-OUT [IN-OUT...] | raea check TAKE [TAKE...] -o NAME.points.json   (whether a clip of a take from IN to OUT, its seconds, starts and ends between words, judged as a render's sound check judges a cut, before anything is rendered; or every place in each take a clip may start and end)
```

Headless: it needs nothing running and opens no window. Takes any number of arguments besides its flags.

## Flags

| Flag | Takes | What it does |
| --- | --- | --- |
| `--about` | `NAME` | Only the findings about this part or text, by its name or key. |
| `--at` | `edit\|render\|publish\|done` | The moment it checks at: each goal's rules that hold then (done unless said). |
| `--composition` | `ID` | Check one composition of the file or project instead of every one. |
| `--goal` | `NAME` | Check one goal of brief.ts instead of every one. |
| `--json` | – | Print the findings as JSON (one Finding each, as the project's record keeps them) instead of lines. |
| `--manifest` | `render.json` | The manifest `raea render --manifest` wrote for this export: where each element was on each frame, for the text, contrast and safe-area checks. |
| `--no-render` | – | Join no render: run only the checks that need none, and list the rest as waiting. |
| `--only` | `ID,...` | Run only these rules' checks: a goal's check (`floor`), a check of raea's by name (`text-above`, or `world.text-above`) or a project check's id (its `check({ id })`). |
| `--open` | – | Only what stands: leave out what the check before found that is fixed. |
| `--render` | `OUT` | Join this render instead of the composition's newest in the project's record. |
| `--since` | `ENTRY` | Set this check against that entry of the record (its id, or the start of one, like a time) instead of the one before. |
| `-o` | `NAME.points.json` | With takes: write where each take's clips may start and end, as JSON. |

<!-- generated:end -->

## See also

- [Rendering and checking](../../concepts/rendering.md) lists what the full check measures and how loudness is set.
