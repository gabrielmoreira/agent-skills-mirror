# pixel-art

Makes HD pixel art (high-definition pixel art) for videos. Codex (`gpt-6-luna`, through `imagegen luna`) draws each shot
from a fixed prompt template. The tool then traces the drawing onto an exact grid, cleans it, reduces its colours to a
palette and enlarges each cell to whole pixels. The result is a 1080x1920 frame (or a sprite) whose every cell is a
solid square, at the detail level you choose for that shot. The default level is `hd`.

The method is the reference-and-trace pipeline of the Heart Sun game (`tools/art-trace/` and the `codex-pixel-art`
skill in that repo), adapted from single game sprites to full video frames.

```bash
pixel-art draw "a reticulated giraffe at a savanna waterhole at golden hour, side view, front legs splayed wide, \
  neck bent down so its mouth touches the water" --parts "head, neck, splayed legs, waterhole" --out shots/drink.png
pixel-art draw "the giraffe's heart in a cutaway of its chest" --detail medium --out shots/heart.png
pixel-art draw "a giraffe standing, side view" --kind sprite --height 1400 --out cast/giraffe.png
pixel-art draw "the giraffe's head close up, drinking" --match shots/drink.png --out shots/head.png
pixel-art trace shots/drink-codex.png --detail low --out shots/drink-low.png   # another level, no new drawing
pixel-art draw ... --palette shots/drink.json            # use the palette of another shot
pixel-art draw ... --engine <project> --name drink       # also write <project>/scenes/00-art-drink.js
pixel-art draw ... --print-prompt                        # show the prompt, draw nothing
pixel-art levels
```

Each `draw` is one Codex image from the ChatGPT plan's usage and takes about 35 to 45 s, or two when the first comes
back well coarser than the level (below). `trace` costs nothing.

## Detail levels

Choose the level per shot. A wide establishing shot and a close-up of the heart can use different levels in the same
video.

| Level | Cell on the frame | Grid on 1080x1920 | Palette (scene / sprite) | Use |
|---|---|---|---|---|
| `hd` (default) | 5 px | 216 x 384 | 48 / 32 | HD pixel art: the subject drawn with real detail |
| `medium` | 8 px | 135 x 240 | 32 / 24 | Simpler shots, diagrams, a calmer beat |
| `low` | 12 px | 90 x 160 | 20 / 16 | A deliberate chunky retro beat |

`--cells N` sets the grid directly (columns across for a scene, cells tall for a sprite). Codex draws about 160 to 230
cells across a 9:16 frame however few it is asked for, so `hd` is close to its native grid and the lower levels are
made by merging its cells (below). The lower levels also ask Codex for bigger, simpler shapes.

Codex's grid varies between calls for the same prompt (146 to 230 cells across in the giraffe trials). In those trials
`hd` full scenes came out at 6 to 8 px cells about as often as at 5, and close-ups at 6; the report and `<out>.json`
say which each shot got. When a drawing
has under 80% of the level's cells, `draw` makes one more and keeps the finer as `<out>-codex.png` (`--redraws`, default 1; the
other is `<out>-codex-redraw1.png`). The game ran two calls a pose for the same reason.

