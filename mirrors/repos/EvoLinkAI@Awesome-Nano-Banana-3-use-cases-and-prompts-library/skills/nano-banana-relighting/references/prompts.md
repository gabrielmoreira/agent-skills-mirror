# Prompts

All calls go through `scripts/nb3_generate.py` (EvoLink, model `gemini-nano-banana-3`). Edits use `src/base.png`
as the only reference and `background: opaque`. `relight_build.py prompts` writes the switch-off and map prompts
for you from `scene.json`; this page is for the scene image, for re-rolls and for adjusting wording.

## Contents
- [Scene from one sentence](#scene-from-one-sentence)
- [Daytime photo to night](#daytime-photo-to-night)
- [Switch one light off](#switch-one-light-off)
- [Material maps](#material-maps)
- [Failure patterns](#failure-patterns)

## Scene from one sentence

Name every light, its colour and its place, and ask for separate light pools. Five or six lights read best; more
than eight crowds the frame and the panel.

```text
Photorealistic night photograph, wide 16:9, eye-level, of <place> during <weather>. <surface notes: wet asphalt
with puddles / polished wood counter with reflections>. Exactly <N> distinct light sources, each clearly separated
in the frame and each casting its own visible pool of light: (1) <fixture, colour, position>; (2) ...; (N) ....
<props that catch light>. Natural cinematic exposure, no people, no readable text.
```

Tested: a rainy Tokyo back street with six lights; a coffee bar after closing with five (pendant, desk lamp, neon,
shelf LED strip, candle). Ask for wet or glossy surfaces: reflections are what make switching a light feel real.

## Daytime photo to night

```text
Edit the attached photo into the same scene at night, about an hour after sunset. Keep the camera, framing and every
object exactly where they are. Switch on <list each fixture and its colour>; each casts its own pool of light on
the surfaces around it. The sky is deep blue-black. Output the full photo.
```

## Switch one light off

The template `relight_build.py prompts` uses (`{what}` is the light's `off_hint`):

```text
Edit the attached photo. Switch OFF only {what}. It becomes an unlit fixture, and every bit of light it was casting
disappears too: its glow, its halo, the pool of light it threw on nearby walls, floor and ground, and its reflections
on wet or glossy surfaces. Every other light in the scene stays exactly as bright as it is. Change nothing else:
same camera, same framing, same composition, same objects, same weather, same pixel positions. Output the full photo.
```

Write `off_hint` as fixture + position + unlit look:
- "the tall warm orange street lamp on the utility pole at the upper left"
- "the two glowing drink vending machines in the center (their fronts become dark, unlit panels)"
- "the pink neon coffee-cup sign on the brick wall in the center (the glass tubes become unlit, pale tubes)"
- "the lit candle in the glass holder on the small round table at the lower left (the flame is gone, the wick is unlit)"

Each edit is independent (always from `base.png`, never chained), so errors do not accumulate. Measured alignment:
under 0.02 px shift across 11 edits.

## Material maps

Written by `relight_build.py prompts` (see `MAP_PROMPTS` in the script); adapted from the five-map recipe
@m4lkxx published. Albedo: flat, unlit, shadowless colours. Normals: camera-space RGB (red right, green up, blue
toward the camera). Depth: white near, black sky. Roughness: black glossy (glass, puddles, wet asphalt, metal),
white matte. NB3 often mirrors the normal map's x axis; `extract` detects that against the depth map and flips it.

## Failure patterns

| Symptom (in `layers_sheet.jpg` / report) | Cause | Fix |
| --- | --- | --- |
| `emitter_drop` under 0.35, the lamp still glows in the dark plate | the model dimmed but did not switch it off (common with LEDs and signs) | delete `off/<id>.png`, strengthen `off_hint` with the unlit look ("becomes a dark grey plastic disc"), re-run the batch |
| a light tile contains another lamp | the model dimmed a neighbour too | usually removed automatically (other lights' emitters are cut from each layer); if a neighbour's *pool* is in the tile, re-roll |
| whole-frame faint glow in a tile, `exposure_gain` far from 1.0 | the edit shifted overall exposure | handled by the per-channel gain fit; if a gain hits the 0.8 / 1.25 clamp and the tile looks wrong, re-roll |
| a light's tile is nearly empty, `energy_x1000` under 0.3 | the light is tiny or was not in the picture | drop that light from `scene.json`, or group it with a neighbour |
| ghost of a small flame or reflection in the dark plate | detail thinner than the smoothing radius | kept automatically by the fine-detail pass; if still visible, re-roll the off image |
| the orb floods a near wall | depth map too flat near the camera | lower `standoff` in the viewer, or set `"camera": {"near": 1.0, "far": 60}` in `scene.json` and rebuild |
