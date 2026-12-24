---
name: symbolic-midi-and-theory
description: >-
  Designs, validates, and manipulates symbolic MIDI data structures (MusicalClip,
  MusicalNote), beat/bar timing math, enharmonic pitch spelling, and
  Krumhansl-Schmuckler key detection. Use when building MIDI data models, music
  theory utilities, compact LLM note serializers, or validating musical clips.
---

# Symbolic MIDI & Music Theory Core

Use this skill whenever an application needs a canonical, serializable representation of music, deterministic music-theory transformations, or MIDI clip validation.

## Core Design Principles

1. **Symbolic Beats Over Raw Timestamps**:
   - Store note timing in quarter-note beats (`startBeat`, `durationBeats`), never raw milliseconds. Tempo (`bpm`) lives on the parent `MusicalClip`, allowing live tempo changes without mutating note events.
2. **Sounding MIDI Pitch as Ground Truth**:
   - `pitch` is always an integer MIDI note number (`0..127`, where `60` = Middle C / `C4`).
   - Enharmonic spelling (`F#4` vs. `Gb4`), staff coordinates, and fretboard string/fret positions are **view or realization projections**, never replacements for sounding MIDI pitch.
3. **Immutable Event Identity**:
   - Every `MusicalNote` has a stable string `id` (`"n-1"`, `"rec-n-..."`). Preserve note IDs across non-destructive edits so UI selections, annotations, and fretboard realizations stay anchored.

---

## Canonical Data Contracts

```ts
export type MusicalNote = {
  id: string
  pitch: number          // Integer 0..127 (60 = C4)
  velocity: number       // Integer 1..127
  startBeat: number      // Finite number >= 0 (0-based quarter-note beat offset)
  durationBeats: number  // Finite number > 0
  channel?: number       // Optional MIDI channel 0..15
}

export type MusicalClip = {
  id: string
  name: string
  bpm: number                      // Integer 20..300
  timeSignature: [number, number]  // e.g. [4, 4], [3, 4], [6, 8]
  key?: string                     // Optional key signature, e.g. "C major", "F# minor"
  notes: MusicalNote[]
}
```

For the full JSON Schema, see [resources/clip-schema.json](./resources/clip-schema.json).

---

## Decision Tree: Choosing the Right Representation or Utility

- **Need to validate a clip from user input or LLM output?**
  - Run the black-box CLI validator script first with `--help`, replacing
    `/path/to/symbolic-midi-and-theory` with this skill’s installed directory:
    `node /path/to/symbolic-midi-and-theory/scripts/validate-clip.mjs --help`
  - Or implement `validateMusicalClip(clip)` checking pitch bounds (`0..127`), velocity (`1..127`), `startBeat >= 0`, `durationBeats > 0`, `bpm` (`20..300`), and max clip bounds.
- **Need to highlight active notes on a 60fps animation frame (`currentBeat`)?**
  - Pre-sort notes once per clip with `sortNotesByStart(clip.notes)` (`a.startBeat - b.startBeat`).
  - In the frame loop, call `activePitchesAtBeat(sortedNotes, currentBeat)` with an **early exit** (`if (note.startBeat > beat) break`) so scanning remains fast even on long clips.
- **Need to display note names in a specific key signature (e.g., `Eb` instead of `D#` in C minor)?**
  - Use context-aware enharmonic spelling (`spellPitch(pitch, keySignature)`). See [references/pitch-spelling-and-key-detection.md](./references/pitch-spelling-and-key-detection.md).
- **Need to infer the musical key from an unlabelled MIDI recording or clip?**
  - Use duration-weighted Krumhansl-Schmuckler pitch-class profile correlation (`detectKey(notes)`). See [references/pitch-spelling-and-key-detection.md](./references/pitch-spelling-and-key-detection.md).
- **Need to pass a `MusicalClip` into an LLM prompt without wasting tokens?**
  - Serialize notes into a compact symbolic string (`formatClipCompact`):
    `C4@0:1 v90, E4@1:0.5 v85` (`<NoteName><Octave>@<startBeat>:<durationBeats>`) instead of verbose pretty-printed JSON when feeding context into a prompt.

---

## Enharmonic Equivalence Architecture

Enharmonic equivalents (`F#4` vs. `Gb4`, `B#3` vs. `C4`, `Cb4` vs. `B3`) are split cleanly between **storage/comparison** and **notation/display**:

1. **Automatic Equivalence in Data, Playback & Assessment**:
   - Because `MusicalNote.pitch` is an integer MIDI pitch (`0..127`), enharmonic equivalents are **identical** in storage, audio synthesis, and performance grading (`66 === 66` whether thought of as `F#4` or `Gb4`).
