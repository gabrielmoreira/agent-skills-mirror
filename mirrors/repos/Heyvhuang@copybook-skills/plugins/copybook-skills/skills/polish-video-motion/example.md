# Example: three rounds on a 21.6-second launch film

A real run, 30 Nov 2026: the launch film for `cutnote`, a made-up CLI (1440 × 960, 30 fps), built with build-hyperframes-video. Each round is a switch in the composition (`data-round`), rendered to its own file, so every before and after below is a measured pair. The film on this skill's page sets one moment of the first build beside the polished one, with the cursor's measured path drawn a dot a frame.

## The ask

```text
The cutnote launch film works but feels flat. Polish the motion.
```

The first build moved everything on power2.out over 0.5 s, nothing staggered, the cursor in a straight line, clicks on arrival, no holds added (16.7 s).

## Round 1: weight and easing

```text
t=1.6s  · camera pull back · power2.out 0.5 s, there in 3 frames then creeping → cubic-bezier(0.7,0,0.2,1) over 0.65 s
t=1.85s · 14 PR rows       · one clock, all 14 fade in together → 40 ms apart, position on a spring ζ 0.85 ω 12
t=4.0s  · rows into a bar  · rows fade while the panel slides on another clock → the whole panel collapses in one move
t=4.35s · title            · fades up 20 px → lands from 0.92 on a spring ζ 1 ω 7, no overshoot
t=10.3s · the note         · power2.out slide → spring ζ 0.85 ω 12; its three groups 80 ms apart
t=15.6s · end card         · name and install line fade in together → wipes, the line 0.12 s after the name
```

## Round 2: cursor and clicks

Measured on renders with the cursor filled `#00ff00`, the tip found in every frame.

```text
t=11.3s · cursor to Publish · straight line at one speed: bow 0.2%, 37 to 38 px every frame → arc, bow 11.6%, 105 px a frame on entry slowing to 9
t=12.1s · press Publish     · turned on the frame the cursor arrived → 0.10 s after it settles; 70 ms press to 0.86, spring back ζ 0.5 ω 22
t=12.5s · after the press   · parked on Publish for 1.2 s, over the word it had just changed → moves 164 px beside it and rests
```

## Round 3: holds and hand-offs

Measured with ffmpeg freezedetect; the time went in through `warp(t)` at moments where the cursor is still, so no constant was edited.

```text
t=3.3s  · "14 merged since v2.3" · still 1.13 s → 1.67 s
t=7.6s  · the typed command      · Enter 0.27 s after the last character → 0.6 s, the camera pushed in
t=14.3s · Published              · still 1.37 s → 1.97 s
t=16.9s · the claim              · 1.33 s, where 5 words want 2.0 s → 2.13 s
t=19.6s · end card               · 0.57 s → 1.9 s, proved with hold.sh; the film 16.7 s → 21.6 s
```

## Checks

`hyperframes check` ended with 0 errors. `bash scripts/hold.sh film.mp4 1.9` printed `OK    hold 1.9s: 57 frames from 19.700s, lowest 62.12 dB from the last frame (min 45)`; with 2.0 it failed on its first frame at 41.78 dB, since the end card's wipe is still settling by a few pixels at 19.6 s. The end holds 1.9 s. The contact sheets and strips were read at 3:2; `sheet.sh` and `strip.sh` first padded to 16:9 and failed on this film until they read the ratio from the file.

## What the before and after shows

Side by side, the first build's cursor runs a straight dotted line of even steps into Publish and sits on it; the polished one arcs in, its dots bunch as it slows, it presses after it stops and moves aside. Under them: groups land at once → 80 ms apart; straight, even steps → an arc that slows into the click; clicks on arrival → 0.1 s after it stops; Published held 1.4 s → 2.0 s.
