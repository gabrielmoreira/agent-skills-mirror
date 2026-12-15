# Light: three presets, and your own

raea has no default light path. Each project picks what it needs and changes it: raster for a game that must run
anywhere, baked for a game whose light holds still, traced for a film or a room that has to read as real. Realism is
the ceiling here, not a requirement. The three presets below are starting points made of ordinary passes, so anything a
preset does a project can copy, drop or replace with a pass of its own (3d/passes.md).

## What to do

- Pick by what the shot needs, and measure rather than guess: `raea light check SCENES.json -o DIR --paths
  raster,raster-real,gi` draws each scene on each path, scores it against the same frame path-traced and prints each
  path's distance and frame time. tools/bench/light/scenes.json is the bench, and a scene of your own is one more row.
- **Realistic raster**: `<Camera3d realistic>`. Ambient occlusion at high quality, natural bloom, SMAA, and shadows on
  every light. It's the measured best raster (the trailer room 7.68 -> 6.67 against the path tracer), it runs on any
  GPU, and it costs a few milliseconds. `realistic={["ssao", "bloom"]}` takes only the parts named (ssao, contact,
  ssr, bloom, taa, smaa). An effect the camera already has (its own `<Bloom>`) is kept.
- **Traced**: `<Camera3d traced>`. raea's own real-time global illumination: a world-space radiance cache that rays
  keep updating, read by probes on screen. It lights with the sun, the sky, emissive surfaces and point and spot
  lights, and bounces between them, diffuse and glossy (a glossy surface reflects the room in its own roughness;
  `RAEA_GI_GLOSSY=off` leaves that out, `=show` draws it alone). It traces on hardware rays where the GPU has them (Apple silicon, RTX) and on
  raea's software rays elsewhere, slower but the same light. Put `realistic` beside it for the raster preset's AO,
  bloom and SMAA on top: `<Camera3d traced realistic>`. A camera without the prop stays raster.
- **Baked**: converge the traced light once and save it, then play from the file. Render the shot traced with
  `RAEA_GI_BAKE=shot.radiance:N` (after N updates of the cache: the sunroom's bake at 50 held frame 0 at its converged error), then run with
  `RAEA_GI_RADIANCE=shot.radiance`. The cache is loaded at the first frame and held, so the light costs only the probes
  and the screen pass, and frame 0 is already converged. The file records the light it was baked under and the cell
  rule: change the sun or the cell size and it's refused loudly, so bake again.
- **Your own**: any of these plus a pass you write, or a pass in place of one. A lighting term, fog, a grade or a
  stylised shade is a `tslPass` in TSL or a `<FramePass>` in WGSL, placed after the main pass, before tone mapping or
  after it, reading the frame, depth and normals. Every pass, yours and raea's, is listed per camera at the start of a
  render (`raea: camera ... passes: depth prepass > normal prepass > gi > main > [crease] > bloom > tonemap`)
  and timed by name with RAEA_STATS=bevy_passes, a table at the run's end (GPU time on NVIDIA; the Mac times only each pass's CPU encoding,
  because Metal can't take timestamps inside a pass). See 3d/passes.md.
- The converged still to compare against is `<Pathtracer samples={N} />` on the camera: N paths a pixel, averaged. It
  lights with the sun, the sky, emissive surfaces and fog volumes, on hardware rays or raea's software rays. Use it for
  a reference frame and for a film whose shots hold still long enough; it isn't for a game.

## Each preset, written out

A preset is a list of passes, so you can write it out, take parts away and put your own in. `passes` on the camera names
the built-ins it keeps (3d/passes.md); one left out is off whatever the preset put on. To change how a built-in
draws, copy its shader into the project's `engine-shaders/` (an empty file there is filled with raea's own).

