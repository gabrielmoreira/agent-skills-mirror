# Web runtime

`build` inlines three files from `assets/viewer/` into one `index.html`: `template.html` (UI and styles),
`i18n.js` (Chinese, English, Japanese strings) and `runtime.js` (WebGL 1 mesh deformation, no dependencies).
The default UI is the dark **rig viewer** (left: expressions and motions; top: toolbar; right: live parameter
sliders and a part-layer checklist). `build --ui classic` uses the earlier minimal UI in `assets/viewer-classic/`.
`build --height 2336` keeps the master resolution (about 0.7 MB for 17 parts) instead of the default 1600.

## Contents
- rig.json
- Parameters
- How each part moves
- Expressions, modes and UI
- Hooks for tests and recording
- Tuning and extending

## rig.json

`calibrate` measures landmarks from the layer alphas; `build` scales everything to the output size (default
height 1600) and adds each layer's `crop` and inlined WebP.

```json
{
  "schema": "evolink-live2d/v1", "width": 1200, "height": 1600,
  "meta": { "name": {"zh":"…","en":"…","ja":"…"}, "intro": {…}, "tier": "standard" },
  "landmarks": {
    "head": {x,y,w,h}, "headCenter": {x,y}, "face": {rx,ry}, "headPivot": {x,y},
    "eyeL": {x,y,w,h}, "eyeR": …, "irisL": …, "irisR": …, "browL": …, "browR": …,
    "mouth": …, "mouthOpen": …, "neckY": 0, "hairTop": 0, "frontHair": …, "backHair": …
  },
  "parts": [{ "id": "iris", "role": "iris", "z": 41, "crop": {x,y,w,h}, "src": "data:image/webp;base64,…" }],
  "tuning": {}
}
```

`L` / `R` mean screen left and right, not the character's own left and right.

## Parameters

| Parameter | Range | Meaning |
| --- | --- | --- |
| `ax` / `ay` | -1 to 1 | Head turn / nod (2.5D: features shift by depth, more near the centre) |
| `az` | degrees | Head tilt; hair is affected less the lower it hangs (gravity) |
| `bx` | -1 to 1 | Body sway |
| `eyeL` / `eyeR` | 0 to 1.2 | Eye openness; above 1 widens the eyes |
| `ebx` / `eby` | -1 to 1 | Gaze |
| `mOpen` / `mForm` | 0 to 1 / -1 to 1 | Mouth open / mouth corners up or down |
| `browY` / `browA` | -1 to 1 | Brow height / frown angle |
| `cheek` | 0 to 1 | Blush (shader on the face base) |
| `bz` | -1 to 1 | Body twist: the torso shifts and one side widens while the other narrows |

Settings (not eased, sliders under Body & physics): `breath` (0 to 2), `physics` strength (0 to 2), `hair` sway
(0 to 2), `wind` (0 to 1.5). Toolbar toggles: mouse follow, auto blink, breathing, physics.

Parameters ease toward their targets every frame. Breathing, blinking (random 2.2 to 5.4 s, 15% chance of a
double blink) and idle sway are automatic.

## How each part moves

| role | Depth | Motion |
| --- | --- | --- |
| `body` | – | Breathing (chest rises and widens slightly), sway, hop on click |
| `back_hair` | -0.5 | Reverse parallax with the head, spring sway, gravity |
| `head_base` | 0 | 2.5D head warp; blush is drawn on this layer |
| `eye_white` / `iris` | 0.55 / 0.62 | Blink squashes around 62% of eye height; the iris shows only inside the eye-white alpha where the eye white is bright (not lashes) |
| `eyes_closed` | 0.55 | Cross-fades in when openness drops below 0.2 |
| `brows` | 0.58 | Up/down and rotation; drawn again at 50% over the bangs (the anime "brows through hair" convention) |
| `mouth_closed` / `mouth_open` | 0.5 | Cross-fade between 0.06 and 0.25 open; the open mouth scales vertically; corners bend with `mForm` |
| `front_hair` | 0.35 | Head warp + spring sway from the forehead down + gravity |
| `hair_tail` | -0.25 | Strong sway from its own top edge |
| `side_lock` | 0.3 | Front side lock: follows the head, sways from its own top edge, flutters in wind |
| `arm` | – | Rigid pendulum from the shoulder (crop top centre), lagging behind body sway and twist |
| `accessory_head` | 0.25 | Springs around its bottom centre |
| `accessory_body` | – | Follows the body, sways from its top edge |

