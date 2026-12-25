# Step 5. Write the scenes

Step 5 of [making a video](video.md), whose rules for every step hold here; before it: [step 4, Write the lines and the fill](video-step-4-lines.md); after it: [step 6, Build with the voice, and check](video-step-6-voice.md).

This step decides most of the result: the reference's look and motion live in its designed shots. Write one HTML file
in `project/scenes/` for every `scene` of fill.json, drawing the whole shot with the reference shot's layout, colours,
type and motion (its entry in `ref/elements.json`, its frames) and the new content. Shots of one design (three numbered steps) can share
a file with different `slots`.

**Look at the motion first.** `ref/REFERENCE.md` has a `Movement:` line when shots move throughout, and `timeline.md`
marks each such shot `MOVES THROUGHOUT`. For every one of them, and for every shot when the reference is motion
graphics, do this before writing its scene; it is not optional:

1. Open `ref/shots/NN-frames.jpg` (consecutive frames with their times) and say what moves, from where to where, and
   what keeps moving after the main move.
   When `ref/shots/NN.md` has "Movements, part by part", the shot is one long animation without cuts: open every
   `ref/shots/NN-part-PP.jpg` and write the scene part by part (`<skill>/references/video-motion.md`, "A long animation
   without cuts").
2. Read `ref/shots/NN.md`, "Motion events": the measured curve of the shot's main moving element (start, duration,
   overshoot, bounces, squash, the closest easing, ready to paste). For another element, measure it:
   `popost video measure curve reference.mp4 --from S --to S --roi x,y,w,h`.
3. Read `<skill>/references/video-motion.md` (the motion rulebook and its recipes) and search the effects catalogue
   (`popost video scene example --search "<what moves>"`, `<skill>/references/video-effects.md`) before drawing an
   effect by hand.

The rules (the whole contract: `<skill>/references/video-scenes.md`):

1. A whole HTML page; `html, body` exactly the canvas size (step 2), `margin: 0`, `overflow: hidden`. Inline `<style>`
   and SVG; pictures by a path relative to the scene file (`../assets/logo.png`); nothing from the network.
2. Motion: CSS `@keyframes` with `animation: <name> <duration> <delay> both`, written as if the shot started at
   0 s; the engine sets every animation to the frame's time. A counter or a typed text:
   `window.__popostScene = { render(seconds) { ... } }`, which sets everything it changes from `seconds` alone.
   Motion in sequence (a list that staggers in, several elements one after another): a GSAP timeline, after
   `popost video scene library project`; read "A timeline library" in `video-scenes.md` first. A bounce, a slam, a
   pop, a draw-on, a morph, particles, a glitch, a counter, lit 3D: the motion helper
   (`popost video scene library project --name motion`), three.js (`--name three`) or an entry of the effects
   catalogue, as `video-motion.md` shows; never one element dropping on a CSS keyframe where the reference bounces.
   With a voice, or a clip that speaks in the shot, bring each thing on at the line, beat or word that says it
   (`popost-times.js`: "On the voice" in `video-scenes.md`), never at the reference's seconds: a shot whose length
   follows speech is as long as its clip speaks (own clock or `"planned"`: "The length of the shot" there); a list said point by point and pages shown one by one are the `list-cards` and `page-flip`
   examples (`popost video scene example list-cards --set items=... --out project/scenes/shot-NN.html`).
3. Never: `setTimeout`, `setInterval`, `requestAnimationFrame`, `Date.now()`, `performance.now()`,
   `Math.random()`, CSS `transition`, `<video>`, `<audio>`, `<iframe>`, `fetch`.
4. Use the actual filled shot's clock. Match the reference entrance, dwell, exit and handoff; do not move every
   entrance into the first half or erase an observed exit. After speech retiming or custom-transition ownership
   changes, export `video replication timeline project` and refresh the event map. All related layers use that
   same clock and viewport, including marks, cursor, number cells and their labels.
5. Put `data-slot="name"` on each element that holds only a text (or an `<img>`) of the topic: the check warns when
   the glyphs of a marked text leave its box, or when a box around it with `overflow: hidden` cuts them off. A fill's `"slots": {"name": "new words"}` replaces its text (an `<img>`'s
   `src`, as a path relative to the scene file: `"../assets/new.png"`).
6. Keep the caption band (`slots.captions.box`) free of the scene's own text; never draw the captions yourself.
7. Fonts of the machine (`fc-list : family` lists them): `font-family: "Noto Sans CJK SC", "Noto Sans", sans-serif`.
   The check measures the glyphs: a `line-height` of 1.2 holds Chinese text, Latin letters that reach below the line
   (g, p, y) need 1.4 or room below.
8. A scene never plays a clip's frames itself. A clip is the shot's footage (`"footage"` in fill.json, or a
   `"video"` item); a box, an arrow or a label that must stay on something in it is drawn by the shot's `"overlay"`,
   a scene with a transparent ground that is told which frame of the clip is on screen (`<skill>/references/video-overlays.md`).

