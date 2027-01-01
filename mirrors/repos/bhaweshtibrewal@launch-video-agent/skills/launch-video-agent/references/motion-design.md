# Motion design

How UI, type and shapes move. All frame values assume **30 fps**. At 60 fps, double the frame counts.

## Timing defaults

| Thing | Frames at 30 fps | Time |
|---|---|---|
| A move (in, out, slide, scale) | 8 to 12 | 0.27 to 0.4 s |
| A hold (let it be read) | 20 to 30 | 0.67 to 1 s |
| A hold for a line of 5 to 7 words | 36 to 45 | 1.2 to 1.5 s |
| Stagger between items in a list | 2 to 4 | 0.07 to 0.13 s |
| Flash frame | 2 to 4 | 0.07 to 0.13 s |
| Morph | 12 to 20 | 0.4 to 0.67 s |
| Number counter | 20 to 40 | 0.67 to 1.33 s |
| Typing, per character | 1 to 2 | 0.03 to 0.07 s |

## Easing

- Default ease: `cubic-bezier(0.16, 1, 0.3, 1)`. Fast start, long soft landing. Use it for almost every entrance.
- Exits: `cubic-bezier(0.7, 0, 0.84, 0)`. Slow start, fast leave.
- Moves that stay on screen: `cubic-bezier(0.65, 0, 0.35, 1)`.
- Never use linear easing for UI moves. Linear is only for progress bars, counters and constant drifts.

## Overshoot

- Pop-ins scale 0 to **1.08** to 1.0. The 1.08 peak lands at about 60% of the move.
- Cards flying in: overshoot position by 2% to 4% of the distance, then settle.
- After Effects: use an elastic or overshoot expression, or keyframe 0, 108, 100.
- Code: use a spring with high stiffness and moderate damping, or keyframe [0, 1.08, 1] at [0, 0.6, 1].

## Common moves seen in the study

- **Kinetic type word by word.** Each word scales in from 90% with the default ease, 3 frames apart.
- **UI cards fly in with overshoot.** From 40 px below, opacity 0 to 1, scale to 1.08 then 1.
- **Cursor-driven reveal.** A cursor moves to an element, clicks (4-frame press to 95% scale), the element reacts.
- **Typing in a prompt box.** One character every 1 to 2 frames, a blinking caret, a soft key tick.
- **Button press then burst.** Press to 95%, release to 105%, burst into particles or a ripple.
- **Number counter.** Counts up with an ease-out so it slows near the end. A tick on each change.
- **Red to green state.** An error line glows red, the fix arrives, it turns green with a check.
- **Thin lines and particles in negative space.** A field of fine lines or dots drifts behind UI to add depth.
- **Glowing ring logo pulse.** A ring scales 100% to 104% with a soft glow on each beat.
- **Radial card explosion.** Many image cards burst out from the centre and settle into a grid.
- **Hand-drawn stroke reveal.** A path draws on over 15 to 20 frames.
- **3D phone mockup.** The phone turns from front to profile to show a new state.
- **Floating chips into a counter.** Small items fly along curves into a total that ticks up.
- **Pills that tick on.** Labels appear as rounded pills, each with a check and a pop.
- **Parallax layers.** Background moves at 30% of foreground speed.
- **Number in a pill.** Key numbers sit inside a rounded highlight pill in the accent colour.

## Holds

- Every beat needs a hold long enough to be read: count the words, allow about 0.2 s per word, minimum 0.67 s.
- During a hold, add a tiny drift (1% scale or 4 px move over the hold) so the frame does not feel frozen.
- The last frame (logo, URL) holds for at least 1.5 seconds.

## Rules

- One motion language per film. Pick the easing, the overshoot and the stagger once and reuse them.
- Motion should point the eye to the one thing that matters in each beat.
- If two things move at once, one is the hero and the other is quieter (smaller, slower, lower contrast).
- Respect the hold. Most amateur films move too much and hold too little.
