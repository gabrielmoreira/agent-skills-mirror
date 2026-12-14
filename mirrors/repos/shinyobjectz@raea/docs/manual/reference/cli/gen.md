---
title: "raea gen"
summary: "Generate images, video, music, sound, speech, 3D models and text through made.app, fal, Replicate, OpenRouter, Modal, Fish or Tripo."
order: 114
sources: ["engine/io/gen/src"]
---

`raea gen` makes generated media through the services you've connected: made.app, fal, Replicate, OpenRouter, Modal,
Fish or Tripo. One prompt makes one file; a flow (`FLOW.ts` or `FLOW.json`) chains steps, and `plan` says
what a flow will cost before `run` spends anything. `--max-cents` caps what a call may spend. A generated 3D model
is checked and fitted: its real height, its origin at the bottom centre; `raea check MODEL.glb` measures any model
the same way ([raea check](check.md)).

```sh
raea gen models --kind image
raea gen image "a ceramic mug on a sunlit table, product photo" --aspect 4:5 -o media/
raea gen mesh "a mid-century armchair" --h 0.8
raea check chair.glb --h 0.8 --solid --fit chair-fixed.glb   # any model measured and fitted: raea check's mesh source
raea gen plan flow.ts && raea gen run flow.ts --max-cents 200
raea gen balance
```

<!-- generated:begin by tools/manual-ref/cli.ts from `raea help --json`; edit only the flag descriptions -->

## Usage

```sh
raea gen models [--kind image|video|audio] [--query WORDS] | balance | flow FLOW.ts [-o FLOW.json]
raea gen image|video|music|sfx|speech|mesh|text "PROMPT" [--model M] [--image FILE]... [--seconds S] [--aspect W:H] [-o DIR] [--max-cents N] [--plan]   (mesh: --model tripo:H3.1|tripo:P2|fal:<endpoint>)
raea gen mesh "PROMPT" [--image FILE] [--h METRES] [--dims W,D,H] [--turn DEG]   (the model checked and fitted: its real height, origin at the bottom centre)
raea gen plan FLOW.json|FLOW.ts | raea gen run FLOW.json|FLOW.ts [-o DIR] [--max-cents N] [--no-local] [--no-tripo]
```

Headless: it needs nothing running and opens no window. Its arguments go to a parser of its own, whose forms are listed above.

<!-- generated:end -->
