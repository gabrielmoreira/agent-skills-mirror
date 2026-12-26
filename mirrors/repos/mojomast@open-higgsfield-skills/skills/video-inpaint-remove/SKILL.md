---
name: video-inpaint-remove
description: Remove or replace an object in a video with open-weights Wan 2.1 VACE or LTX-2.3 in-painting (tracked mask, original pixels kept outside it), or remove it with its shadows and physical effects using VOID, in ComfyUI. Use to clean props, logos, rigs or artifacts from a take.
---

# video-inpaint-remove

Run with `python scripts/comfy_client.py --url $COMFY_URL run workflows/<file> --set NODE.INPUT=VALUE --out out/`, and upload inputs first with `comfy_client.py upload <file>`. Before the first run, check the server with `python scripts/preflight.py --url $COMFY_URL workflows/<file>`. Node packs, model files, VRAM and weight licenses are listed in `references/requirements.md`. Use open-weights models only. LTX weights are under the Lightricks LTX license, which is **not** an OSI-approved open-source license.

## Install the node pack (once)
Copy `assets/openframe-nodes/` into `ComfyUI/custom_nodes/openframe/`. It provides OpenFrameVideoInput, SaveVideo, GreenFill and PadForRefinement, and is MIT, from satianurag/openframe. Mask tracking uses SAM 2, so its weight license applies.

| Need | Workflow | Set |
|---|---|---|
| Light and fast (Wan VACE 1.3B) | `wan_vace_inpaint_remove.api.json` | `source.filename`, `source.mask_filename` (a white = remove mask on the first frame), `positive.text` = what should be there instead, `sample.seed` |
| Object plus its shadow, reflection and physical effects (VOID, Apache-2.0); no mask or node pack needed | `void_remove.api.json` | `4.file`, `167:149:78.text` = what to remove ("person"), `167:6.text` = the clean scene, `167:163.value` seconds (up to 5), `167:141.noise_seed` |
| Higher quality (LTX-2.3) | `ltx23_inpaint_remove.api.json` | `source.filename`, `source.mask_filename`, `positive.text`, `noise.noise_seed` |

## Rules
- Describe the clean result ("an empty marble table in sunlight"), not the removal itself.
- **VOID** re-renders the whole frame at 672x384, so untouched pixels change too. Upscale the result, and use the mask graphs when the background must stay identical.
- Keep `preserve_outside_mask` set to true so untouched pixels stay identical to the source.
- Check the result with `still-qa` on 3 frames. The method notes are in `references/openframe-workflows-README.md`.
