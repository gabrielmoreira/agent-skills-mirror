---
name: nano-banana-25d-poster
description: >-
  Turns one image (product photo, portrait or illustration) into a 2.5D motion poster: Nano Banana 3
  (through EvoLink) splits it into 3-5 native transparent PNG layers, a local renderer makes a 60fps
  parallax video, and the layers ship alongside it. When the user supplies a product or copy, it also
  renders a 3D text poster video with the headline tucked behind the subject (Chinese, Japanese or
  English). Use when the user asks for a "2.5D poster", "2.5D video from this image", "parallax video",
  "split this image into layers and animate it", "3D text poster", or "text behind the subject motion
  poster" (2.5D 海报、视差视频、分层动起来). Not for parallax websites (nano-banana-parallax),
  animated characters (nano-banana-live2d), or static e-commerce image sets (nano-banana-ecom-layers).
license: MIT
metadata:
  homepage: https://github.com/EvoLinkAI/Awesome-Nano-Banana-3-usecases-library
  author: cheercheung (EvoLink adapter); maobao-ai (original renderers)
  origin: https://github.com/maobao-ai/banana3-25d-parallax , https://github.com/maobao-ai/banana3-3d-poster
  version: "1.2.0"
  model: gemini-nano-banana-3 via EvoLink
---

# Nano Banana 3 → 2.5D Motion Poster

**Input:** one image. Optional: product name, selling points, price, language (only these trigger the text version).

**Output**, all inside the task folder:
- `output/parallax_25d.mp4`: parallax video, 9:16, 1080×1920, 60fps, 8 s seamless loop, no text.
- `layers/L1.png … LN.png` and `output/layers.zip`: the layer assets. L1 is an opaque plate; L2 onwards are transparent PNGs, ordered far to near. `layers/FG.png` is an added near-lens layer, and `depth/depth.png` is the depth map the renderer bends the layers with.
- Text version (optional): `output/poster_25d.mp4`, 12 s, with the headline behind the subject, selling points in front, and a finale where the layers fan apart.
- `qa/` check sheets, `prompts.json` with the layer prompts, and `evolink-tasks.jsonl` with the cost of every call.

The scripts live in `{skill_dir}/scripts/`, written `S={skill_dir}/scripts` below. The Python scripts carry uv inline dependencies, so run them with `uv run $S/<script>.py`. The renderers are adapted from maobao-ai's MIT projects; see `LICENSE` and `NOTICE`.

## Connect EvoLink before generating

On setup or first generation, check only whether `EVOLINK_API_KEY` (also accepts `EVOLINK_AI_API`) is set in the process or in a private file the user selected. For MCP, check the host agent’s EvoLink tools with a free `get_model` lookup. Reuse the user's chosen route, otherwise use an existing key first, then connected MCP. Local rendering and QA require neither.