When the kept drawing is still coarser than the level (for example 160 cells across for `hd`'s 216), the shot keeps the drawing's own
grid at the nearest whole-pixel cell (7 px, 155 across) and says so, instead of repeating cells: repeated cells make
some drawn pixels one cell wide and others two, which shows as lumpy outlines. Draw again if the shot needs finer
cells.

Push in on a detail with a new shot drawn at its own level (`--match` the wide shot to keep the design), not by
scaling a frame up in the engine: a 2x push turns HD cells into 10 px cells, which is the low-res look this tool
replaces.

## Kinds

- `scene` (default): a full frame with its own background, at the video size (`--frame`, default 1080x1920; also
  1920x1080 and 1080x1080).
- `sprite`: one figure on transparency, for a character or prop that moves over a scene. Codex draws it on magenta,
  the tracer keys the magenta out, and `--height` sets its height on the frame in video pixels. Sprites have a
  one-cell dark outline and a one-cell transparent margin. Use the same level as the scene it sits on, so the cells
  match.

## Inputs to Codex

- The subject text is the picture: what is in it, the pose, the framing ("side view", "close-up of the head", "low
  camera"). Keep it to the big shapes plus one or two details. The game found that many small parts pull Codex to a
  finer, noisier grid.
- `--parts` names the parts that must read as separate shapes.
- `--match <png>` passes an approved shot of the same video: "match its character design, colours, palette, outline
  and pixel scale exactly". Use it for every later shot of a character, so the giraffe stays the same giraffe.
- `--ref <png>` passes a composition or subject reference (a diagram, a photo you are allowed to use, a sketch).
- One subject and one pose per call. Codex drifts across multi-pose sheets; draw each pose as its own shot.
- Never write pixel heights, block sizes or "more detail" into the subject. The grid is set by the level. The game
  found that pixel sizes in the prompt make Codex draw an illustration instead of pixel art.
- The prompt goes to the image tool word for word (`imagegen luna --verbatim`). When the Codex agent wrote its own
  prompt, pixel-art requests drifted into detailed illustrations about half the time.

## Outputs

| File | What it is |
|---|---|
| `<out>.png` | The frame at video size, or the sprite at its cell size, every cell a solid square |
| `<out>-1x.png` | One pixel per cell |
| `<out>.json` | Level, cell size, grid, palette, the drawing's own grid, the trace report, warnings, and the prompt |
| `<out>-codex.png` | `draw` only: Codex's drawing, to retrace at another level or with another palette |
| `<project>/scenes/00-art-<name>.js` | With `--engine` and `--name`: the cells for the video engine |

## In a video build

`--engine <project> --name <id>` writes `scenes/00-art-<id>.js`, which the engine loads before your scenes. Draw it
with the canvas kit's `Pixel` (video-engine `engine/kit/pixel.js`):

```js
scene('drink', (root, span) => {
  root.style.top = '0px';                       // scene roots start 44 px down; a full-frame canvas starts at 0
  const ctx = Ink.canvasLayer(root, W, H);
  return t => {
    Pixel.place(ctx, 'drink', 0, 0);            // the whole frame (5 px cells at hd) covers the last frame
    Pixel.place(ctx, 'giraffe', 300, 520 + Math.round(Pixel.step(t, 8) * 2) * 5);   // a sprite, moved in whole cells
  };
});
```

- `Pixel.place(ctx, name, x, y, { scale, flip, alpha })` draws at whole pixels with smoothing off. `scale` is a
  whole number.
- `Pixel.art(name)` gives `{ cols, rows, cell, palette, canvas }`. `canvas` has one pixel per cell, so you can draw
  it into a `Pixel.surface(cols, rows, art.palette)` and add code-drawn marks (labels, arrows, a pulse) that stay on
  the same palette and grid.
- Animate the way pixel art moves: held poses at 8 to 12 drawings a second (`Pixel.step`), moves in whole cells, a
  separate drawn shot for each pose that matters (use `--match`), and cuts or pushes between shots.
- Text and captions stay in the engine's type, not in the drawing. The prompt tells Codex to draw no text.

## How the trace works

1. Grid. The tracer counts sharp colour steps across every pixel line and takes the strong local peaks as cell edges.
   A noise floor (three times the count on the quiet lines inside cells) keeps colour noise from making lines. The
   cell size is the one that explains the gaps between edges as whole cells; between edges the gap is split
   evenly. Codex's cells vary by a pixel or two, so every boundary sits on a real edge instead of on a fixed lattice.
2. Cells. Each cell takes the most common colour of points in its inner half, so anti-aliased edges never decide
   it. A cell is "mixed" when under 60% of those points are near that colour. Over 8% mixed cells means the grid is
   off: look at `-1x.png` and retrace with `--cell <px>` (the drawing's cell size in its own pixels).
3. Sprites only: the most common border colour (magenta) and its blends into the dark outline are background. Islands
   of one or two cells apart from the figure are dropped (`--keep-specks` keeps sparks or drops), and transparent
   pinholes inside the figure are filled.
4. Palette. The cell colours are reduced to the level's palette size by k-means in OKLab, weighted by how many cells
   use each colour. Each palette entry is a colour the drawing actually has (the most used one in its cluster), so
   shading steps keep their contrast. `--palette` snaps to a given palette instead: use one shot's `.json` for the
   rest of the video so all shots share colours.
5. Regrid. The cells move onto the level's grid by position on the drawing. Each target cell takes the most common
   colour under it, ties going to the darker colour and to opaque over transparent (the game's rule for halving its
   2x art). When merging, dark outline runs of three or more cells are projected onto the target grid, so outlines
   stay continuous and one cell wide instead of breaking into dots. Lone dark texture specks are left to the vote.
6. Despeckle. A cell that is only a slight shade off all four of its neighbours takes their colour. Eye glints and
   pupils differ strongly from their neighbours and stay.
7. Sprites only: dark cells on the silhouette's edge become the darkest palette colour, so the outline is one
   colour.
8. Every cell is enlarged to its level's cell size with nearest-neighbour.

## Checking a shot

- Read the report. Warnings go to stderr: many mixed cells (the grid is off, or the drawing is not pixel art), no
  pixel grid found, or a drawing coarser than the level (the shot kept the drawing's larger cells).
- Look at `<out>.png` at full size and at the size a phone shows it, and compare it with `<out>-codex.png`.
- Faces need a face pass, as in the game: Codex paints eyes and mouths finer than one cell, and one colour per cell can
  drop an eye or change an expression. Check that each eye has a bright or dark core cell and that the expression
  survived, at the final size. If not, draw again, or retrace at a higher level.
- Count limbs and parts. Codex sometimes adds a leg or an arm.

## Tests

`tools-test pixel-art`. They run the trace steps on fixture drawings made in the test (a known grid drawn with uneven
cells, anti-aliased edges and noise), the detail levels and outputs through the command, and `draw` with a fake
`imagegen`. When Node and Playwright are present, one test draws the written engine script in Chromium and compares
it with `-1x.png`. They need numpy and Pillow (the media install's venv; set `QC_VENV` to it).
