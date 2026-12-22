# QA: static audit, browser checks, failure handling

## Contents
- Static audit
- Failure → fix
- Browser QA
- Output files

## Static audit

`node $P audit --dir .` reads `reports/clean.json`, `reports/lock.json` and `rig.json`, writes
`reports/audit.json`, and exits with code 3 on any FATAL.

| Gate | Check | PASS | WARN | FATAL |
| --- | --- | --- | --- | --- |
| A1 | Every layer present, native RGBA, same size | all true | a layer needed background keying / was resized | missing layer |
| A2 | Holes: master character pixels covered by some layer | < 1.2% | 1.2 to 3% | > 3% |
| A3 | Registration: mean colour difference between each layer's visible **interior** pixels (3x3 owned by the same layer) and the master | ≤ 12 | 12 to 25 | > 25 |
| A4 | Irises: height/width ≥ 0.9, sizes within 20% | true | false | two irises not found |
| A5 | Both eyes inside the head, level within 0.8% of canvas height | true | 0.8 to 2% | > 2% or outside the head |
| A6 | Mouth below the eyes, horizontally centred | true | – | false |
| A7 | Open-mouth patch centred on the closed mouth | < 8% of head width | ≥ 8% | – |
| A8 | Calibration problems (eyes not found, etc.) | none | – | any |

Measured normal values: A3 1 to 8 per layer; re-composite difference (printed by `sheet`) 1 to 2.5 out of
255; holes 0.2 to 0.9%.

## Failure → fix

All taken from the test runs; see [evals.md](evals.md).

| Symptom | Cause | Fix |
| --- | --- | --- |
| A3 for one layer is 25 to 90 and the breakdown shows it enlarged or shifted | Nano Banana 3 re-framed a small part | Make sure the profile has `faceBox`; move the bad file to `layers/rejected/` and run `layers --only <id> --force` |
| The closed-eye or open-mouth image is a whole character with little transparency | Expected: these are edit-cut layers | Nothing; `clean` cuts the patch |
| The cutout or open-mouth image is missing the twin tails or hat | A remove hint was added to the cutout or an edit layer | Check that cutout and edit-cut prompts in plan.json contain no `Also remove` |
| Back hair or body paints something the master does not have (a mane, extra cloth) | Free invention while completing hidden areas | `lock` clips everything outside the silhouette; for additions inside the outline, check the re-composite and decide whether to redo the layer |
| An accessory is hidden by the back hair, or tails cover the back hair | Wrong `z` | Change the extra's `z`, run `plan` again and rerun from `clean` (no new generation) |
| A1 WARN keyedFallback | This call returned no transparent background | Check the breakdown; accept if the edges are clean |
| A4 WARN iris height/width < 0.9 | Half-closed eyes in the master; the top of the iris is flat | Check R3 gaze shots; accept and note it if barely visible, otherwise redo `iris` |
| Bang outlines, eye rings or a mouth line printed on the face base | `--color-lock` was on, or Nano Banana 3 left sketch lines | Turn colour lock off; if still there, redo `head_base` |
| An extra jaw line appears when the mouth opens | The mouth edit moved the jaw | Already limited to the face interior in `clean`; if still there, redo `mouth_open` |
| The master is flawed (bangs over the eyes, hand by the face, turned body) | Master prompt was not specific enough | Go back to step 1 and regenerate the master |

## Browser QA

`node $Q --html dist/index.html --out qa [--video] [--video-only]` captures with headless Chromium
(ANGLE/Metal); `qa.json` records errors and FPS.

| File | Check |
| --- | --- |
| `R1-neutral-desktop.png` | At rest it matches the master; no stray lines or patches |
| `R2-turn-matrix.jpg` | 9 head directions: features turn, hair and back hair show parallax; no gaps at the face edge, forehead or neck |
| `R2b-tilt.jpg` | ±12 degree tilt: long hair and tails hang naturally instead of rotating like a board |
| `R3-gaze.jpg` | 9 gaze directions: irises stay inside the eye, lashes stay over the iris, no flat cut edges |
| `R4-eyes-mouth.jpg` | Half and fully closed eyes without ghosting; open mouth at 0.5 / 1.0 is clean; blush sits on the cheeks |
| `R4b-expressions.jpg` | All 8 expressions read correctly; "sleepy" has no ghosting |
| `R5-layers-exploded*.png`, `R5-wireframe.png` | Breakdown is readable and labels do not overlap |
| `R6-languages.jpg` | Chinese, English and Japanese UI with no empty strings (`emptyStrings_*` in `qa.json` are 0) |
| `R7-mobile-ja.png` | Portrait bust-up framing; buttons do not cover the face |
| `qa.json` | `errors` empty, `fpsDesktop` ≥ 55 |
| `demo-1080p.mp4` + `demo-steps.json` | Rig viewer: about 90 s with a visible cursor: follow, click, expressions, motions, slider pins, wind, part toggles, mesh and breakdown, backgrounds, languages (`--video-lang zh/en/ja`, default ja). Classic UI: about 30 s. `demo-steps.json` lists the start second of each segment for editing |

## Output files

```
<working folder>/
  master.png  profile.json  plan.json  rig.json  evolink-tasks.jsonl
  layers/raw/        Nano Banana 3 output (pasted back at full size)
  layers/raw_crop/   raw output on the head crop
  layers/clean/      after clean
  layers/locked/     after silhouette clipping (used by build)
  layers/rejected/   discarded images (useful to show what failures look like)
  reports/           clean / lock / audit / sheet JSON, holes.png, face-crop-preview.jpg
  sheets/            layers-breakdown.jpg, recomposite-vs-master.jpg
  dist/index.html    deliverable
  qa/                screenshots, qa.json, demo-1080p.mp4
```