| preset | its passes, in order | written out | shader to start from |
|---|---|---|---|
| realistic raster | depth and normal prepass > ssao > main > bloom > tonemap > smaa | `<Camera3d realistic passes={["ssao", "bloom", "smaa", "tonemap"]}>` | `raea_sys_framepass/builtin/ssao.wgsl`, `bloom_down.wgsl`, `bloom_up.wgsl` (3d/passes.md) |
| traced | depth and normal prepass > gi (the cache's update, then the probes on screen) > main > tonemap | `<Camera3d traced passes={["gi", "tonemap"]}>` | `raea_sys_gi/screen.wesl`, `raea_sys_rt/cache.wesl` |
| baked | as traced, the cache loaded from a file and held | as traced, with `RAEA_GI_RADIANCE=shot.radiance` | as traced |
| your own | any of the above, a built-in left out, your pass in its place | `<Camera3d realistic passes={["bloom", "smaa", "tonemap"]}>` with your `<FramePass at="after-main">` | 3d/passes.md |
| your own light | a pass of yours writing `indirect_light` before main, in place of the traced preset's probes | `<FramePass at="before-main" out={{ name: "indirect_light" }}>` on any camera | 3d/passes.md, "Your own indirect light" |

Measured on the renderer's proof scene (a room of boxes, Mac M5, raster path against raea's path tracer): the realistic
preset with raea's SSAO scored 4.31 mean, 7.25 worst; with SSAO left out and a project's own TSL occlusion pass in its
place, 4.30 and 7.23, 0.36 s faster a still. On an A10, Bevy's SSAO took 1.5 ms of GPU time a frame (2.6 times the main
pass) and the project's pass 0.03 ms (0.4 times it). The preset's ambient occlusion is now raea's own passes
(3d/passes.md), no worse than SSAO on the sunroom and 0.17 ms a frame. Leaving a part out is how to find what it costs: run `raea light
check` with and without it, and `RAEA_BEVY_PASSES=1` for each pass's time.

## Light that reads as real, on any path

- Build closed, thick rooms: walls as boxes, not planes, meeting at the corners. Light leaks through gaps and single
  faces, and the radiance cache's cells are 50 cm near the eye, so a thin wall beside a bright light leaks too.
- Keep an interior under about 50 m across. A bounce ray that travels that far without hitting anything counts as sky.
- Traced, a glow is light and is exposed with the rest. Raster draws `emissive` 1-3 as a glow; a tube that lights a
  room traced is in the thousands, a screen in the hundreds. In a surface hook write `emissive` with alpha 1.0, so the
  camera's exposure applies to it.
- For the same light, a big dim emitter is cleaner than a small bright one: fewer fireflies, less noise.
- Meter before you match. Render a still with no grade, read the lit surfaces' linear values (sRGB-decode the PNG),
  and give anything you work out by hand (a reflection in a shader, a glow beside the room's light) those values.
- A cut warms the traced cache up again before its first frame is kept, so a new place doesn't start from the last
  one's light.

## Boiling: soft patches that crawl

Boiling is what real-time tracing's leftover noise looks like once it has been smoothed: soft patches tens of pixels
across that crawl over floors and walls in a shot that should hold still. A still can look clean while the shot boils,
so look at it held. Tell it from **flicker** (a region's brightness jumps), **fireflies** (lone bright pixels from a tiny,
very bright emitter), **grain** (pixel-sized noise) and **sparkle** (thin edges aliasing under jitter).

Measure it: `raea light steady FILE --composition ID --frame N --frames 150 -o DIR` holds frame N and reads its last
75 frames square by square (32 px): **settling** (the light still building: hold longer, or give the shot a lead-in),
**boiling** (limit 1.5% over the frame, three times that in its worst square), **jitter** (edges stepping on a short
cycle, limit 5%) and **flicker** (limit 5%). `DIR/steady-kinds.png` maps them. raea check reports the newest hold of
each frame for a traced composition.

The traced preset's cache and probes are smooth by construction and need no denoiser; the path tracer converges by its
samples. Baked holds its cache, so it can't boil.

## Why

Each preset is passes in one graph, not a mode: realistic is raea's ambient occlusion passes, then Bevy's bloom and SMAA with raea's
settings; traced is
raea's cache update (`gi`) before the main pass, whose probes the PBR shading reads; baked is the same with the cache
loaded from a file and frozen. That is why a project can take a preset apart, and why a pass of its own sits among them
on equal terms. raea's light check holds each path to the path tracer, so "looks real" is a number per scene, not an
opinion.
