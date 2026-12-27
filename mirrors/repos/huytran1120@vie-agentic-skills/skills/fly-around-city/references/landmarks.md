# Modelling a landmark

A landmark is a function that puts solids into a kit, at the building's real place, and a plot where the generated city makes way for it.

## 1. Find the real outline

```bash
python pipeline/lookup.py "freedom tower"
python pipeline/lookup.py --near 257 1083 --within 40
```

It prints metres east and north of the origin, which is what models use. The outline also gives you the length, the width and the angle. Look at
the building parts too: a tower on a podium often has its height only there. If the map knows a height that cannot be right, look up the real
one.

## 2. Two files

`js/extras/miami/page.js`, and `extras: 'miami'` in `js/city.js`:

```js
// Miami's hand-made parts.
import { M } from '../../build.js';
export const mods = {}; // moving parts, if any: { name: { init(ctx) {}, update(dt, eye) {} } }
const SQUARE = [[0.5, 0.5], [0.5, -0.5], [-0.5, -0.5], [-0.5, 0.5]]; // prettier-ignore
export const landmarks = [
  {
    name: 'Freedom Tower',
    x: 255, // metres east of the origin in js/city.js
    y: 1103, // metres north of it
    f(b) {
      b.at(255, 1103, 0); // to the place, turned by an angle in radians
      const cream = 0xe8d6b0;
      b.ink(cream, M.rooms).box(0, 0, 0, 29, 13, 37); // colour and material; then x, y, z of the foot, length, height, width
      b.ink(cream, M.rooms).box(-26, 0, 1, 24, 13, 35);
      b.ink(cream, M.rooms).box(0, 13, 0, 18, 40, 18);
      b.ink(cream, M.rooms).box(0, 53, 0, 14, 8, 14);
      b.ink(cream, M.stone).loft([[11, 61], [11, 68], [8, 68], [8, 74]], SQUARE); // [size, height] from the foot up, on a square plan
      b.ink(0xc9a24a, M.gold).loft([[3.6, 74], [3.2, 78], [1.6, 81], [0, 84.5]], 16); // on a circle of 16 sides: [radius, height]
      b.ink(0x999999, M.metal).rod([0, 84, 0], [0, 92, 0], 0.15, 0.05);
    },
  },
];
```

`js/extras/miami/ground.js`:

```js
// Ground that belongs to the hand-made parts. The workers read this too: numbers only, no three.js, nothing from the page.
const PLOTS = [[215, 1082, 272, 1123]]; // west, south, east, north
export const cleared = (x, y) => PLOTS.some(([w, s, e, n]) => x > w && x < e && y > s && y < n);
```

Things that hang high up, like the lookout of a television tower, always need a model: generated parts cannot start above 63 m.

Every generated building whose middle lies on a cleared plot is left out, and so are trees, lamps and walkers. If a generated one still stands
inside yours, the plot does not reach its middle; if a neighbour is missing, the plot is too large.

## Bridges

A generated bridge is a deck on a pillar every 34 m. For one that hangs or is held by cables, take that stretch of deck away in `ground.js` and
bring your own road:

```js
import { cut } from '../cut.js';
export const { decked, pieces } = cut((x, y) => /* is this point on the modelled span? */ x > 295 && x < 700 && y > 20 && y < 55);
```

`js/extras/rotterdam` does this for the Erasmus Bridge: pylon, stays, deck and piers in some sixty lines. The generated deck lies at 7.6 m
unless the map says otherwise; the ends of yours have to meet it.

## The kit (`js/build.js`)

- `at(east, north, angle, y)` starts at a place; `move`, `turn`, `tilt`, `size` go on from there; `push` and `pop` remember a position.
- `ink(colour, material)`: `M.plain, gold, glass, white, tile, mosaic, leaf, metal, rooms, stone, lamp`. `rooms` draws windows that light up at
  night, `glass` a curtain wall, `lamp` glows.
- `box(x, y, z, length, height, width, top)`: `top` below 1 makes it taper.
- `loft(profile, plan)`: a profile of `[size, height]` turned round a circle (a number of sides) or stacked on an outline (points, counter-clockwise
  seen from above). Domes, spires, setbacks and twisted towers are all lofts.
- `rod(a, b, r1, r2)`: masts, cables, columns.

`js/landmarks-new.js` and `js/landmarks-old.js` hold some thirty examples, from a cable-stayed bridge to temple roofs.

## Look, compare, correct

Take a picture from the direction people know the building from, and one from close by:

```bash
node tools/check.mjs --only desktop --at "250,-1103,230,205,12" --hour 16.5 --data ... --city ...
```

(`--at` counts z to the south, so north 1103 is -1103. Each view gets a file of its own in `check/`.)

Compare it with the real one: total height, where the setbacks are, the shape of the top. Proportions and the crown matter far more than detail,
since the building is mostly seen from the air at 200 m or more. Look again at night. Keep each under some 20,000 triangles.
