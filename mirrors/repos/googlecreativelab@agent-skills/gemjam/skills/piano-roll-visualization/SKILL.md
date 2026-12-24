---
name: piano-roll-visualization
description: >-
  Renders interactive 2D time-pitch piano roll grids for symbolic MIDI clips with
  auto-ranged pitch bounds, bar/beat gridlines, click-to-audition notes, playhead
  scrubbing, and live-recording note growth. Use when building piano rolls, MIDI
  clip previews, or DAW note editors.
---

# Piano Roll Visualization & Scrubbing UI

Use this skill when displaying or editing symbolic MIDI notes (`MusicalClip`) on a 2D pitch-by-beat timeline.

## Core Design Principles

1. **Auto-Ranged Pitch Viewport with Padding**:
   - Do not render all 128 MIDI rows at once (notes become microscopic 1px lines).
   - Compute `minPitch` and `maxPitch` from the clip's notes with `±1` or `±2` semitones of vertical padding, clamped to a minimum span (e.g., at least 12 semitones / 1 octave, defaulting to `60..72` when empty).
   - During live recording from an on-screen keyboard, allow the parent to pass explicit `minPitch`/`maxPitch` matching the visible keyboard range so newly played notes never cause vertical layout jumps.
2. **Zero-Based Document Beats vs. One-Based Display Labels**:
   - Internal math and seeking always use **0-based beats** (`0` = start of bar 1, beat 1).
   - Human-facing ruler labels display **1-based bar numbers** (`Bar 1`, `Bar 2`, or `1.1`, `1.2`).
3. **Decoupled Playhead Layer**:
   - Render the note blocks and bar/beat grid in a memoized static layer; animate the vertical playhead line (`left: ${(currentBeat / totalBeats) * 100}%`) and active-note CSS class so 60fps playback never re-layouts the grid.

---

## Pure View Adapter (`selectPianoRoll`)

Keep the coordinate projection pure so it can drive Canvas, SVG, or HTML/CSS flexbox/grid views identically:

```ts
import type { MusicalClip } from './types'

export type PianoRollNoteBox = {
  id: string
  pitch: number
  velocity: number
  startBeat: number
  durationBeats: number
  leftPercent: number
  widthPercent: number
  topPercent: number
  heightPercent: number
  isActive: boolean
}

export function computePianoRollLayout(
  clip: MusicalClip,
  options?: {
    currentBeat?: number
    minPitchOverride?: number
    maxPitchOverride?: number
    minOctaveSpanSemitones?: number
  },
) {
  const { notes, timeSignature } = clip
  const [numerator = 4, denominator = 4] = timeSignature
  const beatsPerBar = (numerator * 4) / denominator
  const rawEndBeat = notes.reduce((max, n) => Math.max(max, n.startBeat + n.durationBeats), 0)
  // Round timeline duration up to a whole bar boundary (minimum 1 bar)
  const totalBars = Math.max(1, Math.ceil((rawEndBeat - 1e-4) / beatsPerBar))
  const totalBeats = totalBars * beatsPerBar

  let minPitch = options?.minPitchOverride ?? (notes.length ? Math.min(...notes.map((n) => n.pitch)) - 1 : 60)
  let maxPitch = options?.maxPitchOverride ?? (notes.length ? Math.max(...notes.map((n) => n.pitch)) + 1 : 72)

  const minSpan = options?.minOctaveSpanSemitones ?? 12
  if (maxPitch - minPitch < minSpan) {
    const mid = Math.round((minPitch + maxPitch) / 2)
    minPitch = Math.max(0, mid - Math.floor(minSpan / 2))
    maxPitch = Math.min(127, minPitch + minSpan)
  }

  const rows = Math.max(1, maxPitch - minPitch + 1)
  const beat = options?.currentBeat

  const boxes: PianoRollNoteBox[] = notes.map((note) => {
    const isActive =
      beat !== undefined && beat >= note.startBeat && beat < note.startBeat + note.durationBeats
    return {
      id: note.id,
      pitch: note.pitch,
      velocity: note.velocity,
      startBeat: note.startBeat,
      durationBeats: note.durationBeats,
      leftPercent: (note.startBeat / totalBeats) * 100,
      widthPercent: Math.max(0.5, (note.durationBeats / totalBeats) * 100),
      topPercent: ((maxPitch - note.pitch) / rows) * 100,
      heightPercent: 100 / rows,
      isActive,
    }
  })

  return {
    minPitch,
    maxPitch,
    rows,
    beatsPerBar,
    totalBars,
    totalBeats,
    playheadPercent: beat !== undefined ? Math.min(100, Math.max(0, (beat / totalBeats) * 100)) : null,
    boxes,
  }
}
```

For pointer scrubbing, drag-seeking, and live-recording auto-scroll patterns, see [references/piano-roll-geometry-and-scrubbing.md](./references/piano-roll-geometry-and-scrubbing.md).

---

## Verification Steps

1. Verify that an empty clip (`notes: []`) renders a clean 1-bar grid spanning `C4..C5` (`60..72`) without `NaN` or division-by-zero coordinates.
2. Verify that clicking a note calls `onPlayPitch(note.pitch)` without unintentionally triggering timeline scrubbing (`e.stopPropagation()`).
3. Verify that clicking or dragging on the background timeline converts client X coordinates into `[0, totalBeats]` and invokes `onScrub(targetBeat)`.
