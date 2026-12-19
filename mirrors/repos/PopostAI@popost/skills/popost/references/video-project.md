# The project file (video.json)

`template fill` writes `video.json`; you edit it by hand only for what a fill cannot say (a logo over every shot, a
text that appears when a word is spoken, another transition). `template fill` writes the whole file again each time
it runs, so make hand edits last, after the fill is final, and keep a copy of them. After every edit run
`popost video check <project>` (add `--layout` to measure text in the page) and look at a frame with
`popost video frame <project> --frame 45 --out f45.jpg` (several at once, in one browser session:
`--frames 0,45,90 --out frames --format jpg`). The example that uses every feature once:
`<skill>/references/video-examples/showcase/video.json`.

## Conventions

- Every time is a whole number of frames at `canvas.fps`. Every position and size is a fraction of the canvas:
  `box: [x, y, width, height]`, origin top left.
- Paths are relative to the project directory. Ids have no spaces.
- Unknown keys are warnings and are ignored; `check` names each problem with its place and a fix.

## The parts

```json
{ "version": 1,
  "canvas": { "width": 1280, "height": 720, "fps": 30 },
  "materials": [ { "id": "page", "kind": "video", "file": "assets/page.mp4" } ],
  "segments": [ { "id": "shot-01", "frames": 105, "base": { "scene": "scenes/shot-01.html" } },
                { "id": "shot-02", "frames": 105, "base": { "material": "page" }, "in": { "transition": "dissolve", "frames": 8 } } ],
  "tracks": [ { "id": "logo", "type": "text", "text": "popost", "box": [0.82, 0.04, 0.14, 0.06],
                "during": { "segment": "shot-01", "from": 10 }, "style": "label", "enter": { "preset": "fade" } } ] }
```

- **Material**: a file the project uses, with an `id`: `kind` is `image`, `video`, `audio` or `font`; an audio
  material may name a `words` file (the time of every spoken word, written by `--speak`; the `<file>.wav.words.json`
  a voice leaves beside its WAV is taken as it is), or a sound of the effects catalogue by `effect` (its id;
  `video-sfx.md`), fetched at render when its file is missing.
- **Segment**: one shot, in order; the video is the segments one after another, each `frames` long. Its **base** is
  what fills it: `{ "color": "#101014" }` (or a gradient: `{ "type": "linear", "angle": 160, "stops": [ { "at": 0,
  "color": "#1b1f3b" }, { "at": 1, "color": "#e94e77" } ] }`), `{ "material": "<id>", "fit": "cover" }` for a picture
  or footage (footage also takes `in`, `speed`, `audio`: a gain in dB or `false`; left out, its own sound is kept only in
  a project with no `audio` track, and `resample`; a picture a `camera`: `{ "zoom": 0.04 }` or keyframed
  `moves`; both take `focus` and an `overlay`), or `{ "scene": "scenes/x.html", "slots": { ... } }`.
- **A length that follows speech**: a segment that plays a speaking clip writes `"follow": {}` in place of `frames`:
  it lasts from where the clip starts in it to the end of what the clip says, and a `tail` of air (frames, default
  0.2 s), never into the next line and never past the clip. `"follow": { "until": 2 }` ends it after the clip's 2nd
  line (the order of its `<clip>.speech.json`), `"follow": { "clip": "<video track id>" }` follows a window placed in
  the segment, or one that runs on through it from an earlier segment (`"through"`), from where its clip has got
  to. `"follow": { "from": 2 }` starts the clip in the segment at its 2nd line (its first word less a short
  lead, never inside the words before), whatever `in` the use has. So one take played by several uses gives each its
  own lines: a full-frame segment `"follow": { "until": 1 }`, then a segment whose window says the rest
  `"follow": { "clip": "<window id>", "from": 2 }`. **A speaking clip is never cut into files with another tool**
  (ffmpeg, an editor): a cut made by ear runs past the pause, the file then holds the first words of the next line,
  and the video says them twice. Two uses that play the same speech of a clip are an error that names both. A footage
  base that writes `"in": "continue"` plays the clip of the segment before on from where it
  stopped, so a clip over several segments, each to the end of one of its lines, cuts at the clip's own pauses. A
  window does the same with `"continues": true` on its video track (in place of `in`): it starts on the frame where the
  segment before stopped the same clip, as its footage or in a window, so one take runs through a run of segments
  without a frame skipped or shown twice; `"opacity": 0` on the window lets a segment hear the take and show something
  else. Which of the two: one window with `"through"` when the take stays in a window over several segments (its
  `moves` change the window's place); continued windows when each shot has its own item, as a fill writes them, or the
  take alternates between a window and the full frame. A continued window also plays on after one that ran `through`. The
  times are the words heard in the clip (`popost video speech-check`), else the slots its lines were asked for; the
  build turns them into frames, so every command sees a plain length. The length of a speaking shot comes from the
  accepted clip: never copy the reference's frames onto it. To trim, change `tail`; the Studio's duration does.
- **Frame rate of footage**: frame `i` of a use shows source frame `in + round(i × fps × speed / canvas.fps)`, the
  nearest one. A clip whose rate does not divide into the canvas's shows some frames twice (24 fps on a 30 fps canvas:
  one in five), unevenly, which stutters on steady motion. `"resample": "interpolate"` on that footage (a base or a
  video track) makes the frames in between by motion interpolation when the project is built; `"nearest"`, the
  default, keeps the clip's own frames. `check` names every use that stutters where its clip moves. Interpolation can
  smear fast hands and things passing in front of one another: look at the frames, and leave a clip in which a person
  speaks as it is. Never change `canvas.fps` or `speed` to hide it.
