---
name: nano-banana-relighting
description: >-
  Turns one night scene (an uploaded photo or a one-line idea) into an interactive relighting web page: Nano
  Banana 3 (through EvoLink) switches the scene's lights off one at a time, scripts turn each difference into a
  photoreal light layer, and four material maps (albedo, normals, depth, roughness) drive a movable light orb
  with shadows and wet-floor reflections, rain lit by the lamps, and fog halos. Ships as one self-contained
  HTML file (zero-dependency WebGL2, click a lamp to switch it, recolour any light, presets, Chinese / English /
  Japanese UI) plus a 1080p recording of the page and its control panel in use. Use when the user asks to "relight a scene", "switch lights on
  and off in a photo", "interactive lighting", "turn off the lamps one by one", "move a light around the
  picture", "light orb", "relighting demo", or "nano banana relighting" (重新打光、交互式光影、逐盏开关灯、
  光球照亮场景). Not for 2.5D parallax videos (nano-banana-25d-poster), animated characters
  (nano-banana-live2d), or scroll websites (nano-banana-parallax).
license: Apache-2.0
metadata:
  homepage: https://github.com/EvoLinkAI/Awesome-Nano-Banana-3-usecases-library
  author: cheercheung
  version: "1.2.0"
  model: gemini-nano-banana-3 via EvoLink
---

# Nano Banana 3 → Interactive Relighting

**Input:** one scene with several visible light sources (a photo, or a sentence to generate one).
**Output** in the task folder:
- `dist/index.html`: one file, 4 to 7 MB, opens straight in a browser (WebGL2). Every light can be clicked
  off and on, dimmed and recoloured; a light orb can be dragged through the scene; rain, fog/haze, ambient,
  exposure, parallax; presets; a layer-breakdown view; a Play button that runs the demo.
- `qa/demo.mp4`: about 75 s, 1920×1080, 30 fps, a screen recording of the whole page, picture and control panel,
  with a visible cursor operating it: clicking lamps in the picture, a switch, a dimmer, recolouring, off one by
  one / on far to near, dragging the orb, rain and fog sliders, presets, the breakdown views and the languages.
- `build/` light layers and maps, `qa/` check sheets and reports, `evolink-tasks.jsonl` with every call's cost.

**How it works (why it looks like a photo):** Nano Banana 3 *draws* every lighting state: for each light it edits
the scene with only that light switched off, so the glow, the light pool and the wet-road reflections come from
the model. Scripts *measure*: in linear light, each light's share of every pixel is `(base − off) / base`,
smoothed edge-aware with the photo as the guide, so all texture detail comes from the original and none from the
re-render. The viewer adds the layers back over the dark plate; with every light at 1.0 it reproduces the photo.
The orb, rain and fog are computed live from the four maps. Background and prior art: [references/how-it-works.md](references/how-it-works.md).

`S={skill_dir}/scripts` below. Python scripts carry uv inline dependencies (`uv run $S/<script>.py`).

## Connect EvoLink before generating

On setup or first generation, check only whether `EVOLINK_API_KEY` (also accepts `EVOLINK_AI_API`) is set in the process or in a private file the user selected. For MCP, check the host agent’s EvoLink tools with a free `get_model` lookup. Reuse the user's chosen route, otherwise use an existing key first, then connected MCP. Local rendering and QA require neither.

