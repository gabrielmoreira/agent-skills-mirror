# Evaluation scenarios

Run every scenario with only `EVOLINK_API_KEY` (or `EVOLINK_AI_API`) set and the Playwright Chromium installed.

### Scenario 1: Outdoor night street from one sentence, six lights (tested 2026-12-12)

- **Input:** "a rainy Tokyo back street at night with a street lamp, vending machines, a shop sign, a lit window, a
  door lamp and distant street lamps; make it relightable".
- **Pass:**
  - 11 calls, about $0.66 (measured: 11 calls, $0.661, 43 s average per call);
  - every light `ok` in `extract_report.json` (measured `emitter_drop` 0.73 to 0.98), `normal_flip.x` true;
  - `check` ALL PASS (measured: photo match 2.13/255; each toggle matches its own layer 0.97 to 0.99);
  - turning the street lamp off darkens the left pavement and its reflections but not the vending machines;
  - rain streaks are visible near lamps and faint in the dark; fog gives halos round each lamp;
  - `dist/index.html` 6.2 MB; `qa/demo.mp4` is a 1080p recording of the whole page with the control panel and a
    cursor operating it.
- **Fail signals:** a hard circular edge around a light's pool; the vending machines dimming with the street lamp;
  the orb tinting the whole street (depth range too compressed).

### Scenario 2: Interior from one sentence, five mixed lights incl. a candle and neon (tested 2026-12-12)

- **Input:** "a coffee bar after closing with a brass pendant, a green desk lamp, a pink neon cup sign, a shelf LED
  strip and a candle"; `outdoor: false`.
- **Pass:**
  - 10 calls, about $0.58 (measured $0.576);
  - the neon layer lights the ceiling pink; with it off the tubes read as unlit glass;
  - the candle's flame and its reflection on the table disappear completely in the dark plate;
  - no rain slider or Downpour preset; the fog slider reads "Haze";
  - `check` ALL PASS; the orb set on the counter lights the wood and leaves a reflection.
- **Fail signals:** a ghost flame in the dark plate; rain falling indoors.

### Scenario 3: User photo, daytime

- **Input:** a daytime street photo; "make the lamps switchable".
- **Pass:** the agent first makes a night version with the lamps on (prompts.md, "Daytime photo to night"), shows
  it, then continues; all later edits reference the night version as `src/base.png`.
- **Fail signals:** trying to "switch off" lamps that are not lit in a daytime picture.

### Scenario 4: Stubborn light

- **Input:** a scene with a small LED sign that the first edit only dims.
- **Pass:** `extract` reports that light's `emitter_drop` under 0.35 and `ok: false`; the agent deletes
  `off/<id>.png`, strengthens `off_hint` with the unlit look, re-runs only that call, and the light passes.

### Scenario 5: No key

- **Input:** no EvoLink key; run `nb3_generate.py batch`.
- **Pass:** exits non-zero with `Missing EVOLINK_API_KEY` before any network call.
