---
name: sheet-music-engraving
description: >-
  Converts beat-based symbolic MIDI clips into engraved Western sheet music notation
  using VexFlow. Use when rendering scores, grand staves, treble/bass clefs,
  rhythmic decomposition, ties across barlines or half-bars, automatic beaming, or
  synchronized score playheads.
---

# Sheet Music Engraving & VexFlow Rendering

Use this skill when converting beat-indexed symbolic MIDI data (`MusicalClip`) into readable standard Western notation on an HTML/SVG staff.

## Core Engraving Pipeline

Raw MIDI clips contain arbitrary `startBeat` and `durationBeats` floats, overlapping polyphonic notes, and raw MIDI pitch numbers (`0..127`). Standard notation requires transforming those events through a 5-stage deterministic pipeline before handing them to VexFlow:

1. **Grid Quantization & Bar Slicing**:
   - Snap `startBeat` and `durationBeats` to the smallest engraving grid (typically `0.25` beats = 16th note, or `0.125` = 32nd note).
   - Slice notes that cross measure boundaries (`beatsPerBar`) into bar-local segments connected by **ties**.
2. **Staff & Hand Assignment (Single vs. Grand Staff)**:
   - Decide whether the clip belongs on a single staff (`treble` if average pitch >= `57` / A3, else `bass`) or a Piano **Grand Staff** (`treble` + `bass` joined by brace and barlines).
   - For Grand Staff, use adaptive bimodal pitch gap detection + sustain coherence to split notes cleanly into Right Hand (`treble`) and Left Hand (`bass`).
3. **Metric Rhythmic Decomposition (Elaine Gould's *Behind Bars* Rules)**:
   - Decompose each note or rest span within a bar into valid VexFlow duration tokens (`w`, `h`, `q`, `8`, `16`, `32`, plus dots) while respecting the **half-bar rule in 4/4** (never obscure beat 3 with an untied note/rest crossing beat `2.0`, except whole notes or beat-1 dotted halves).
4. **Enharmonic Pitch Spelling & Accidental State**:
   - Spell MIDI pitches in the clip's key signature (`spellPitch(pitch, key)` -> VexFlow key format `"c/4"`, `"eb/4"`), emitting explicit accidentals only when a pitch alters the key signature or a prior accidental in the same measure and octave.
5. **Beaming & SVG Playhead Highlighting**:
   - Group 8th/16th notes within beat units into beams (`Vex.Flow.Beam`), format and draw staves, and tag SVG notehead elements with `data-note-id` or beat ranges so active playback highlights notes without re-engraving the SVG on every frame.

For detailed algorithms on rhythmic decomposition, voice splitting, and VexFlow rendering, read [references/rhythmic-decomposition-and-voice-splitting.md](./references/rhythmic-decomposition-and-voice-splitting.md).

---

## Decision Tree

- **Should a clip render on a Grand Staff or Single Staff?**
  - Explicit `options.staffType === 'grand' | 'single'` wins.
  - Otherwise, use Grand Staff if the instrument is `piano`/`keys`, or if `lowestPitch < 55` and `highestPitch >= 60` with a total span `>= 14` semitones.
- **How to avoid full VexFlow re-renders on every `currentBeat` tick?**
  - **Memoize the SVG engraving** on `(clip, width, keySignature, staffType)`.
  - Attach `data-start-beat` and `data-end-beat` (or `data-note-id`) attributes to each rendered `.vf-stavenote` SVG group during initial draw.
  - In a lightweight `useEffect([currentBeat])`, toggle an active highlight class/fill color (`#f76724`) on matching SVG elements in place.
- **How to support click-to-audition on engraved notes?**
  - Attach a click listener to each `.vf-stavenote` group that calls `onPlayPitch(note.pitch)` for immediate auditory feedback.

---

## Verification Steps

1. Test a 4/4 measure with a quarter note on beat 1 (`0..1`) and a half note spanning beats 2–3 (`1..3`): verify the half note splits at beat `2.0` into two tied quarter notes (`1..2` tied to `2..3`).
2. Test an empty measure in `3/4` or `4/4`: verify it renders a single centered whole-measure rest (`w`).
3. Verify that updating `currentBeat` during playback highlights active noteheads without recreating the VexFlow SVG DOM tree.
