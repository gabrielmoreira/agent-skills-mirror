# The viewer (`assets/viewer.html` → `dist/index.html`)

`relight_build.py html` inlines `build/scene_built.json` and every texture (base64 JPEG) into the template, so the
page has no external requests. WebGL2 only; one full-screen shader pass per frame.

## Contents
- [Controls](#controls)
- [Textures and compositing](#textures-and-compositing)
- [Tuning](#tuning)
- [Scripting API](#scripting-api)

## Controls

| Where | What |
| --- | --- |
| Click a lamp in the picture, or its row / switch, or keys `1`–`9` | switch that light (fluorescent-looking lights flicker on, warm street lamps warm up, others fade) |
| Light row slider (0–2) | dim or overdrive that light |
| Coloured dot on a row | recolour the light (brightness kept); the first swatch restores the original |
| All on / All off / Off one by one / On far to near | the "far" order comes from each emitter's depth |
| Drag in the picture | place the light orb; scroll moves it nearer or farther from the surface |
| Orb: switch, colours, power, distance, Follow cursor, Wander | `O` toggles it |
| Atmosphere: ambient, rain (outdoor only), fog/haze, exposure, parallax | `R` rain, `F` fog |
| Presets | Photo, Late night, Downpour (outdoor), Misty, Neon, Blackout torch |
| View | Final, Dark plate, Albedo, Normals, Depth, Roughness, Light layers (false colour per light) |
| Play demo / `Space` | the 40 s demo timeline; any time |
| 中 / EN / 日, or `?lang=en` | interface language |

## Textures and compositing

- `dark.jpg`: sRGB dark plate (every listed light off).
- `light_<id>.jpg`: the light's linear contribution, normalised by its peak (`scale` in `scene_built.json`) and
  stored as `sqrt` so dim pools keep precision in 8 bits; loaded into one `TEXTURE_2D_ARRAY` with mipmaps (high mip
  levels give the blurred glow for rain and fog halos).
- `albedo.jpg`, `normal.jpg` (already flipped to camera space), `depth_rough.jpg` (R depth, G roughness).

Per pixel, in linear light: `dark × ambient + Σ wᵢ · tintᵢ · layerᵢ`, plus the orb (albedo × wrapped N·L × distance
falloff × screen-space shadow marched through the depth map, Blinn-Phong highlight from roughness, a vertical streak
on wet, upward-facing glossy pixels), rain streaks lit by the blurred lamp light, ripple sparkles on wet ground,
depth fog lit by the lamps plus halos, then exposure and a soft shoulder above 0.92 and sRGB encoding.

Depth to distance is logarithmic: `z = near · (far/near)^(1 − d)`, defaults `near 1.5`, `far 60` (metres-ish).

## Tuning

| Knob | Where | Effect |
| --- | --- | --- |
| `camera.near / far / fov` | `scene.json` (`"camera": {...}`), rebuild | spreads or compresses the depth range; a compressed range makes the orb light too much of the scene |
| orb falloff `4.0/(1+d²·0.8)` | shader, `att` | larger second number = tighter pool |
| orb saturation `/(1+max·0.6)` | shader, `orbL` | keeps a close wall from blowing out |
| light kind | `SCENE.lights[i].kind` assigned at load | `flicker` (blue-white emitters), `warm` (orange street/lamp ids), `fade` |
| texture width | `relight_build.py --width` (default 1920) | 1280 halves the file size |

## Scripting API

`window.relight` (used by `qa_capture.mjs`): `ready`, `scene`, `state`, `setLight(id|index, on)` (instant),
`set({ambient, rain, fog, exposure, parallax})`, `orb({on, u, v, standoff, power, col, follow, wander})`,
`tint(id, [r,g,b] | null)`, `preset(name)`, `view(index)`, `frame(time, demoTime?)` (renders one frame at full
texture resolution with frozen time and returns a PNG data URL), `demoLength`.