- **Crop**: `"fit": "cover"` fills the box and cuts what does not fit; a box of other proportions than its picture
  keeps only part of it (a 16:9 clip in a portrait box keeps a third of its width). `"focus": [x, y]` (fractions of
  the picture, default `[0.5, 0.5]`) centres the crop on that point of the picture, as far as its edges allow: a face
  at 65% of the width and 40% of the height is in the middle of the box with `[0.65, 0.4]`; `[0, 0.5]` keeps the left
  edge and `[1, 0.5]` the right. It is taken by a picture or footage base and by `image` and
  `video` tracks. The window must keep the shot's focus (a person, a product, a hand at work, a screen, the words in
  the picture): `check` says how much a window cuts on which sides, and `popost video frame <project> --item <id>
  --out window.jpg` shows the window at a few moments above the whole picture with the kept part outlined.
- **Subject**: `"subject": { "what": "the host, head and shoulders", "person": true, "box": [x, y, width, height] }`
  on a picture or footage base or an `image` or `video` track says what this use of the file is about and where it
  is, in fractions of the picture; `"keys": [{ "at": 2.5, "box": [...] }, ...]` in place of `box` when it moves (`at`:
  seconds of the clip, in order; straight lines between keys). Write it after looking at the frames the window shows
  (`popost video look <clip> --at ...`). `check` holds it against the window, or the opening an overlay leaves, at the
  window's start, middle and end and at the keys: cut by more than a tenth is an error that names the side, the moment
  and the `focus` or box that holds it; whole but far off the middle or tiny is a warning. A file that shows a person
  of the cast (its request's `cast`, or the speaker of its speech) shown in a window or under an opening must carry a
  subject: `check` says where one is missing. A clip nothing records the people of (footage the user gave, most
  often) that has sound or speech, or plays where the reference speaks on camera, needs a subject that states
  `"person": true` or `"person": false` in such a window (a screen recording under a voice-over is `false`); a person
  is then held to the window and looked at before delivery like a cast one. A person is kept head and shoulders
  whole, reasonably centred or placed by design; for any other subject the judgement is yours. The window sheet draws
  the subject in cyan.
- **Overlay**: `"overlay": { "scene": "scenes/marks.html", "slots": { ... } }` on a picture or footage base draws a
  scene with a transparent ground over it, told on every frame which source frame is on screen and where the picture
  lies, so a box, an arrow or a label can follow something in the footage ([video-overlays.md](video-overlays.md)).
  An overlay that paints all but a part of the canvas frames its footage: `check` measures that opening and checks it
  as a window (`"opening"` declares where you mean it).
- **Transition**: the segment's `in`, the change from the shot before: `transition` is one of `cut`, `fade`,
  `flash`, `dissolve`, `wipe`, `slide`, `zoom`, `spin`, `blur`, `glitch`, `shake`, `whip`, with `frames` and,
  by kind, `direction`, `mode` (`push`, `cover`, `reveal`), `via` (`black`, `white`), `side`, `strength`. A
  transition overlaps the cut; it never changes the length of the video.
- **Track**: something laid over the segments. `text`, `image`, `shape` and `video` tracks are items with a
  `box` that stays where it is (only `enter`, `exit` and `loop` move it; an `image` or `video` item's `moves` change
  the box itself, below), a `during`, and optionally `enter` / `exit` (`preset`: `none`, `fade`, `pop`, `scale-in`, `slide`,
  `wipe`, `type`, `blur`), a `loop` (`pulse`, `float`, `sway`, `blink`, `spin`), `rotate`, `opacity`,
  `border`, `shadow`, `z`. A text's `style` is a name (`headline`, `subtitle`, `label`, `caption`) or an object
  (`size` as a fraction of the canvas height, `weight`, `color`, `align`, `stroke`, `background`, `spans`, ...).
  A `caption` track holds `cues`, each a `text` with its own `during`. An `audio` track plays a material, with
  `gain` in dB, and `gaps`, `[[from, to], ...]` in seconds of the video, on which it is silent (the music breaks of
  the reference, `video-sound.md`).
- **A window that moves**: footage or a picture whose window changes place, size or outline while it plays (full-frame
  footage that shrinks into a rounded rectangle and becomes a round bubble in a corner, a bubble that grows into a
  large window, a window that travels across the page) is **one `video` (or `image`) item with `moves`**, over a scene
  that draws the designed page:

  ```json
  { "id": "host", "type": "video", "material": "host", "fit": "cover", "focus": [0.52, 0.34],
    "during": { "segment": "shot-02", "through": "shot-04" },
    "box": [0, 0, 1, 1], "border": { "color": "#ffffff", "width": 0.004 },
    "subject": { "what": "the host, head and shoulders", "person": true, "box": [0.36, 0.08, 0.32, 0.62] },
    "moves": [ { "from": 0, "to": 14, "box": [0.848, 0.039, 0.144, 0.256], "mask": "ellipse" },
               { "segment": "shot-03", "from": -12, "to": 0, "box": [0.035, 0.12, 0.33, 0.75], "radius": 0.05 },
               { "segment": "shot-04", "from": 0, "to": 12, "box": [0.02, 0.69, 0.144, 0.256], "mask": "ellipse" } ] }
  ```

  The item starts in its own `box`, `radius` and `mask` (`[0, 0, 1, 1]` with no radius is the full frame). Each move
  takes it, on frames `from` to `to`, to a new `box` and outline, eased (`ease`: `in-out` by default, `linear`,
  `in`, `out`); between moves it rests where the last one left it. Frames count from the item's first frame, or
  from the first frame of the `segment` a move names (then they may be negative: `-12` to `0` ends on the cut).
  What a move leaves out stays: a move with only `box` keeps a circle a circle; `"radius"` alone ends as a rounded
  rectangle, `"mask": "ellipse"` as an ellipse (a circle when the box is square on screen: equal pixels, not equal
  fractions), `"mask": "none"` takes the mask off. On every frame the picture is fitted to the box of that frame
  (`fit`, `focus`), so a person scaled into a small circle is the whole person, small: write a `focus` on the face
  and a `subject`, and `check` holds the person to the window before, during and after every move. `border` and
  `shadow` give the window its ring and its shadow and travel with it (the full frame wears no ring: the border grows
  on as the window leaves the full frame and thins away as it returns to it); `z` puts text or shapes above it. The clip
  plays on by its own clock whatever the box does: `in`, `speed`, its sound and lengths that follow its speech are
  the same with or without moves. `popost video frame <project> --item host --out window.jpg` shows the window cut
  out where it is at each moment. **Never** build this as full-frame footage under an overlay with a hole that moves,
  with camera shifts to slide the person under the hole: nothing scales the footage into the hole, so a small hole
  shows a close-up of a part of the face. `check` refuses that, and names the item to write instead. In `fill.json`
  the item goes in the shot's `items` with the same `moves` (frames from the item's first frame).
