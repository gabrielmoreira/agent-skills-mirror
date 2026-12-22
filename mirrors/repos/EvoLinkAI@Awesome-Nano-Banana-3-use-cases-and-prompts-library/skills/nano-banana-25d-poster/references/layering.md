# Extending, Layer Prompts and Parallax Settings

## Contents
- [Extending the image](#extending-the-image)
- [Layer prompts](#layer-prompts)
- [Common failures](#common-failures)
- [scene_config.json](#scene_configjson)

## Extending the image

Extend when the source is not 9:16, when its long side is under 1600px, or when it has no free space for a headline. Pass the source as `--ref` and generate with `--ratio 9:16 --size 2K --background opaque`.

Write the prompt in this order:
1. **Say it is an extension:** `Extend this <photo / anime illustration> into a vertical 9:16 poster.`
2. **Lock the subject:** `Keep <list every part: face, hair, outfit, hands, product> EXACTLY as in the reference, same style, line art and colors, same relative size, placed in the lower-middle of the new frame.`
3. **Free space above:** `Extend upward: <continue the existing backdrop, e.g. sky or studio wall>, a large calm empty area in the top 30% reserved for a headline (no objects there).`
4. **Continue below:** `Extend downward: <outfit, table or ground continues naturally to the bottom edge>.`
5. **Near foreground (optional, but it makes the parallax read):** `Add two or three slightly out-of-focus <flowers / leaves / snow / droplets> very close to the camera in the bottom-left and bottom-right corners.`
6. **End with:** `No text, no logo, no watermark.`

After extending, compare the face and the product with the source by eye. In testing, a 736×736 anime illustration came back at 1530×2720 with the character unchanged.

## Layer prompts

Every layer uses `hero.png` as its reference, and every prompt ends with this position lock:

```
Preserve the exact original framing, perspective, lighting, colors and exact pixel coordinates of the reference image - do not crop, zoom, pan, add borders, or shift anything.
```

| Layer | background | What the prompt must say |
|---|---|---|
| L1 plate | `opaque` | `output ONLY the background … Completely remove <every subject and foreground element, listed> and seamlessly fill …`. List the foreground elements too, or the plate keeps a second copy of them |
| Subject | `transparent` | `extract ONLY <the subject, listing what it carries, e.g. the mug in her hands>`; ask for hidden parts to be restored: `where <foreground> covered it, restore <part> naturally` |
| Foreground | `transparent` | `extract ONLY <the elements nearest the camera>`, plus `Remove <subject, background> entirely` |
| Depth map | `opaque` | `output a grayscale depth map of it: pure white = closest to the camera, pure black = farthest. Smooth continuous gradients inside each surface, crisp edges between objects, every silhouette exactly where it is in the reference.` Then describe the depth of this picture in one or two sentences (see below), and end with `No colors, no line art, no shading from the original lighting, no text.` |
| Near foreground (FG) | `transparent` | `create a foreground overlay: draw ONLY <2-4 large, heavily out-of-focus droplets / feathers / leaves> very close to the camera, in the <top-right and bottom-left> corner(s). Do not draw <the subject, the product, the floor, the wall>; everything else must be empty. Keep the face and the product completely clear.` |

**Describing depth.** The model guesses depth well, but say the two things it gets wrong: the ground is one tilted plane (`brightest at the bottom edge, darker toward the top`), and in a high top-down shot the head is nearest and the feet are `exactly the same brightness as the ground they stand on`. On a plain studio backdrop, say `the background is uniformly dark`.

**Picking the FG element.** Match the scene: milk droplets or a small splash for a milk shot, white feathers for a pale studio look, a sprig of summer leaves plus sun bokeh for a street shot. The elements touch the frame edges, so keep `z` near 820 (see below): any nearer and their cut edges slide into the frame.

Every transparent layer also carries:

```
Output a PNG with a 100% true transparent alpha background (no solid color fill, no white background, no checkerboard pattern).
```

**Never mention green screen or a solid-colour fallback in a prompt.** Doing so makes the model return an opaque fill.

## Common failures

- **Liquid, foam or smoke on its own layer:** milk splashing from a mug slides off the mug when the camera moves. After splitting, run `layers_qa.py merge-attached --src <liquid layer> --into <subject layer>`. It moves back only the connected pieces that overlap the subject's opaque body by 60% or more; airborne droplets stay in front. In testing, 119k pixels went back onto the mug and 9k pixels of flying droplets stayed in the foreground layer.
- **Ground shadow removed with the subject:** in every tested image with a floor or road, L1 lost the subject's shadow and L2 did not carry it, so the subject floated and a bright gap opened as the camera moved. `layers_qa.py sync-plate` puts the original pixels back outside the foreground layers and extends the shading ratio under the subject; `composite_mean_diff` went from 6.64 to 1.48 on a top-down street shot.
- **Product at the frame edge:** the render zooms in by `base_zoom` (1.16 by default), cutting about 7% from each side. A milk bottle held at the bottom-right corner was almost lost. Ask for the product inside the central 85% when extending, or lower `base_zoom` together with `amp_x`.
- **The plate repaints the background:** with the subject removed, L1 may move the side flowers or trees, which puts `composite_mean_diff` between 3 and 5. Accept it if the stack still reads as one picture. If it visibly jumps from the source, regenerate L1 with `keep every existing <flower / tree> exactly where it is`.
- **Almost-empty foreground layer** (over 99.8% transparent): the element was too small or described too vaguely. Say where it is in the frame (`in the bottom-left corner`) and what it looks like.
- **Subject layer without transparency:** the transparency sentence is missing, or `background` was not set to `transparent`.

## scene_config.json

Put it in the task folder root. Each layer's `file` is relative to `layers/`; `depth_map` is relative to the task folder.

```json
{
  "width": 1080, "height": 1920, "fps": 60, "duration": 8.0,
  "focal_length": 1400, "base_zoom": 1.16, "vignette": 0.08,
  "camera": { "amp_x": 70, "amp_y": 20, "dolly_z": 40, "pivot_z": 1400 },
  "fx": { "type": "none" },
  "depth_map": "depth/depth.png",
  "layers": [
    { "file": "L1.png", "z": 2400, "blur_sigma": 0.8, "depth": { "near": 900, "far": 2600 } },
    { "file": "L2.png", "z": 1400, "depth": { "near": 900, "far": 2600, "relief": 0.7 } },
    { "file": "L3.png", "z": 1000, "depth": { "near": 900, "far": 2600, "relief": 0.7 } },
    { "file": "FG.png", "z": 820, "defocus": 4, "motion": { "bob_y": 10, "bob_y_freq": 1.0 } }
  ]
}
```

- **Depth:** a layer with a `depth` block bends pixel by pixel: white in the depth map goes to `near`, black to `far`. Give every layer the same `near`/`far` so they agree. The plate's depth behind the subject is filled in from the surrounding background automatically.
  - `relief` (default 1) scales depth variation inside a cut-out layer. 0.7 keeps the volume while stopping thin hair from stretching.
  - `smooth` (default 10 px) blurs the layer's depth. Raise it if edges still ripple.
  - A layer without a `depth` block stays a flat card at `z`. Use that for FG and anything added that is not in the depth map.
- **pivot_z:** the camera orbits this depth, so set it to the subject's typical z (1300-1500). The subject holds still in frame, the plate swings one way, and FG swings the other.
- **Camera strength:** `amp_x` 70 is the default. The push-in peaks at twice `dolly_z`, so keep `dolly_z` at 40 or less: at 110 the camera pushed in about 30% and cut the product out of frame.
- **FG layer:** `z` 820, `defocus` 3-5 (lens blur on colour and alpha), and a gentle `bob_y` or `rot_deg` sway. Do not scale it up: that pushes the corner elements out of frame.
- **base_zoom:** 1.16 hides the edges. On a plain studio backdrop the stretched plate edge is invisible, so 1.10 is fine and keeps more of the frame (a product near a corner survives).
- **Flat mode** (no depth map): drop `depth_map` and the `depth` blocks and set `z` per layer (plate 2400, subject 1400-1600, foreground 800-1000). Only use it when the depth map is unusable; the result reads as a pan.
- **Micro-motion:**
  - foreground flowers or leaves sway with `rot_deg`, pivoting just outside the frame edge they grow from (`rot_pivot: [0.5, 1.05]` from below, `[-0.05, -0.05]` from the top-left);
  - airborne splashes get only a small `bob_y`;
  - the subject gets at most `bob_y` 4 to 8.
- **Particles:** `fx.type` can be `embers`, `fairy_motes`, `stars` or `rain`. Product shots usually use `none`.
- **Aspect ratio:** for landscape, set `width 1920, height 1080` and generate the hero, every layer and the depth map at 16:9.
