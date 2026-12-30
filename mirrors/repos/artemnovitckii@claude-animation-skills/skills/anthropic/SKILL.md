---
name: anthropic
description: Makes a quiet, film-like "locked horizon" animation for a reel, in the style of Anthropic's launch films. One curved horizon stays on exactly the same pixels while whole worlds hard-cut around it and a tiny traveller keeps walking at the same speed, then a white serif title settles on the curve. The built-in scene is "Every horizon humans have crossed": savanna, night steppe, sea, desert, polar ice, Earth from orbit, the Moon, Mars, "Keep going". Every world is a procedural shader that looks like a photograph, with no images or footage. Use when the user runs /anthropic or asks for an Anthropic-style launch film, a horizon match-cut, or calm cinematic worlds cutting around one line.
---

# /anthropic

```
┌──────────────────────┐
│                      │  a big quiet sky, one photo per world
│                      │
│                      │
│      Keep going      │  white serif title, sitting on the curve
│     __..----..▟▙     │  the tiny traveller, always heading right
│ _.-'          '-._   │  THE horizon: same pixels in every world
│ ░░▒▒░░▒▒▓▓▒▒░░▒▒░░   │  sea, sand, snow, craters: all shaders
│ ▒▒░░▒▒▓▓▒▒░░▒▒▓▓▒▒   │
└──────────────────────┘
```

## First use
This skill's folder is the "Base directory" Claude Code shows when it loads it.
```bash
SKILL_DIR="<base directory of this skill>"
KIT=$(python3 -c 'import os,sys;print(os.path.realpath(os.path.join(sys.argv[1],"..","..","kit")))' "$SKILL_DIR")
[ -s "$KIT/vendor/gsap.min.js" ] || bash "$KIT/setup.sh"
```
Needs ffmpeg and Node. The shaders are heavy: a computer with a real graphics chip renders in about 2 minutes, one without will be much slower.

## Steps
1. **Idea.** One sentence that gets bigger with every cut ("every horizon humans have crossed"). The worlds are the steps, the title is the point of the film.
2. **Words.** A title of 1 to 3 words, up to ~16 characters, no full stop ("Keep going").
3. **Spec.** Write `<name>.anthropic.json` (below).
4. **Build.** Run `python3 "$SKILL_DIR/build.py" <spec.json>`. For quick PNGs of every world add `--snap 0.3,0.9,1.5,1.9,2.15,2.4,2.65,3.2`.
5. **Check** the stills: you can name each world in half a second, the traveller doesn't touch the title, nothing but the horizon draws a line between ground and sky.
6. **Hand over** the mp4 path. The film grain makes the file big (about 40 MB for 4.4 s); that's the master, Instagram squeezes it later.

## Spec
```json
{"title": "Keep going", "worlds": ["savanna", "steppe", "sea", "dune", "ice", "orbit", "moon", "mars"], "grain": 1}
```
- **`title`**: fades in 0.13 s after the last cut and is sharp 0.3 s later.
- **`worlds`**: 2 to 10 names in order. The last one stays on screen and holds the title, so don't end on `ice` (its sky is too pale for white text). Built in: `savanna` (two runners, an acacia and a huge sun), `steppe` (a torch rider under the Milky Way), `sea` (a sailing ship at dusk), `dune` (a camel caravan), `ice` (a skier hauling a sledge under a low white sun), `orbit` (a space station over city lights at sunrise), `moon` (a bounding astronaut, Earth in the sky), `mars` (a rover that lands in its own dust).
- **`grain`**: film grain, 0 to 2.
- **`hold`** (optional): extra seconds at the end. **`out`** (optional): the output path.

Timeline with 8 worlds: cuts at 0.60, 1.20, 1.77, 2.07, 2.30, 2.53 and 2.73 s. They speed up toward the last one. For a reel that shows only part of the clip, start at 1.6 s.

## Make another scene
Copy `template.html` next to the spec and set `"template": "my-scene.html"`. The file has two parts: keep **STYLE KIT**, rewrite **SCENE** (about 15 lines: the list of worlds, `travellerX(t)`, the title).