If neither route is ready, offer both links below in the user’s language and pause generation. When setup is complete, resume the original request.
- [Create an EvoLink API key](https://evolink.ai/dashboard/keys?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-25d-poster_key). Have the user set it locally or fill a copy of `.env.example` outside the repository. For a file, put `--env-file /path/to/.env` before `one` or `batch`. Never request the key in chat, display it, or include it in outputs.
- [Connect EvoLink MCP](https://evolink.ai/mcp?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-25d-poster_mcp). With the user’s consent, add `https://mcp.evolink.ai/mcp` in the agent and sign in by browser. In Codex, use `codex mcp add evolink --url https://mcp.evolink.ai/mcp` only if missing. For an existing connection that needs authentication, use `codex mcp login evolink` or Claude Code's `/mcp` menu. No API key is needed for this route.

Before spending on either route, agree on the output and cost or batch budget. Setup alone authorizes no paid calls. Do not switch routes on a failure or resubmit an unresolved task.

### With a connected MCP agent

Use the following procedure **instead of** the API generation commands below. Keep all local steps.

Run `uv run $S/nb3_generate.py --mcp-plan one …` with the same single-image arguments, or `uv run $S/nb3_generate.py --mcp-plan batch --jobs <task>/prompts.json` for layers. Keep the per-layer references, size and transparency.

1. The planner runs offline and emits one JSON object per missing output. Empty output after a successful run means nothing is pending. Check `get_model` for the requested model (default `gemini-nano-banana-3`). Confirm the required settings are supported.
2. Upload the intended `refs` in order with `upload_file` or `prepare_upload` and `get_upload`. Put their URLs in `input.image_urls` only when present. Send only `model` and `input` to `estimate_cost`. Show settings and cost and wait for approval unless an approved batch covers them. Stop if the cap cannot be checked.
3. Call `generate_image` once with those exact arguments. Use a ready result or poll `get_task` with the returned ID. On interruption recover the task before retrying. Save the verified image to `out` (create parent folders, preserve alpha). Never forward credentials to download URLs.
4. Append one JSON line to `ledger` with `out`, `task_id`, `model`, `usage` and actual `usd` when reported. Mark missing costs unknown and do not rely on summed ledger totals when charges are missing. Recheck the remaining budget and inspect results before proceeding.

## 0. Prerequisites

- **Local tools:** `uv`, `ffmpeg` and `curl`. The text version also needs Node 18+. Its render pulls `hyperframes@0.10.33` through `npx` and needs network access to Google Fonts.
- **Cost:** a 2K image costs about $0.05. A typical poster takes 6 calls (1 extend + 3 layers + depth map + near foreground), about $0.30. Tell the user before going past 10 calls.

## 1. Create the task and inspect the image

```bash
uv run $S/init_task.py --image "<image>" --base-dir ./25d-poster-tasks --ratio 9:16
```

If `needs_extend` comes back true, the aspect ratio is wrong or the long side is under 1600px: do step 2 first. If it is false, the script has already written the source as `hero.png`; go to step 3.

Either way, look at the image yourself and note four things: what the subject is, which depth planes exist (background, subject, near foreground), whether liquid or smoke is attached to the subject, and whether there is free space above the subject for a headline.

## 2. Extend the image (only when needed)

Use the source as the reference and produce a 9:16, 2K `hero.png`. Keep the subject unchanged, extend upward into calm empty space (where the text version puts its headline), and add one or two near-foreground elements that can become their own layer. The prompt template is in [layering.md](references/layering.md#extending-the-image).

```bash
uv run $S/nb3_generate.py one --ref <task>/source.png --ratio 9:16 --size 2K --background opaque \
  --prompt "<extend prompt>" --out <task>/hero.png
```

Check the result: if the face, hands or product changed, re-roll before going further. Keep the product inside the central 85% of the frame: the parallax render zooms in by about 1.16x, so anything touching an edge gets cut off.

## 3. Plan the layers and write `prompts.json`

Let the picture's real depth decide the count: usually 3 layers, at most 5. Never split one surface just to add a layer.
- **L1:** an opaque plate, with every subject removed and the background filled in behind them.
- **L2 onwards:** one transparent PNG per depth plane, ordered far to near.
- **Depth map** (`depth/depth.png`, opaque, always): a grayscale depth map of `hero.png`, white = near. Without it every layer moves as a flat card and the result reads as a pan, not 2.5D.
- **Near foreground** (`layers/FG.png`, transparent, recommended): one or two elements that are not in the picture, very close to the lens at the frame corners (milk droplets, feathers, leaves, petals). It is the strongest depth cue, and the only one on a plain studio backdrop.

How to word each layer, and which wordings fail, is in [layering.md](references/layering.md). The format:

```json
{"ratio": "9:16", "size": "2K", "layers": [
  {"id": "L1", "out": "layers/L1.png", "background": "opaque", "ref": "hero.png", "prompt": "..."},
  {"id": "L2", "out": "layers/L2.png", "background": "transparent", "ref": "hero.png", "prompt": "..."},
  {"id": "L3", "out": "layers/L3.png", "background": "transparent", "ref": "hero.png", "prompt": "..."},
  {"id": "depth", "out": "depth/depth.png", "background": "opaque", "ref": "hero.png", "prompt": "..."},
  {"id": "FG", "out": "layers/FG.png", "background": "transparent", "ref": "hero.png", "prompt": "..."}]}
```

## 4. Split the layers

```bash
uv run $S/nb3_generate.py batch --jobs <task>/prompts.json
```

- The script runs at most 3 calls at a time, and starts the next batch only after the current one finishes.
- On HTTP 429 or 503 it stops at once, without retrying, and keeps the layers already made.
- Re-running the same command generates only the layers that are still missing. To redo one layer, delete its PNG and run it again.

## 5. Check and repair the layers

```bash
uv run $S/layers_qa.py check --task-dir <task>
```

Read `qa/layers_sheet.png` and the JSON report:
- **`composite_mean_diff`** is the mean difference between all layers stacked back together and `hero.png`. Below 5 passes. Between 5 and 10, look at the sheet: if the only change is that L1 repainted the background and the stack still reads as one picture, accept it. Above 10, redo the worst layer.
- **Every layer's `ok` must be true:** L1 has to be opaque, and every other layer has to contain real transparency.
- **Dropped ground shadows:** NB3 usually removes the subject's ground shadow together with the subject, so the stack looks as if the subject is floating, and a bright patch shows when the camera moves. Put the original pixels back into L1 everywhere outside the foreground layers, and carry the shadow under the subject:
  ```bash
  uv run $S/layers_qa.py sync-plate --task-dir <task>
  ```
  Run it on every task whose subject stands, sits or rests on a visible surface. It also undoes any background repainting outside the subject.
- **Elements attached to the subject:** milk on a mug, foam on a glass, smoke from a hand. On their own layer they slide off the subject as soon as the camera moves. Merge the attached parts back into the subject layer, and leave only the airborne parts in front:
  ```bash
  uv run $S/layers_qa.py merge-attached --task-dir <task> --src L3 --into L2
  ```

## 6. Render the parallax video (default deliverable)

Copy the template from [layering.md](references/layering.md#scene_configjson) into `<task>/scene_config.json`, then:

```bash
uv run $S/render_parallax.py --config <task>/scene_config.json
```

The template orbits the camera around the subject (`pivot_z`): the subject holds still while the background and the near foreground swing past it on opposite sides. Every layer with a `depth` block bends by the depth map. In `qa/qa_video_keyframes.png`, and in one full-resolution frame at 2 s, check four things:
- no black borders at the frame edges;
- nothing attached to the subject drifts away from it, and feet stay planted on the ground;
- no foreground layer shows its cut edge inside the frame;
- hair and other thin edges are not smeared or wavy (if they are, lower that layer's `relief` or raise `smooth`).

## 7. Text version (only when the user gives a product or copy, or asks for a poster)

Follow [text-poster.md](references/text-poster.md):
1. Write `poster_config.json` and a vertical stylesheet.
2. Render a draft and pull keyframes to check where the headline sits and whether it reads.
3. Show the user the preview frames.
4. Render the 60fps final only after the user confirms.

Mark every brand name or price you made up as a placeholder when you deliver.

## 8. Deliver

```bash
uv run $S/layers_qa.py pack --task-dir <task>
```

In your reply, give:
- the video path(s);
- the paths of `layers.zip` and `layers/`;
- the layer count and what each layer holds;
- the call count and total cost (sum `usage.cost.usd` in `evolink-tasks.jsonl`);
- anything that is a placeholder or did not pass a check.

Evaluation scenarios are in [evals.md](references/evals.md).
