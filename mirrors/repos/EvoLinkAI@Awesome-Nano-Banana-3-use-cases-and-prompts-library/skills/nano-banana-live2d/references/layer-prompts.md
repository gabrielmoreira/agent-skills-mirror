# Master templates, profile.json and part layers

## Contents
- Master template (idea input)
- Normalize template (image input)
- profile.json
- Part layers and the three generation methods
- Why face layers are generated on a zoomed crop

## Master template (idea input)

The user's idea can be in any language; the prompt is always English. `<character>` describes looks only
(hair style and colour, eyes, outfit, accessories), not actions or scenery.

```text
Original anime character illustration made as a Live2D rigging reference. Upper-body portrait from the top of
the head to the waist; the face is large, about one third of the canvas width, with clear margin above the hair.
Perfectly front-facing, symmetrical neutral pose, looking straight at the viewer, both eyes fully open and
clearly visible (bangs must not cover the eyes), gentle closed-mouth smile, arms relaxed down and slightly away
from the torso, no hands near the face. Character: <character>. Clean cel shading, crisp <colour> lineart, even
soft studio lighting. Flat solid light grey #E6E6E6 background, no shadow, no props, no text.
```

```bash
node --env-file=.env $P generate --out master.png --background opaque --prompt "<prompt above>"
```

