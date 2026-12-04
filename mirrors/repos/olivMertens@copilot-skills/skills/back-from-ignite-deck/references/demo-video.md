# Recorded demo with stops

Why recorded: a real deployment and a real agent run, without live risk (an agent answer can take 60–150 s). The deck
plays it with auto-pause at each stop, so the presenter explains at their pace.

1. **App**: a small demo console on the real deployment (fictional data). Show the sources used, timings, trace,
   evaluation and governance tabs; use the right product icons in the app itself (they appear in the video).
2. **Record**: adapt `kit/demo/record.cjs` (URL, clicks, waits); log a mark for every moment you will fast-forward from/to
   or stop on (`ask`, `answer_done`, `trace`, `denied`, `end`…). Output: `demo/raw/<stamp>.webm` + `.marks.json`.
   Check one frame (`ffmpeg -ss <t> -i take.webm -frames:v 1 f.png`) before editing: right icons, all sources answered.
3. **Edit**: `kit/demo/edit.json` → stops (`at` mark + offset, region x/y/w in 1600×900, title, one-line explanation),
   acts captions, fast-forward window. `python demo/edit.py` writes the MP4 and `demo.chapters.json`.
4. **Deck**: `deck.json` → `files.DEMOVIDEO`, `demo.chapters`, `demo.ffWindow` (printed by edit.py). Chapter titles map to
   icons via `<template id="dvIcons">` (`data-k` = chapter title).
5. **Camera (optional)**: `deck.json demo.camera` = JS array of keyframes `[t,[x,y,w]]` (F = full frame; `S[i]`/`E[i]` =
   start/end of stop i) to zoom on points of interest between stops. Keep it neutral during stops (baked zoom).
6. **Notes**: what to say before play, one paragraph per stop, honesty points.
7. **Cost**: pause/stop paid resources (capacities, clusters) right after recording; say so to the user.

Behaviour to keep (tested by check.cjs): → plays, the video pauses at each stop, → continues, ← previous stop, click a
chapter to jump, Esc leaves theater, → after the last stop leaves the demo to the next slide.