2. **Key-Aware Spelling at the Boundary (`spellPitch` & `pitchLabel`)**:
   - Never hardcode a naive sharp-only lookup (`['C', 'C#', ...][pitch % 12] + (Math.floor(pitch / 12) - 1)`) when a key signature is known.
   - **Diatonic 7-Letter Rule**: Every major/minor scale spells its 7 degrees with 7 distinct consecutive letters (`A–G`), preserving `E#`, `B#`, `Cb`, and `Fb` (e.g., `F#` major has `E#4`, `Cb` major has `Cb4` and `Fb4`).
   - **Tonal Chromatic Degrees**: Chromatic notes are spelled by harmonic function relative to the tonic (e.g., in `C` major, `b7` is `Bb4` and `#4` is `F#4`; in `G#m`, the raised 7th leading tone is `F##4`).
   - **Written Octave Belongs to the Letter**: `Math.floor(pitch / 12) - 1` is **wrong** for boundary enharmonics! MIDI `60` in `C#` major is `B#3` (octave `3`, not `4`), and MIDI `59` in `Cb` major is `Cb4` (octave `4`, not `3`). Always derive octave from `spellPitch(pitch, keySignature)`.
3. **Propagation Across All Views**:
   - Pass `clip.key` (with an optional `keySignature` view override) to `SheetMusic`, `PianoRoll`, and `Keyboard` so note labels match across the entire UI.

---

## Essential Timing & Pitch Utilities

```ts
import { spellPitch } from './pitchSpelling'

export const pitchClass = (pitch: number): number => ((pitch % 12) + 12) % 12

// Key-aware Scientific Pitch Notation label (falls back to sharps only when keySignature is omitted)
export const pitchLabel = (pitch: number, keySignature?: string): string => {
  const { name, octave } = spellPitch(pitch, keySignature)
  return `${name}${octave}`
}

// Parse any enharmonic note name (including B#3, Cb4, F##4, Ebb4) back to sounding MIDI pitch
const NATURAL_OFFSET: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
export const noteNameToMidi = (label: string): number | null => {
  const match = label.trim().match(/^([A-Ga-g])([#b♯♭]*)(-?\d+)$/)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const accidentals = match[2].replace(/♯/g, '#').replace(/♭/g, 'b')
  const octave = Number.parseInt(match[3], 10)
  const alteration = [...accidentals].reduce((s, c) => s + (c === '#' ? 1 : -1), 0)
  return (octave + 1) * 12 + NATURAL_OFFSET[letter] + alteration
}

export const getClipLengthBeats = (clip: MusicalClip): number =>
  clip.notes.reduce((max, n) => Math.max(max, n.startBeat + n.durationBeats), 0)

export const getClipLengthBars = (clip: MusicalClip): number => {
  const [numerator = 4, denominator = 4] = clip.timeSignature
  const beatsPerBar = (numerator * 4) / denominator
  const lengthBeats = getClipLengthBeats(clip)
  return lengthBeats <= 0 ? 1 : Math.max(1, Math.ceil((lengthBeats - 1e-4) / beatsPerBar))
}

export const sortNotesByStart = (notes: MusicalNote[]): MusicalNote[] =>
  [...notes].sort((a, b) => a.startBeat - b.startBeat)

export const activePitchesAtBeat = (sortedNotes: MusicalNote[], beat: number): Set<number> => {
  const active = new Set<number>()
  for (const note of sortedNotes) {
    if (note.startBeat > beat) break
    if (beat < note.startBeat + note.durationBeats) active.add(note.pitch)
  }
  return active
}

export const formatClipCompact = (clip: MusicalClip): string => {
  const header = `"${clip.name}" (${clip.bpm} BPM, ${clip.timeSignature.join('/')}${clip.key ? `, ${clip.key}` : ''})`
  const body = sortNotesByStart(clip.notes)
    .map((n) => `${pitchLabel(n.pitch, clip.key)}@${n.startBeat}:${n.durationBeats} v${n.velocity}`)
    .join(', ')
  return `${header}: ${body || '(empty)'}`
}
```

## Verification Steps

1. Run [scripts/validate-clip.mjs](./scripts/validate-clip.mjs) against sample clip JSON files to verify structural invariants.
2. Confirm boundary enharmonics: `pitchLabel(60, 'C#') === 'B#3'`, `pitchLabel(59, 'Cb') === 'Cb4'`, `pitchLabel(67, 'G#m') === 'F##4'`, and `pitchLabel(70, 'C') === 'Bb4'`.
3. Confirm round-trip equivalence: `noteNameToMidi('B#3') === 60`, `noteNameToMidi('C4') === 60`, and `noteNameToMidi('Cb4') === 59`.
4. Confirm `detectKey` returns expected major/minor keys on diatonic triads or melodies with >= 3 notes.