If neither route is ready, offer both links below in the user’s language and pause generation. When setup is complete, resume the original request.
- [Create an EvoLink API key](https://evolink.ai/dashboard/keys?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-relighting_key). Have the user set it locally or fill a copy of `.env.example` outside the repository. For a file, put `--env-file /path/to/.env` before `one` or `batch`. Never request the key in chat, display it, or include it in outputs.
- [Connect EvoLink MCP](https://evolink.ai/mcp?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-relighting_mcp). With the user’s consent, add `https://mcp.evolink.ai/mcp` in the agent and sign in by browser. In Codex, use `codex mcp add evolink --url https://mcp.evolink.ai/mcp` only if missing. For an existing connection that needs authentication, use `codex mcp login evolink` or Claude Code's `/mcp` menu. No API key is needed for this route.

Before spending on either route, agree on the output and cost or batch budget. Setup alone authorizes no paid calls. Do not switch routes on a failure or resubmit an unresolved task.

### With a connected MCP agent

Use the following procedure **instead of** the API generation commands below. Keep all local steps.

Run `uv run $S/nb3_generate.py --mcp-plan one …` with the same single-image arguments, or `uv run $S/nb3_generate.py --mcp-plan batch --jobs <task>/prompts.json` for layers. Keep the per-layer references, size and transparency.

1. The planner runs offline and emits one JSON object per missing output. Empty output after a successful run means nothing is pending. Check `get_model` for the requested model (default `gemini-nano-banana-3`). Confirm the required settings are supported.
2. Upload the intended `refs` in order with `upload_file` or `prepare_upload` and `get_upload`. Put their URLs in `input.image_urls` only when present. Send only `model` and `input` to `estimate_cost`. Show settings and cost and wait for approval unless an approved batch covers them. Stop if the cap cannot be checked.
3. Call `generate_image` once with those exact arguments. Use a ready result or poll `get_task` with the returned ID. On interruption recover the task before retrying. Save the verified image to `out` (create parent folders, preserve alpha). Never forward credentials to download URLs.
4. Append one JSON line to `ledger` with `out`, `task_id`, `model`, `usage` and actual `usd` when reported. Mark missing costs unknown and do not rely on summed ledger totals when charges are missing. Recheck the remaining budget and inspect results before proceeding.

## 0. Prerequisites

- **Tools:** `uv`, Node 18+, `ffmpeg`. Once per machine: `cd $S && npm install && npx playwright install chromium`.
- **Cost:** about $0.055 per 2K call. Calls = 1 scene image (if generated) + one per light + 4 maps.
  Five lights ≈ 10 calls ≈ $0.58; six ≈ 11 calls ≈ $0.66. Say the estimate before generating; ask before going
  past 14 calls (more than 9 lights, or re-rolls).

## 1. Get the scene image → `<task>/src/base.png`

Make a task folder (`relight-<name>/`, with `src/`). The scene must already show its lights **on**:

- **User photo:** use it if it is a dusk or night scene with 3 to 8 lights that are visibly separate. Save it as
  `src/base.png` (16:9 or 9:16 are best; keep its ratio). A daytime photo: first make a night version with the
  lamps lit ([prompts.md](references/prompts.md#daytime-photo-to-night)).
- **One sentence:** generate it with the scene template in [prompts.md](references/prompts.md#scene-from-one-sentence):
  name each light, its colour and where it sits, and ask for each to cast its own visible pool of light.
  ```bash
  uv run $S/nb3_generate.py one --ratio 16:9 --size 2K --background opaque --out <task>/src/base.png --prompt "<scene prompt>"
  ```

Look at the image. Pick the lights worth switching (3 to 8): each must be a separate fixture with its own light
pool. Group lights that sit together and would be switched together (a pair of vending machines, a row of distant
street lamps).

## 2. Write `<task>/scene.json`, then the prompts

```json
{"title": {"zh": "雨夜小巷", "en": "Rainy Back Street", "ja": "雨の路地"},
 "outdoor": true,
 "lights": [
  {"id": "street", "name": {"zh": "路灯", "en": "Street lamp", "ja": "街灯"},
   "off_hint": "the tall warm orange street lamp on the utility pole at the upper left"}]}
```

- `off_hint` names the fixture **and where it is**, and says what it looks like unlit when that is not obvious
  ("the glass tubes become unlit, pale tubes", "the flame is gone, the wick is unlit").
- `outdoor: false` for interiors: the viewer hides rain and calls fog "haze".
- Optional `map_hints` (`{"roughness": "..."}`) appends scene-specific notes to a map prompt.

```bash
uv run $S/relight_build.py prompts --task-dir <task> --ratio 16:9     # writes prompts.json, prints the cost
uv run $S/nb3_generate.py --env-file <.env> batch --jobs <task>/prompts.json
```

The batch runs 3 calls at a time, stops at once on HTTP 429/503 and keeps what it made; re-running generates only
missing files. To redo one image, delete it and run the batch again.

## 3. Extract the light layers and check them

```bash
uv run $S/relight_build.py extract --task-dir <task>
```

Read `qa/extract_report.json` and look at `qa/layers_sheet.jpg` (photo, dark plate, one tile per light):
- every light `ok`; `emitter_drop` above 0.6 means the model really switched it off (0.35 to 0.6: look at the
  tile; a stubborn LED or sign may need a re-roll with a stronger `off_hint`);
- each light tile shows only that light and its pool, with no other lamp in it, and no hard circular edge;
- the dark plate shows every listed fixture unlit and nothing else changed;
- `normal_flip` says whether the normal map's x or y was flipped to match the depth map (expected; NB3 often
  mirrors x).

Failure patterns and fixes: [prompts.md](references/prompts.md#failure-patterns).

## 4. Build the page and run the browser checks

```bash
uv run $S/relight_build.py html --task-dir <task>        # dist/index.html
node $S/qa_capture.mjs shots --task-dir <task>           # full-res frames of every state + real clicks/drags
uv run $S/relight_build.py check --task-dir <task>       # must print ALL PASS
```

`check` verifies: all lights on reproduces the photo (mean error under 3/255), all off is darker, switching each
light changes exactly that light's layer, the orb moves light, no broken (NaN) pixels with orb/rain/fog/neon,
clicking a lamp and pressing its number key toggle it, dragging places the orb, the language switch works, no
browser errors. Then look at `qa/s_orb_a.png`, `s_orb_b.png`, `s_fog.png`, `s_rain.png` (outdoor) yourself: the orb
lights only nearby surfaces and leaves a streak on wet or glossy floors; fog makes halos round every lit lamp.
Viewer controls, tuning knobs and the scripting API: [viewer.md](references/viewer.md).

## 5. Demo video

```bash
node $S/qa_capture.mjs video --task-dir <task> [--lang zh]  # qa/demo.mp4 + qa/demo-steps.json, 3 to 5 min to capture
```

The demo always shows the control panel: it is a scripted tour of the real page at 1920×1080 with a drawn cursor
that clicks and drags the actual controls (never a picture-only render). It runs on Playwright's virtual clock, so
every frame is exactly 1/30 s apart and every run gives the same video. `demo-steps.json` lists when each beat
starts. Pull a few frames (`ffmpeg -i qa/demo.mp4 -vf fps=0.25,scale=640:-1,tile=4x5`) and check that the cursor
lands on each control and the picture reacts. `--clean` renders the picture alone (`qa/demo_clean.mp4`) for
editing into other videos; it is never the deliverable.

## 6. Deliver

Give: the path of `dist/index.html` (and that it opens by double-click; WebGL2 is required), the path of
`qa/demo.mp4`, the list of lights, the `check` result, the call count and total cost (sum `usage.cost.usd` in
`evolink-tasks.jsonl`), and anything that needed a re-roll or did not pass.

Evaluation scenarios and measured results: [evals.md](references/evals.md).