- **During**: when an item is on screen. `{ "segment": "shot-02", "from": 4, "to": 60 }` counts frames from the start
  of that segment (`to` may run past its end). `{ "segment": "shot-02", "through": "shot-04" }` keeps it on screen to
  the end of a later segment, whatever the lengths between (one clip that plays on while the shots change under it). `{ "phrase": "every word on time", "lead": 4, "hold": 10 }` puts it on
  the words of a voice that has a words file, so it moves with the voice. `{ "beat": 7 }` puts it on the line a clip
  says with that beat (the number its speech receipt gives the line), and `{ "line": 2, "of": "<segment or video
  track id>" }` on a line of the clip that plays there, both with `lead` / `hold`: placed where the line is heard, so
  a caption or a label stays on its words when a length that follows speech moves them. A caption never runs into
  the next one.

## The record of the reference (reference.facts.json)

`template fill` also writes `reference.facts.json`, written again with every fill: the template the project was filled
from (`template.dir`, from the project directory), the caption band and the size of its letters (`captions`), and for
every reference shot the segment made of it, its length in the reference's frames, what it most likely is (`looks`),
the share of its middle picture that is not ground (`fill`, when describe measured it) and the text the reference
showed in it (`text`, when describe read text). The checks compare the project with it: `popost video check` holds
the captions' size to the reference's, and `scene check` holds each scene's `fill` to its shot's and warns about the
reference's own words and figures. Never edit it, and never take words or numbers from it: they are the reference's.
A project made by hand has none, and every check works without it.
