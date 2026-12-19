# Video Studio and preview debugger

Edit mode uses the Studio interface described in [video-editing.md](../../../references/video-editing.md).
The read-only debugger retains measurement lanes for development.

A local page that shows what the engine renders at any frame, how the timeline is laid out, and how a render compares
with a reference video and with the measurements. Read-only by default: it never writes to the project. With
`--edit` it becomes an editor of the same page (see [Edit mode](#edit-mode)).

## Start

```bash
popost video preview <project-dir> [--reference <video>] [--measure <render measure.json>] \
  [--reference-measure <reference measure.json>] [--port 4317] [--edit]
```

The command prints one JSON line with the URL and runs until it is stopped (Ctrl+C, or the host aborting it), like
`popost serve`. From code: `openPreview(rt, args)` (port 4317, or any free port when that is taken) or
`startPreview(rt, opts)` (returns `{ url, close }`; `edit: true` for edit mode), both from `index.ts`. It binds
127.0.0.1 through the runtime's local server (`rt.processes`); a host without one cannot run a preview.

## Features

- Stage: the compiled page of the project in an iframe, scaled to fit, driven only by `applyFrame(n)`.
- Reference video beside it at the same time, paused on the frame; a browser video seek is near, not frame-exact.
- Transport: play / pause, step -1 / +1 / -10 / +10, first / last, slider, frame and time, speed 0.25x / 0.5x / 1x / 1.5x / 2x.
- Keys: Space, Left / Right, Shift+Left / Shift+Right, Home / End; a box to jump to a frame.
- Lanes to scale in frames, click to seek: seconds, segments with transition bands (kind, length, direction),
  one lane per item (entrance and exit shaded and named), audio.
- Measurement lanes: boundaries and motion events of the render and of the reference, under the project's lanes.
- Overlays: item boxes with ids, measured motion events active at the frame, a safe-area guide.
- Side panel: the selection (clicked, or under the playhead) as resolved JSON, check's problems, the score table,
  which measurements are loaded, the draft notes.
- Live reload when video.json, a material file, a measurement or draft-notes.json changes; the frame is kept. The
  runtime has no file watcher: those files are looked at every half second (`watch.ts`).
- A project with errors shows the list of problems on the stage (location, message, allowed values, fix).
- Interface in English or Chinese (button in the header; the default follows the browser's language).
- Light and dark themes from the system setting; works from 1280x720 up.
- Media load where the playhead is, not all at once: a sound's voice is made when the playhead is inside its
  place or within 2 s of it and let go 4 s away from it (`shell/studio/audio.ts`). The sounds that start within 20 s
  after the playhead are fetched and decoded ahead, the nearest first (what is needed now alone, then two at a time).
  The picture never plays ahead of its sound: where the sound under the playhead has not arrived (at play, after a
  jump, a sound the playhead runs into), the frames wait for it with a spinner on the play button, 10 s at most.
  So that the wait is short, a sound is read in pieces of 3 s of its file, with ranged requests, never the whole
  file: from an MP4, MOV or M4A the AAC frames of those seconds, found by the file's index and put together as an
  AAC stream (`shell/studio/mp4-sound.ts`, the index read once; a clip with its own sound is megabytes of picture);
  from a WAV file the samples of those seconds (`shell/studio/wav-sound.ts`; a music track of two minutes is 23 MB).
  The piece after the one that plays is fetched while it plays and started on the audio clock at the sample the one
  before ends on, so the pieces are heard as one sound; a jump stops the downloads the playhead has left. Any other
  file (MP3), sound that is not AAC, a fragmented file and a server without ranges are fetched whole. Decoded sound
  is played from memory on the audio clock, started at the exact place of the frame and never sought while it plays
  (`shell/studio/audio-buffers.ts`: whole files up to 48 MB, 192 MB of decoded sound kept); a sound
  at another speed, a larger file or one the browser cannot decode plays through an audio element. A waveform is made for a sound bar
  once it is scrolled into view, two at a time, from `/api/peaks`, and a host without that route gets one only for
  sound files under 3 MB, which the page decodes itself (`shell/studio/waves.ts`); the page decodes the images of the
  shown segments and their neighbours before the first frame and the rest when the browser is idle (`page/main.ts`);
  clips play from their video files for the visible layers and the next two (`shell/footage.ts`).

## Files it looks for

- Render measurement: `--measure`, else `measure.json`, `render.measure.json` or `replica.measure.json` in the project.
- Reference measurement: `--reference-measure`, else `reference.measure.json`, `reference-measure.json` or
  `truth.json` (the round trip's truth) in the project.
- The score is `scoreMeasures(reference, render)` from `src/score`, shown when both measurements are there.

## Routes

`/` shell, `/page` compiled page (422 with the problems), `/project/<file>` project files (nothing outside the
directory), `/reference` the reference video with Range support, `/api/state` JSON (`protocol.ts`), `/api/events`
server-sent "reload" events, `/api/peaks?file=<file>` the waveform of a project file's sound as `{ peaks }` (500
numbers measured by ffmpeg, kept in `.cache/peaks/` by the hash of the file; `peaks.ts`). Without `--edit` only GET and HEAD are answered (405 otherwise). Tests:
`tests/video/preview-server.test.ts`, `tests/video/preview-shell.test.ts`.

## Edit mode

`--edit` (`startPreview(rt, { edit: true })`) turns the same page into an editor of video.json: select something, change
it, see it, save it. Code: `edit/` (server) and `shell/edit/` (page). Tests: `tests/video/preview-edit.test.ts`,
`tests/video/preview-edit-shell.test.ts`.

### In the page

- Select: click an item on the stage (the nearest one under the pointer at the frame), its bar or lane name in the
  lanes, a segment in the segment lane, or a chip in the panel. Escape clears the selection. The selection is kept in
  the browser's session storage, so a reload of the page keeps it.
- The side panel is a form built from the selection's SOURCE in video.json (not from the resolved timeline); where
  the timeline plays something else (a default, a resolved value) it is shown beside the field as "→ value". Text
  item: text, box, when (segment, from, to; or phrase, occurrence, lead, hold), style (preset style or own size,
  colour, weight, align), entrance and exit (preset, frames, direction, ease), look (rotate, opacity, z). Image, shape
  and video items: box, when, what they show (material, fit, corners, mask; shape and colour; first frame and speed),
  entrance, exit, look. Caption track: box, style, entrance and exit, and every cue with its text and its span.
  Segment: length, the transition into it (kind, frames, direction, mode, via, side, ease, strength), its base
  (colour, or material, fit, first frame and speed). Audio track: material, gain, start. Allowed values and ranges
  come from the zod schema (`GET /api/schema`) and from `src/presets`; an emptied optional field is removed, so its
  default applies again. A field commits when you press Enter or leave it (Ctrl+Enter in a text box).
- Stage: drag the selected item to move it, its corners and edges to resize it (Shift keeps the proportions), always by
  whole pixels of the canvas; the numbers show while dragging. Arrow keys move it by one pixel of the canvas,
  Shift+arrow by ten (nudges less than 0.4 s apart are one step). One operation per drag, sent on release.
- Lanes: drag an item's bar to move it in time (it changes segment when its start leaves its own), its ends to change
  from / to, and the grip at a segment's end to make that segment longer or shorter (the readout gives the change of
  the video's length). Edges move by whole frames and snap to the playhead, to segment borders and to the measured
  boundaries of the reference within 4 pixels; the readout names what they snapped to. Items placed on spoken words
  (phrase spans) are not dragged: change their lead and hold in the panel.
- Buttons in the header: undo, redo, add a text at the playhead (in the segment under it, two seconds, centred, style
  "subtitle"), duplicate the selection, delete the selection, render. Keys: Ctrl+Z undo, Shift+Ctrl+Z or Ctrl+Y redo,
  Delete deletes the selection, Escape clears it. Keys typed into a field belong to the field.
- The status line at the top of the panel says what was saved ("Saved: title.box") or why not (the first problem and
  its fix); every problem of a refused edit is also shown under the field it names.
- Render: writes `<project-dir>/out.mp4` with `renderVideo`; the progress and the result (frames, seconds, the file)
  show in the panel, and "Play it beside the stage" plays the render in the reference player's place, frame-locked
  like the reference.

### Routes (edit mode only)

| Route | Body | Answer |
|---|---|---|
| `POST /api/edit` | one operation (below) | 200 `{ ok: true, op, step, label, history, state }`; 400 (a bad operation or path), 409 (video.json is not valid JSON), 422 (check found an error): `{ ok: false, problems, history }` and nothing written |
| `POST /api/undo`, `POST /api/redo` | none | the same as an edit; 409 when there is nothing to undo or redo |
| `POST /api/render` | none | 202 `{ ok: true, render }`, 409 while a render runs; then `render` events on `/api/events` |
| `GET /api/schema` | | the JSON schemas of the parts the form edits, made from `src/project/schema.ts` |

`/api/state` gains `source` (video.json as written) and `edit` (`{ undo, redo, backup, render }`) in edit mode.

### Operations

A path addresses the JSON of video.json by keys and indexes: `["tracks", 2, "box"]`, or the same as the text
`"tracks[2].box"` (the form of a problem's location).

| Operation | Does |
|---|---|
| `{ "op": "set", "path": P, "value": V }` | V at P: an object's field (new or existing) or an existing entry of a list |
| `{ "op": "insert", "path": P, "value": V }` | P ends in an index of a list; V goes in before that entry (index = length appends) |
| `{ "op": "remove", "path": P }` | removes a list's entry (the ones after it move up) or an object's field |
| `{ "op": "move", "path": P, "to": N }` | P ends in an index of a list; that entry moves to index N of the same list (the order of tracks) |

Each operation is applied to the JSON in memory, then checked exactly as `popost video check` checks
(`edit/check.ts`: parse, read the video materials and the words files, `checkProject`, resolve). Only with no error is
video.json written: to a temporary file in the same directory, then renamed over it. A path that does not walk the
JSON (an index past the end, a key on a list, a field of a number), a key like `__proto__`, or a field the format does
not know (the schema only warns about those; the editor refuses them) is refused with the location, a message and a
fix. The file keeps its indentation and final newline.

### History and backup

- Undo and redo are kept in memory, up to 100 steps; they end with the server.
- On the first edit of a session, the video.json the session started with is written to `video.json.bak`. Later
  edits of the same session never overwrite it; the first edit of the next session replaces it with that session's
  starting point.
- An edit made outside (the watcher sees video.json change to something the editor did not write) is taken as the new
  state: it becomes a step of its own (undo takes it back too) and redo is cleared.

### What it never does

- It listens on 127.0.0.1 only: `startPreview(rt, { edit: true, host })` with any other address refuses to start.
- Without `--edit` no route writes anything; every POST is answered 405.
- A POST whose Origin is not the page's own (`http://127.0.0.1:<port>`, `http://localhost:<port>`) or whose
  Sec-Fetch-Site is another site is refused (403), as is a Host header that does not name the server (403), and a body
  over 1 MB (413).
- In the project directory it writes video.json and video.json.bak (each through a temporary file renamed over it) and,
  only when you press Render, out.mp4 (through out.mp4.partial.mp4). The frame cache of video materials under
  `.cache/` is written by the build, and the waveforms of sounds under `.cache/peaks/` by `/api/peaks`, as in the
  read-only preview.

## How the Studio opens, and what a host can tell it

The shell decides the opening view itself (`shell/studio/compare.ts`), so a local preview and a page that embeds the
shell behave alike: a project whose state has a `reference` opens with the comparison on (reference left, video
right; stacked when that shows them larger), one without opens with it off. The user's own switch is kept in
`localStorage` under `popost-studio-compare`, a map from project to `on` / `off` (the 50 switched last), and wins the
next time. A project is known by `state.project.dir`. A host that serves a project from a different directory every
session names it instead: before the shell's script runs, it sets `sessionStorage['popost-studio-project']` to an id
of the project that does not change. Without that the default still applies on every open; only the user's switch is
not carried from one session to the next.
