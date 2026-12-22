---
name: nano-banana-live2d
description: >-
  Turns one character image or a one-line idea into a Live2D-style interactive
  web character: Nano Banana 3 (through EvoLink) splits the character into
  pixel-registered transparent part layers, scripts calibrate and audit them,
  and everything ships as one self-contained HTML file (zero-dependency WebGL,
  mouse follow, blinking, lip movement, per-part hair physics and wind, 8
  expressions, 5 motions, a rig-viewer UI with live parameter sliders and a
  part-layer checklist, layer breakdown and mesh views, Chinese / English /
  Japanese UI). Use when the user
  asks to make a Live2D model, animate a character illustration, turn a picture
  into Live2D, build a VTuber-style web avatar, or "nano banana live2d". Not for
  official Cubism .moc3 projects, and not for parallax websites (use
  nano-banana-parallax).
license: Apache-2.0
metadata:
  homepage: https://github.com/EvoLinkAI/Awesome-Nano-Banana-3-usecases-library
  author: cheercheung
  version: "1.2.0"
  model: gemini-nano-banana-3 via EvoLink
---

# Nano Banana Live2D

Input: one image or one sentence. Output: `dist/index.html`, a 0.3 to 0.8 MB single file that opens
straight in a browser: a character that follows the mouse, blinks, talks and sways its hair.

The page is a dark **rig viewer**: expressions and motions on the left, a toolbar on top (follow, blink,
breathing, physics, mesh, layer breakdown, background, view reset), live parameter sliders and a part-layer
checklist on the right, an FPS badge. This is the default layout; `build --ui classic` keeps the old one.

- **Not Live2D Cubism.** No `.moc3`, no Cubism SDK. Call the result "Live2D-style"; the page footer already
  says it is not affiliated with Live2D Inc.
- **Division of labour.** Nano Banana 3 *draws*: every part, the hidden areas behind other parts, the
  closed-eye and open-mouth states. Scripts *measure and assemble*: silhouette clipping, registration checks,
  landmark calibration and packaging, so positions are deterministic and reproducible.
- Measured results, failure cases and their fixes: [references/evals.md](references/evals.md).

## Connect EvoLink before generating

On setup or first generation, check only whether `EVOLINK_API_KEY` (also accepts `EVOLINK_AI_API` or `evolink_ai_api`) is set in the process or in a private file the user selected. For MCP, check the host agent’s EvoLink tools with a free `get_model` lookup. Reuse the user's chosen route, otherwise use an existing key first, then connected MCP. Local rendering and QA require neither.