Start from this example (1280x720: a card slides in, a label fades up, a number counts up); change its sizes,
layout, colours, words and motion to the reference shot's:

```html
<!doctype html>
<html><head><meta charset="utf-8">
<style>
  html, body { margin: 0; width: 1280px; height: 720px; overflow: hidden; background: #1d2b53;
               font-family: "Noto Sans CJK SC", "Noto Sans", sans-serif; }
  .card { position: absolute; left: 380px; top: 140px; width: 520px; padding: 32px 36px; box-sizing: border-box;
          background: #ffffff; border-radius: 12px; animation: slide-in 0.6s cubic-bezier(.2,.8,.2,1) 0s both; }
  .label { font-size: 22px; font-weight: 700; line-height: 1.4; color: #e76f51; animation: fade-up 0.4s ease-out 0.5s both; }
  .title { font-size: 44px; font-weight: 800; line-height: 1.4; color: #1d2b53; }
  .count { position: absolute; left: 380px; top: 380px; font-size: 64px; font-weight: 800; line-height: 1.4;
           color: #ffffff; animation: fade-up 0.4s ease-out 0.8s both; }
  @keyframes slide-in { from { transform: translateX(-900px); } to { transform: none; } }
  @keyframes fade-up { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
</style></head>
<body>
  <div class="card">
    <div class="label" data-slot="label">WEB PERFORMANCE</div>
    <div class="title" data-slot="title">Why fast pages win</div>
  </div>
  <div class="count" id="count"></div>
  <span data-slot="value" hidden>53%</span>
  <script>
    // Counts from 0 to the number in the slot "value" between 0.8 s and 2.0 s, then holds.
    window.__popostScene = { render: function (seconds) {
      var value = document.querySelector('[data-slot="value"]').textContent;
      var p = Math.min(1, Math.max(0, (seconds - 0.8) / 1.2));
      document.getElementById('count').textContent = value.replace(/\d+/, function (n) { return String(Math.round(n * p)); });
    } };
  </script>
</body></html>
```

Save the text of every source you take a figure or a claim from into `project/source/` (a `.txt` or `.md` file
each, the request too), so that `scene check` can find every number a scene or a caption shows.

A shot whose change in is `custom` (TEMPLATE.md: `custom in, drawn by ...`) is drawn by one scene that holds both
pictures and the moving object, frame by frame as `ref/transitions/NN.jpg` shows it. "Drawn by the scene of the shot
before": that scene ends with the effect, and `template fill` moves the cut to the effect's end, so the scene runs on
over the first frames of the next shot and must show that shot's beginning as the effect reveals it. "Drawn by this
shot's scene": the cut moves to the effect's start, and the scene begins with the effect over the end of the shot
before. Start from the nearest example scene when there is one (an object that leads a reveal, a card that turns in
depth, doors that fold, a wipe in streaks: `popost video scene example` lists them with their parameters), set its
parameters from the shot's measured "Paths" and hold a sheet of its frames against the reference's
(`<skill>/references/video-scenes.md`, "Example scenes with parameters"). When the effect is the footage itself changing its window (a presenter's full frame that shrinks into a bubble, a bubble that grows into a
large window and travels), the scene draws only the page; the clip is one `video` item with `moves` over it
(`<skill>/references/video-project.md`, "A window that moves"; in `fill.json`, the shot's `items`), never a hole in
an overlay over full-frame footage. Never replace the effect by a preset, and never patch `video.json` with a script after `template fill`: the
template holds it. Layers the reading gave the role `platform` or `creator` (a watermark, an account, the platform's
end card, the author's face or name) are never drawn.

When every scene file exists, build the project and check the scenes:

```bash
popost video template fill template --fill fill.json --out project
popost video scene check project --shots project/scene-shots
```

`template fill` writes `project/video.json` and leaves your files alone. `scene check` opens every scene and keeps
three frames of each, `project/scene-shots/segment-NN-fFRAME.png` (NN: the shot). Correct every error and warning
about a scene; run `scene check` again (`template fill` again only when fill.json changed). Then open the middle frame
of each scene beside `ref/shots/NN-frames.jpg`: the same kind of picture, elements in the same places, as dense, the
same colours, every text legible and inside its box (the check does not see text that runs out of a box around it
that does not hide its overflow). Correct the scene where they differ.

Done when: `scene check` prints `"ok": true` with no warning about a scene, and each scene looks like its shot.

When the output frame rate is specified, set it when saving the template (`template save ... --fps 60`, for example);
fill preserves that rate. Do not manually convert the filled project later. A default save keeps the existing
economical rate policy.

A spoken strict fill writes `replication.timing.json`, bound to the source revision and compiled target timeline.
`replication timeline project` lists each event's source and expected target span. Refresh scene timing and
implementation bindings from that clock after a refill; never copy old source-frame numbers into the retimed plan.
A changed timeline invalidates the old map.
