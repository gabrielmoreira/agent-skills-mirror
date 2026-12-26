---
name: video-upscale
description: Upscale generated video 2x or 4x with open-weights RelayVSR in ComfyUI, or restore badly degraded video and stills with SeedVR2. Use after shots are approved and before film-assembly, or to sharpen a keyframe.
---

# video-upscale

Run with `python scripts/comfy_client.py --url $COMFY_URL run workflows/<file> --set NODE.INPUT=VALUE --out out/`, and upload inputs first with `comfy_client.py upload <file>`. Before the first run, check the server with `python scripts/preflight.py --url $COMFY_URL workflows/<file>`. Node packs, model files, VRAM and weight licenses are listed in `references/requirements.md`. Use open-weights models only. LTX weights are under the Lightricks LTX license, which is **not** an OSI-approved open-source license.

| Need | Workflow | Set |
|---|---|---|
| **Default.** Upscale a generated clip 2x | `relayvsr_x2_video.api.json` | `1.file`, `108:6.seed` |
| Upscale 4x | `relayvsr_x4_video.api.json` | `1.file`, `108:6.seed` |
| Rescue very low-resolution or damaged footage (slow) | `seedvr2_video_upscale.api.json` | `1.file`, `109.seed`. Read the target size from the SeedVR2 preprocess node, and see `references/rosesfield-upscale-video-README.md` |
| Restore a still (for a clean 2x or 4x enlargement use `kandinsky_imagesr2_upscale` in `image-edit`) | `seedvr2_image_upscale.api.json` | `1.image`, `54.seed` |

## Rules
- Only upscale the **approved** take, as the last step on each shot. Never upscale before `still-qa` or `continuity-check`.
- Upscale every shot in a sequence the same way, so the grain and sharpness match across cuts.
- **RelayVSR** (Apache-2.0, ComfyUI 0.45+) keeps the frame rate and audio. Its paper reports viewers preferring it to SeedVR2, and LightX2V measured it about 65 times faster on an H100. Both are the developers' own results. The scale is fixed by the checkpoint, so never mix 2x and 4x files. If memory runs out, upscale in shorter pieces.
- The SeedVR2 graph uses tiled VAE encode/decode, so reduce the tile size if you run out of memory. The SeedVR2 weight license is **unverified**.