**The kit, JavaScript**
- `HZ`, `horizonY(x)`, `horizonTilt(x)`: the one horizon circle (y 960 in the middle, 1037 at both edges), its height and its slope at any x.
- `WORLDS[name]`: one world: its shaders, its light (`key`), shadow, air and film grade.
- `TRAVELLERS[name]`: `draw(g, t, x)` on a 2D canvas, plus `lean`, `sink`, `lift(t)`.
- `shoot({world, t, x, frame, lift})`: films one frame: world, shadow, traveller, dust, film.
- `cutTimes(names, endFrame)`: cuts that speed up, on whole frames.
- `title(text, on)`: the serif title on the curve, `on` from 0 to 1.
- `cap`, `blob`, `poly`, `line`, `shade`: drawing a limb, a soft shape, a hard shape, a rope, a gradient.
- `step2`, `knee`, `leg`: feet that plant and never slide, for anything with legs.

**The kit, GLSL** (inside a world's `look`, `map` and `over`)
- `ink(r, g, b)`: write the colour you want to SEE (whole numbers 0 to 255), get the light that makes it. Use it for skies.
- `ramp(x, a, b, c, d, stops)`: a 4-stop sky gradient. `along(px)`: x along the curve, y px above it.
- `gn`, `fbm`, `ridge`, `voro`, `h1`, `h3`: noise, cells and random numbers.
- `hit(px, angle)`: the round ground under a pixel. 70 degrees is high up, 82 is low and long.
- `relief(h)`: real 3D bumps from the world's `map`. `sunlight(...)`: their cast shadows. `nrm`, `aim(az, el)`: surface direction, sun direction.
- `grass(px, t, seed)`: a hillside, blade by blade, moving in the wind.

**A new world** needs a `sky` and a `ground`. The kit draws the line between them, so a world can't move it:
```js
WORLDS.salt = { traveller: 'caravan', deep: .004,
  key: { from: [-.8, -.6], wrap: 4, hard: 1.5, sun: [1.6, 1.2, .9], amb: [.12, .12, .14] },     // from: towards the sun, y up is negative
  shadow: { dir: [.95, .1], len: 2, dark: .9, tint: [.4, .45, .55] }, grade: { con: .3, vig: .55 },
  map: `float relief0(vec2 g, inout float m){ vec3 v = voro(g * vec2(26., 34.) + .3 * gn(g * 30.), 3.); return .0016 * smoothstep(.10, .0, v.y) + .0004 * fbm(g * 200., 3) - .003; }`,
  look: `
  vec3 sky(vec2 px){ float y = along(px).y; return ramp(y / 960., ink(236,190,150), ink(206,176,168), ink(140,150,172), ink(70,92,128), vec3(.15, .5, 1.05)); }
  vec3 ground(vec2 px){ Hit h = hit(px, 72. * PI / 180.); Ter t = relief(h); vec3 L = aim(-70., 14.), n = nrm(t.sl); lit = sunlight(t.G, t.z, L, .04);
    vec3 c = vec3(.8, .76, .72) * (vec3(1.8, 1.35, 1.) * max(dot(n, L), 0.) * lit + vec3(.2, .23, .3) * t.ao);
    return mix(c, ink(230,186,148), .4 * exp(along(px).y / 70.)); }` };
```
Add it before the SCENE part and put `"salt"` in the spec. Optional: `map` (relief, heights at or below 0, `deep` is the lowest), `over` (what moves in front: dust, snow, light), `live: 4` (redraw the ground every frame, for water and grass), `edge` (0 to 1 px: trims a very bright ground whose glow makes the line look a hair too high).

Give every world a clear tone step at the line, all the way across: far water and far snow go blue-grey, never the colour of the sky. If the edge fades out, the eye jumps to the next wave or ridge and the horizon seems to wobble on the cut.

## Taste
- **The horizon never moves.** No camera move, no zoom, no shake, no bumps on the silhouette. Anything that breaks the line breaks the film.
- **The traveller is one journey.** Same place, same speed and the same size (about 100 px) across every cut. Only who it is changes.
- Light first: pick where the sun is, then give the ground, the traveller and the shadow the same sun. Travellers are nearly silhouettes; bright, colourful ones look like stickers.
- Let neighbours contrast: warm then cold, bright then black.
- Haze at the horizon, soft focus at the bottom, a gentle vignette, a little grain. No lens flare streaks, no purple gradients.
- One title, once. Hard cuts only, never a fade between worlds.
- No real logos, names or people. Named after the look of Anthropic's launch films; not affiliated with or endorsed by Anthropic.
