---
name: minimax-h3-video
description: Animate a still, land on an exact end frame, or build a shot from reference images with open-weights MiniMax H3 in ComfyUI, including native dialogue, effects and music in stereo. Use for hero shots and talking characters when the user has confirmed a territory where H3 is licensed (not the US, EU, UK or South Korea) or holds a MiniMax licence; otherwise use ltx25-image-to-video.
---

# minimax-h3-video

**Check the licence first.** The MiniMax H3 Community License does not cover the United States, the European Union, the United Kingdom or South Korea, for any use. Elsewhere, commercial use is free below $20M annual revenue, and commercial products must show "MiniMax H3" in their interface. Comfy, the licence reseller, says the territory rule also covers where outputs are used, so ask where the video will be published. If the user is in an excluded territory without a MiniMax licence, use `ltx25-image-to-video`. `video-director` enforces this through `brief.territory`.

H3 is the highest-ranked open-weights video model on the public leaderboards checked in December 2026. LTX-2.5 stays the default because its licence covers more people and it needs less memory.

Run with `python scripts/comfy_client.py --url $COMFY_URL run workflows/<file> --set NODE.INPUT=VALUE --out out/`, and upload inputs first with `comfy_client.py upload <file>`. Before the first run, check the server with `python scripts/preflight.py --url $COMFY_URL workflows/<file>`. Everything is in ComfyUI core (0.50.0 tested); there are no custom nodes. Model files are in `references/requirements.md`.

| Need | Workflow | Set |
|---|---|---|
| Animate a keyframe, best quality (20 steps) | `h3_i2v.api.json` | `114.image`, `105:104.prompt`, `105:104.width/height/length`, `105:15.noise_seed` |
| Start frame to an exact end frame | `h3_flf2v.api.json` | the same, plus `last.image` |
| Drafts (FastH3, 8 steps) | `h3_fast_i2v.api.json` | `136.image`, `105:104.prompt`, `105:104.width/height/length`, `105:15.noise_seed` |
| Two references (character, product, place), no keyframe | `h3_reference_to_video.api.json` | `137.image` = `<Picture 1>`, `139.image` = `<Picture 2>`, `138.value` prompt, `136.width/height/length`, `129.noise_seed` |

To swap a person in existing footage, use `character-swap-h3`.

## Size and length
- **Canvas:** 1344x768, 768x1344 or 768x768, in multiples of 32. Larger sizes render slower without adding detail. For drafts use about 0.4 MP (864x480). Upscale afterwards with `video-upscale` (RelayVSR 2x was retrained for this step).
- **Frames:** `17k+5` at 24 fps: 124 (5.2 s), 243 (10.1 s), 362 (15.1 s). The trained range is 124 to 362. For a shorter shot, render 124 and let `film-assembly` cut it.
- **Steps:** leave the sampler alone. FastH3 is distilled for exactly 8 steps. On the base graphs 12 to 16 steps is often enough for simple shots, but speech needs at least 12.

## Prompt layout
H3 reads a fixed layout. `video-director` adds it for you (see `workflows/*.defaults.json`). By hand, for `h3_i2v` and `h3_fast_i2v`:

```
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] <scene, action, camera and dialogue in one block>
overall_soundscape: <ambience and effects, 1 to 4 sentences>
non_diegetic_music: N/A
```

- Write in English. Put spoken lines in `<d>...</d>` and on-screen text in double quotes.
- Name the camera move, then amplitude and speed: "The camera pushes in with small amplitude at slow speed".
- There is no negative prompt (CFG 1). A list of things to avoid tends to add them, so describe what should be there.
- Keep `non_diegetic_music: N/A` when `music-sfx` scores the film.

## Using the soundtrack
Set `video.keep_audio: true` on the shot so `film-assembly` keeps the clip's own sound. Do not also write `narration` for a line the character speaks.
