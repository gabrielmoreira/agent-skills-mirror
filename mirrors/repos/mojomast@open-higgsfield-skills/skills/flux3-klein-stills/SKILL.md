---
name: flux3-klein-stills
description: Generate stills and keyframes with open-weights models through ComfyUI - FLUX 3 Klein (default), Ming-Image 0.2 Design for posters, title cards and text-heavy frames, FLUX.2 Klein 4B/9B, or MiniMax H3-Image where licensed. Use for shot keyframes, character references and any text-to-image still.
---

# flux3-klein-stills

Run every graph with the bundled client: `python scripts/comfy_client.py --url $COMFY_URL run workflows/<file> --set NODE.INPUT=VALUE --out out/`. Upload input files first with `python scripts/comfy_client.py upload <file>`. Before the first run on a server, check it with `python scripts/preflight.py --url $COMFY_URL workflows/<file>`. Node packs, model files, VRAM and weight licenses for this skill are in `references/requirements.md`. Use open-weights models only, and never swap in a hosted or closed model.

## Pick a graph
| Need | Workflow | Set |
|---|---|---|
| **Default.** Distilled FLUX 3 Klein, 16 steps at CFG 1 | `flux3_klein_distilled_t2i.api.json` | `4.text`=prompt, `7.seed`, `6.width/height` |
| FLUX 3 Klein **base** with a Qwen prompt upsampler (50 steps, CFG 3.5; slower, and a negative prompt does work at this CFG) | `flux3_klein_t2i.api.json` | `18:17.value`=prompt, `18:7.seed`. The bbox/layout nodes only feed a PreviewAny, so they do **not** steer the sampler |
| The same base graph as a clean template | `flux3_klein_t2i_template.api.json` | `18:17.value`, `18:7.seed` |
| FLUX.2 Klein 9B | `flux2_klein_9b_t2i.api.json` | `6.text`, `14.noise_seed`, and width/height on nodes `5` and `13` (keep them equal) |
| Title cards, posters, packaging, UI: Ming-Image 0.2 Design (MIT, 12 steps) | `ming_image_02_design_t2i.api.json` | `80:77.value`=prompt, `80:26.noise_seed`, `80:59.value`/`80:60.value`=width/height |
| Very high resolution hero frame: MiniMax H3-Image (6 steps; **not licensed in the US, EU, UK or South Korea**) | `minimax_h3_image_t2i.api.json` | `23:24.value`=prompt, `23:7.seed`, `23:5.width/height` |
| Permissive licence for any revenue (FLUX.2 Klein 4B, Apache-2.0) | `flux2_klein_t2i_lean.api.json` | `74.text`, `73.noise_seed`, and width/height on nodes `62` and `66` |

For detailed prompt rules, see `video-director/references/quality-playbook.md`.

## Prompting
- Write one paragraph covering subject, action, setting, lens and framing, light, and style. Take the style and cast descriptors word for word from the story bible.
- Keyframes for video: frame the start pose of the motion, and use the target video aspect (for example 1280x720 or 768x1344).
- Fix the seed for each shot and log it. To get variations, change only the seed.
- Hand every result to `still-qa` before it goes to video.
- **Ming-Image** is a design model, not a photographic one: use it for frames that are mostly text or layout. Its text encoder is 19.5 GB, so plan for 24 GB+ with offloading. The template's 27B prompt rewriter is left out; write the long prompt yourself.
- **Licences** (checked 2026-12-25): FLUX 3 Klein uses the FLUX Kommunity License, free for commercial use below $5M annual revenue. FLUX.2 Klein 9B is non-commercial. Ming-Image 0.2 is MIT. FLUX.2 Klein 4B is Apache-2.0. Tell the user before any commercial use.