If neither route is ready, offer both links below in the user’s language and pause generation. When setup is complete, resume the original request.
- [Create an EvoLink API key](https://evolink.ai/dashboard/keys?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-live2d_key). Have the user set it locally or fill a copy of `.env.example` outside the repository. Use `node --env-file=/path/to/.env` before the script name when loading a file. Omit that flag for an exported key or MCP. Never request the key in chat, display it, or include it in outputs.
- [Connect EvoLink MCP](https://evolink.ai/mcp?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-live2d_mcp). With the user’s consent, add `https://mcp.evolink.ai/mcp` in the agent and sign in by browser. In Codex, use `codex mcp add evolink --url https://mcp.evolink.ai/mcp` only if missing. For an existing connection that needs authentication, use `codex mcp login evolink` or Claude Code's `/mcp` menu. No API key is needed for this route.

Before spending on either route, agree on the output and cost or batch budget. Setup alone authorizes no paid calls. Do not switch routes on a failure or resubmit an unresolved task.

### With a connected MCP agent

Use the following procedure **instead of** the API generation commands below. Keep all local steps.

Use `node $P generate --mcp-plan …` for the master if needed. Run local `plan`, then `node $P layers --plan plan.json --mcp-plan`. Save each result at its exact target, including `layers/raw_crop/`. Run that layers command again to restore the cropped parts to full canvas before `clean`. For a replacement, move both the rejected raw layer and its corresponding raw crop aside. Use `--only <id>`. The agent must enforce the approved budget on MCP.

1. The planner runs offline and emits one JSON object per missing output. Empty output after a successful run means nothing is pending. Check `get_model` for the requested model (default `gemini-nano-banana-3`). Confirm the required settings are supported.
2. Upload the intended `refs` in order with `upload_file` or `prepare_upload` and `get_upload`. Put their URLs in `input.image_urls` only when present. Send only `model` and `input` to `estimate_cost`. Show settings and cost and wait for approval unless an approved batch covers them. Stop if the cap cannot be checked.
3. Call `generate_image` once with those exact arguments. Use a ready result or poll `get_task` with the returned ID. On interruption recover the task before retrying. Save the verified image to `out` (create parent folders, preserve alpha). Never forward credentials to download URLs.
4. Append one JSON line to `ledger` with `out`, `task_id`, `model`, `usage` and actual `usd` when reported. Mark missing costs unknown and do not rely on summed ledger totals when charges are missing. Recheck the remaining budget and inspect results before proceeding.

## Setup

```bash
cd <skill-root>/scripts && npm install          # sharp + playwright
npx playwright install chromium                  # browser QA, once
```

- `ffmpeg` is needed only for the demo video
- Below, `P=<skill-root>/scripts/live2d_pipeline.mjs` and `Q=<skill-root>/scripts/qa_capture.mjs`. Use one
  working folder per character and run the commands inside it.

## Cost and time (2K, 3:4, measured)

| Tier | Calls | Billed | Layer generation (4 in parallel) |
| --- | --- | --- | --- |
| standard (default) | master 1 + cutout 1 + 10 parts + 0 to 1 extras = 12 to 13 | $0.72 to $0.79 | about 100 s |
| lite | master 1 + cutout 1 + 7 parts = 9 | about $0.49 | about 55 s |
| uploaded image | plus 1 normalize pass | +$0.06 | +35 s |

Each call is $0.05 to $0.076 and 24 to 56 s. The API `layers` budget is an estimate. Set `APPROVED_USD` to the approved amount. Allow for calls already in flight. Check
the ledger `evolink-tasks.jsonl` before re-generating anything.

## Workflow

### 0. Pick a tier
- **standard** (default): closed eyes, brows and an open mouth, so the character can talk
- **lite**: looks around and blinks only; there is no open-mouth layer, so the page hides Talk mode
- Twin tails, long locks, headwear, headphones, hats or tails that should sway on their own: add `extras`
  to the profile (step 2)

### 1. Get `master.png` (1752x2336)
- **From an idea**: write an English master prompt from the user's idea (any language) using the master
  template in [references/layer-prompts.md](references/layer-prompts.md), then
  `node --env-file=.env $P generate --out master.png --background opaque --prompt "..."`
- **From an image**: `node $P prepare --input <image> --out input/prepared.png`. If it reports
  `flatBackground: false`, or the character is not front-facing, a hand covers the face, or it holds
  something, run the normalize template: `generate --ref input/prepared.png --out master.png ...`.
  A front-facing image on a flat background can be used as the master directly.
- **Look at the master before going on**: front-facing, both eyes open and not covered by bangs, no hands
  near the face, flat background. If not, generate it again; do not split a flawed master.

### 2. Write `profile.json`
Fill it in after looking at the master; fields are documented in
[layer-prompts.md](references/layer-prompts.md#profilejson).
- `name` / `intro`: Chinese, English and Japanese, for the page card and title
- `faceBox`: `{cx, cy, w}` normalized to the master, framing the whole head (hair top, headwear, chin),
  usually `w` 0.45 to 0.55. **Required**: the 7 face layers are generated on this zoomed crop and pasted
  back. On a full canvas, Nano Banana 3 tends to enlarge a small bald head and the layer no longer lines up.
- `extras`: one entry per part that sways on its own (`role`: `hair_tail` / `accessory_head` /
  `accessory_body`; `z`: `behind_back_hair` / `behind_body` / `above_body` / `above_front_hair`)
- `baseline`: skin and jawline notes that keep the face layer from drifting in colour
- For a very detailed rig (separate arms, side locks, ahoge, ribbon knot and tails), follow
  [Fine split](references/layer-prompts.md#fine-split-17-parts): about 9 more calls

### 3. Plan and generate the layers
```bash
node $P plan --profile profile.json --out plan.json           # writes reports/face-crop-preview.jpg: check the red box covers the head
node --env-file=.env $P layers --plan plan.json --concurrency 4 --budget "${APPROVED_USD:?Set the approved budget in USD}"
```

### 4. Post-process, audit, contact sheets
```bash
node $P clean --plan plan.json && node $P lock --plan plan.json
node $P calibrate --plan plan.json --profile profile.json
node $P audit --dir . ; node $P sheet --plan plan.json
```
- Do not continue past a **FATAL**. Use the "failure → fix" table in [references/qa.md](references/qa.md);
  usually only that one layer is redone: move the bad file to `layers/rejected/`, run
  `layers --only <id> --force`, then rerun from `clean`.
- Judge every **WARN** by eye and mention it in the hand-off.
- Always look at `sheets/layers-breakdown.jpg` and `sheets/recomposite-vs-master.jpg` (a normal
  re-composite difference is 1 to 2.5 out of 255).

### 5. Build and browser QA
```bash
node $P build --dir .                                          # -> dist/index.html (add --height 2336 for full detail, --ui classic for the old UI)
node $Q --html dist/index.html --out qa --video                # screenshot matrix + qa.json + demo video
```
Look at every one of `qa/R2-turn-matrix.jpg`, `R3-gaze.jpg`, `R4-eyes-mouth.jpg`, `R4b-expressions.jpg`,
`R5-layers-exploded.png`, `R6-languages.jpg`, `R7-mobile-ja.png`. `qa.json` must show no errors. What to
look for: [qa.md](references/qa.md#browser-qa).

### 6. Hand-off
- `dist/index.html`: one file, no network requests, opens by double-click or from any static host
- A short note: tier, number of calls and cost (`node $P cost --ledger evolink-tasks.jsonl`), audit result,
  remaining WARNs, known limits
- For promo or tutorial material: `qa/demo-1080p.mp4`, `R5-layers-exploded.png`,
  `sheets/layers-breakdown.jpg`, `sheets/recomposite-vs-master.jpg`

## Rules
- Every layer is generated with the master as reference, at the master's size. Never hand-edit files in
  `layers/raw/`; fix by re-generating or by changing a deterministic script.
- Colour lock (`lock --color-lock`) is off by default: in testing it printed ghosts of upper-layer edges
  onto lower layers.
- An extra's `removeHint` is added to part layers only, never to the cutout or the edit layers (otherwise
  the accessory disappears from the silhouette).
- Runtime changes are documented in [references/runtime.md](references/runtime.md). New UI text needs all
  three languages.
- Never call the result "official Live2D" or "a Cubism model"; say "Live2D-style web character" and
  "split into layers by Nano Banana 3".

## Known limits
- Nano Banana 3 does not follow framing ratios well (asked for a face one third of the width, got 22 to 30%).
  The runtime frames a bust-up shot on phones anyway.
- When the master has half-closed eyes, the top of the iris can come out flat (audit A4 WARN); it only
  shows when the character looks fully down.
- An accessory layer sits on top of the hair, so strands that hang in front of it in the master get covered
  (the headphones test). A full fix would split the accessory into a front and a back layer.
- The head turns about ±20 degrees in 2.5D; no profile views, body turns or arm motion.