- Defaults are `--ratio 3:4 --size 2K`, which returns 1752x2336; every later layer must match it
- For long hair or twin tails, say where they hang ("hang down on both sides of the body, clearly separated
  from the face")
- A special default expression (half-closed eyes, open mouth) is possible but makes iris completion and the
  closed-mouth layer harder

## Normalize template (image input)

Use when `prepare` reports `flatBackground: false`, or the image is not front-facing, a hand covers the
face, or the character holds something.

```text
Redraw the character from the reference illustration as a clean Live2D rigging reference sheet. STRICT
PRESERVATION: keep the exact same character identity, face, eye shape and colour, hairstyle and hair colour,
<headwear / accessories>, outfit design and colours, and the exact same anime art style, lineart weight and
shading. CHANGE ONLY THE POSE AND SETTING: perfectly front-facing, symmetrical upright upper-body pose from the
top of the head to the waist, looking straight at the viewer, both eyes fully open and visible, gentle
closed-mouth smile, both arms relaxed down and slightly away from the torso with nothing held in the hands and
no hands near the face, hair falling naturally. Even soft studio lighting. Flat solid light grey #E6E6E6
background with no shadow, no props and no text.
```

```bash
node $P prepare --input <user image> --out input/prepared.png
node --env-file=.env $P generate --ref input/prepared.png --out master.png --background opaque --prompt "<prompt above>"
```

Compare the master with the original side by side: face, hair, outfit and style must read as the same
character.

## profile.json

```json
{
  "tier": "standard",
  "name":  { "zh": "小葵", "en": "Aoi", "ja": "あおい" },
  "intro": { "zh": "…", "en": "…", "ja": "…" },
  "baseline": {
    "skin": "warm light peach skin with soft pink blush on both cheeks, cel shaded",
    "jaw": "thin dark-brown lineart along the jaw, same weight as the reference"
  },
  "faceBox": { "cx": 0.5, "cy": 0.21, "w": 0.5 },
  "extras": [
    {
      "id": "twin_tails", "role": "hair_tail", "z": "behind_body",
      "removeHint": "the two long twin tails that hang below the red ribbons (keep the red ribbons themselves in the front hair)",
      "prompt": "Extract ONLY the two long twin tails ... Amodally complete the parts hidden behind the arms and the body."
    }
  ],
  "layerNotes": { "front_hair": "Include both red hair ribbons and the short tufts just above them." },
  "tuning": { "headTurn": 1, "hairSwing": 1, "breath": 1 }
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `tier` | no | `standard` (default) or `lite` |
| `name` / `intro` | yes | Chinese, English, Japanese. Use the user's name if given, otherwise invent an original one |
| `faceBox` | yes | Head crop. `cx`, `cy` normalized to master width/height, `w` to master width; height follows 3:4. Cover hair top, headwear and chin; `w` is usually 0.45 to 0.55 |
| `baseline` | recommended | Added to the face-base prompt; reduces colour drift and heavy jawlines |
| `extras` | as needed | See below |
| `layerNotes` | as needed | Appended to one layer's prompt, for example which layer owns a hair ornament |
| `layerPrompts` | as needed | Replaces one base layer's prompt (the alignment guard is still added), e.g. a torso without arms |
| `tuning` | no | Runtime amplitude multipliers, see [runtime.md](runtime.md) |

`extras` roles:

| role | Motion | Examples |
| --- | --- | --- |
| `hair_tail` | Follows the head; swings strongly from its own top edge | twin tails, ponytail, long locks |
| `accessory_head` | Follows the head; springs around its bottom centre | headphones, hats, hairbands, animal ears |
| `accessory_body` | Follows the body; swings from its top edge | cape hem, tail, hanging charms |
| `side_lock` | Follows the head; sways from its own top edge, in front of the face edge | long front side locks |
| `arm` | Follows the body; pendulum from the shoulder | a whole sleeve with the hand |

`z` values: `behind_back_hair` (5), `behind_body` (15), `above_body` (25), `above_front_hair` (70), or a number
for a finer order (arms 23/24, side locks 65/66, ribbon 71/72, ahoge 73). Twin tails hanging behind the arms use
`behind_body`; a hat or headphones on top of the hair use `above_front_hair`.

`removeHint` is appended to every part layer so they leave the accessory out, or only to the layers listed in
`removeFrom`. It is not appended to the cutout or to edit layers. Optional `label` (`{zh,en,ja}`) names the
part in the UI; `depth` and `swing` override the role's parallax depth and sway gain.

### Fine split (17 parts)

For a detailed rig, add extras and regenerate only the two layers they come out of (`front_hair`, `body`):
`ahoge` (`accessory_head`, swing 2.2), `side_lock_L/R` (`side_lock`, removeFrom front_hair + body), a ribbon
split into `ribbon_bow` (`accessory_head`) and `ribbon_tails` (`hair_tail`, depth 0.3, swing 1.8), and
`arm_L/R` (`arm`, removeFrom body) plus `layerPrompts.body` asking for the torso without arms and
`layerPrompts.front_hair` asking for bangs and crown only. Measured on Yukina: 9 extra calls ($0.54), every new
layer A3 2.3 to 6.4. Nano Banana 3 may swap left and right arms; check the breakdown and swap the two raw
files if needed. Layers already generated are kept, so the older layers' prompts need not change.

## Part layers and the three generation methods

Every transparent-layer prompt starts with an alignment guard (added by the script): keep the exact canvas,
framing, scale and pixel positions; output a true transparent background.

| Layer | Tier | Method | Generated on | Purpose |
| --- | --- | --- | --- | --- |
| `cutout` | both | transparent extraction | full canvas | Whole-character silhouette, used only to clip other layers; never drawn |
| `back_hair` | both | transparent extraction + completion | full canvas | Hair behind the head, filled in behind face and neck |
| `body` | both | transparent extraction + completion | full canvas | Body; neck extended about 4% upward as a "neck plug" |
| `head_base` | both | transparent extraction + completion | head crop | Bald head without features; the forehead must be clean skin |
| `eye_white` | both | transparent extraction | head crop | Sclera and lashes, iris area painted white; used as the iris mask |
| `iris` | both | transparent extraction + completion | head crop | Irises completed as full ovals |
| `eyes_closed` | standard | full-image edit → difference cut | head crop | Closed-eye patch (with surrounding skin) |
| `brows` | standard | transparent extraction + completion | head crop | Eyebrows, completed behind the bangs |
| `mouth_closed` | both | transparent extraction | head crop | Closed mouth; also the anchor for the open-mouth patch |
| `mouth_open` | standard | full-image edit → difference cut | head crop | Open-mouth patch |
| `front_hair` | both | transparent extraction | full canvas | Bangs, crown and side locks in front of the face |
| extras | as needed | transparent extraction + completion | full canvas | See above |

**Transparent extraction**: `background: transparent`, native RGBA from Nano Banana 3. In 60 test calls, 3
came back without a transparent background (opaque corners); `clean` then keys the background out from the
edges and the audit reports an A1 WARN.

**Full-image edit → difference cut (edit-cut)**: asked to "draw only the closed eyes / the open mouth",
Nano Banana 3 redrew the whole character in 2 of 3 attempts. Asked to "edit the full image, changing only the
eyes / mouth", it stayed aligned 3 of 3 times. So these two layers are full-image edits, and `clean`
compares them with the master: inside an ellipse around the eyes or mouth, strongly changed pixels become the
patch, limited to the face interior (head-base alpha shrunk by 2.5% of the head width), because the mouth
edit sometimes also moved the jawline.

**Silhouette clip**: `lock` uses the `cutout` alpha to remove every pixel that falls outside the character.
In testing, the back-hair layer of a twin-tailed character invented a full mane that is not in the master;
97,000 pixels were clipped. An earlier version judged the outline by background colour and ate into a white
shirt whose shading matched the backdrop, which is why the cutout layer exists.

## Why face layers are generated on a zoomed crop

In one test the head was only about 330 px wide in the master. Extracted on the full canvas, Nano Banana 3
enlarged and re-framed the bald head both times, and the registration error reached 30 (normal is 2 to 8).
Cropping the head at 3:4, scaling it to 2K, extracting there and scaling the result back to known
coordinates brought it down to 7.9 and roughly doubled the resolution of the facial features. Larger heads
(about 550 px) also worked on the full canvas, but the crop is more reliable, so `faceBox` is required.
