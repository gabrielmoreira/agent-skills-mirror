# Drawing over footage: overlays

The contract of an overlay, a scene drawn over a picture or footage base that follows what the footage shows. It is a
scene in every other way ([video-scenes.md](video-scenes.md)); read this page when a shot draws something that must
stay on a thing in a clip.

A scene never plays a clip's frames itself: no frames of a clip drawn into a canvas or swapped in an `<img>` one after
another. Its frames would not be shown in step with the video's (a clip of another frame rate repeats some of them
unevenly), whatever is drawn over them would slip against the picture, and every scene that loads them loads them all.
`scene check` warns about a scene that loads a long run of pictures numbered one after another.

A clip is footage: the segment's base (`{ "material": "<id>", "in": 48 }`), or a `video` item for a window. What lies
over it and must stay on something in the clip (a box round a thing that moves, an arrow, a label that rides along, a
line drawn on the picture) is the base's **overlay**: a scene with a transparent ground, drawn over the footage and
under the project's tracks, on the segment's clock.

```json
{ "id": "shot-03", "frames": 96,
  "base": { "material": "clip-3", "in": 48, "resample": "interpolate",
            "overlay": { "scene": "scenes/shot-03-marks.html", "slots": { "label": "New" } } } }
```

- The overlay is a scene page ([video-scenes.md](video-scenes.md): `render`, CSS animations, a paused timeline, slots, fonts), with
  `background: transparent` on `html, body`: the footage shows through wherever it draws nothing. `offset` (seconds)
  is added to its clock, as to a scene base's. A picture base takes an overlay too.
- `render(seconds, fps, footage)` gets the base's clock as a third argument (also `window.__popostScene.footage`):
  `frame`, the source frame on screen (a whole number, the one `in` and `speed` give); `position`, the exact source
  position (a fraction between frames with `"resample": "interpolate"`, else `frame`); `fps` and `frames`, the clip's
  rate and length; `box`, `[x, y, width, height]` in CSS pixels, where the whole picture of the clip lies on the canvas
  after its `fit`, `focus` and camera (it reaches past the canvas when the fit crops). A picture base gives frame 0.
- Time what follows the picture by `footage.position`, never by `seconds`: the two drift apart with `speed`, with a
  clip of another rate, and when the clip ends before the shot (it holds its last frame). Place it by `box`: a point at
  `[u, v]` of the clip's picture (fractions) is at `box[0] + u × box[2]`, `box[1] + v × box[3]` on the canvas.
- Where the thing is in the clip: open a few of its frames (`popost video look assets/clip.mp4 --at 2,2.5,3 --out
  clipframes`; source frame = seconds × the clip's fps), or measure its path (`popost video measure curve
  assets/clip.mp4 --from 2 --to 3.4 --roi ...`: `from` and `to` are fractions of the frame). Key its box at those
  source frames, enough keys that a straight line between two of them stays on it.
- Text and marks that do not follow anything (a title over the clip) need no overlay: a `text` track does it.

**No fake matte.** Some effects need the person cut out from the background: something the person wears (a costume
sticker that fits the body, with the hands in front of it), something between the person and the background, text
behind the head. A fixed shape drawn over a moving person is not that effect: an apron drawn as a fixed SVG covers
the chin as soon as the head moves, and a soft hole of fixed size where the head "should be" lets the letters cross
the hair. This engine has no person matte, so until one exists:

- Place the element where it does not overlap the person in any frame of the shot: the word beside or above the
  head, the sticker beside the body, sized and timed as in the reference. Look at the first, the middle and the last
  frame of the shot to be sure.
- An element that follows a thing in the clip without having to go behind or around it (a label that rides along, a
  box round an object) is an ordinary overlay keyed to the clip's frames, as above.
- Write in the delivery notes what was simplified and why ("the word stands beside the head, not behind it: no
  person matte"). Never present the simplification as the effect.

**An overlay that frames its footage.** One that paints the canvas but a part of it (a panel round a window, a frame
that closes in on the presenter) shows the clip only through that opening, a window like a `video` item's box.
`check` measures the opening from the overlay itself at five moments of the shot (kept in `.cache/openings` until the
overlay or its base changes) and checks it as a window: how much of the clip it hides, on which sides, at which
moments. `popost video frame <project> --item <segment id> --out window.jpg` shows the opening at a few moments above
the whole clip with the part it shows outlined. `"opening": [x, y, width, height]` (fractions of the canvas) in the
overlay says where you mean it once it has settled: `check` warns when the overlay draws it elsewhere, and uses it
where nothing can measure. A clip played under an opening is composed for it: what the shot is about lies in the part
of the frame the opening shows ([video-performers.md](video-performers.md), "Where a clip is shown"). The base's
`subject` (`video-project.md`, "Subject") is checked against the opening at its moments: `check` names the opening, or
the `video` item and `focus`, that would hold it.

An opening is for a frame that stays where it is. Footage whose window **changes place or size** (the full frame that
shrinks into a bubble, a bubble that grows into a large window and travels) is never an opening that moves over
full-frame footage, with or without camera shifts under it: the footage keeps the size of the canvas, so the opening
shows a close-up of whatever part lies under it. It is one `video` item with `moves` over a scene that draws the
page (`video-project.md`, "A window that moves"): the clip is then fitted to the window on every frame.

A ring that follows a thing across the clip, with a label above it:

```html
<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 1280px; height: 720px; overflow: hidden; background: transparent; }
  .ring { position: absolute; left: 0; top: 0; border: 4px solid #ffd60a; border-radius: 12px; box-sizing: border-box; }
  .label { position: absolute; left: 0; top: 0; padding: 4px 12px; border-radius: 6px; background: #ffd60a; color: #111;
           font: 700 24px/1.2 sans-serif; animation: show 0.3s 0.4s both; }
  @keyframes show { from { opacity: 0; } to { opacity: 1; } }
</style></head>
<body>
  <div class="ring"></div>
  <div class="label" data-slot="label">New</div>
  <script>
    // Source frame -> [x, y, width, height] of the thing, fractions of the clip's picture; straight lines between keys.
    var keys = [[48, [0.20, 0.42, 0.16, 0.28]], [72, [0.41, 0.40, 0.16, 0.28]], [110, [0.63, 0.43, 0.17, 0.29]]];
    var at = function (f) {
      var i = 0;
      while (i < keys.length - 2 && f > keys[i + 1][0]) i++;
      var a = keys[i], b = keys[i + 1], t = Math.min(1, Math.max(0, (f - a[0]) / (b[0] - a[0])));
      return a[1].map(function (v, k) { return v + (b[1][k] - v) * t; });
    };
    var ring = document.querySelector('.ring'), label = document.querySelector('.label');
    window.__popostScene = { render: function (seconds, fps, footage) {
      var r = at(footage.position), box = footage.box;
      var x = box[0] + r[0] * box[2], y = box[1] + r[1] * box[3];
      ring.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      ring.style.width = r[2] * box[2] + 'px';
      ring.style.height = r[3] * box[3] + 'px';
      label.style.transform = 'translate(' + x + 'px,' + (y - 44) + 'px)';
    } };
  </script>
</body></html>
```

In a filled project the overlay goes on the shot in fill.json, beside its footage or picture:
`{ "footage": "assets/clip-3.mp4", "in": 48, "overlay": { "scene": "scenes/shot-03-marks.html" } }`. `check` and
`scene check` look at it as at a scene (its problems are at `segments[k].base.overlay`); the draft export bakes it
into its segment's video with the footage under it.