Every swinging part (hair, side locks, tails, accessories, arms) has its own spring with slightly different
stiffness, so strands never move in lockstep; wind adds a gust force and a travelling wave down each strand.
A part's `depth` and `swing` (from the profile extra) override the role defaults.

Without `eyes_closed`, a blink only squashes the eyes. Without `mouth_open`, Talk mode and the mouth-open
slider are hidden.

## Expressions, modes and UI

- Expressions: `normal` `smile` `tsun` `shy` `wink` `surprised` `angry` `sleepy`, defined in `EXPR` in
  `runtime.js` as parameter overrides (an expression's `ebx`/`eby` also overrides mouse-follow gaze)
- Motions (`MOTIONS`): `nod`, `tilt`, `breeze` (wind gust), `hop`; `talk` toggles random syllable mouth shapes
- Follow (toolbar on): head, gaze and body follow the pointer; off: automatic sway and glances
- Sliders show live values; dragging one pins that parameter, double-click unpins, Reset clears all pins
- Part layers: each part can be hidden from the checklist (e.g. hide the front hair to show the face base)
- Clicking the character makes it hop and play one of wink / smile / surprised / shy for 1.3 s
- Toolbar: layer breakdown (diagonal stack of sheets with de-overlapped labels), mesh, background cycle
  (dark, light, green screen with panels hidden until hover, transparent), view reset
- Language: `?lang=zh|en|ja`, then the saved choice, then the browser language
- Narrow screens (≤ 960 px): name and language on top, expression and motion chips at the bottom, the
  parameter panel opens as a sheet; portrait phones get bust-up framing
- Keys: `w` mesh, `e` breakdown, space hop; wheel zooms, right-drag pans, double-click resets

## Hooks for tests and recording

`window.live2d`:

```js
live2d.ready                          // textures loaded
live2d.setParams({ax: 1, ebx: 0.8}, {reset: true, instant: true, panel: false})
live2d.setExpression('smile'); live2d.setMode('talk'); live2d.setLang('ja'); live2d.setBackground('green')
live2d.playMotion('nod'); live2d.setSetting('wind', 1); live2d.setPart('front_hair', false); live2d.pin({ax: 0.5}); live2d.reset()
live2d.toggle('layers', true); live2d.toggle('wire', true)
live2d.setAuto({blink: false, breath: false})
live2d.settle(1.2)                    // simulate 1.2 s synchronously, then render; use before screenshots
live2d.frozen = true                  // freeze time
live2d.headBox()                      // head rectangle on screen, for close-up captures
live2d.fps()
```

## Tuning and extending

- Overall amplitude: `tuning` in the profile: `headTurn`, `hairSwing`, `breath` (1 is the default)
- New expression: add it to `EXPR`, add a button to `#exprs` in `template.html`, and add `expr_<name>` to all
  three languages in `i18n.js`; a new motion goes in `MOTIONS`, `#motions` and `mo_<name>` the same way
- `qa_capture.mjs --video` records a ~90 s tour of the rig viewer with a visible cursor (`--video-lang ja|zh|en`);
  for the classic UI it records the earlier 26 s demo
- New language: add a full dictionary to `i18n.js`, a button to `#langs`, and a browser-language check in
  `pickLang`
- After changing the runtime, `build` existing characters again and rerun `qa_capture.mjs`
