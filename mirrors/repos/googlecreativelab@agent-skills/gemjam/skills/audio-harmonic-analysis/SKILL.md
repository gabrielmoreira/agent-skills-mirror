---
name: audio-harmonic-analysis
description: >-
  Extracts symbolic musical structure (key, scale, BPM, downbeat offset, and per-bar
  chord progressions) from audio files using DSP chroma/HPCP analysis and grounds
  LLM music generation or synced MIDI chord playback over the original recording.
  Use when analyzing audio tracks, matching chroma vectors to chords, or syncing
  generated MIDI with an uploaded song.
---

# Audio Harmonic Analysis & Song Context Grounding

Use this skill when an application accepts an audio file (MP3/WAV) and needs to extract its key, tempo, beat grid, and chord progression so a musician or LLM agent can analyze, play along with, or compose over the recording.

## Core Design Principles

1. **DSP Is the Ears, LLM Is the Brain**:
   - Do not ask a general text/multimodal LLM to guess exact bar-by-bar chord timestamps or BPM from raw audio alone.
   - Use deterministic DSP/ML tools (e.g., Essentia.js WASM in a Web Worker or server-side Demucs + Essentia) to extract:
     - **License Warning:** Essentia and Essentia.js are licensed under **AGPL-3.0**. Verify AGPL-3.0 compatibility for your project before bundling them, or use a permissively licensed DSP alternative (e.g., custom Web Audio FFT / chroma extraction).
     - `key` (`"C"`, `"F#"`) + `scale` (`"major"` | `"minor"`) + `keyStrength` (`0..1`)
     - `bpm` and `firstBeatSec` (the exact timestamp in seconds of the first detected beat)
     - 12-dimensional per-beat **chroma / HPCP vectors**
   - Match those chroma vectors to chord spans (`Progression`), and pass the resulting **symbolic chord chart** (`SongAnalysis`) to the LLM for harmonic explanation (`SongBreakdown`), reharmonization, or grounded MIDI generation.
2. **Diatonic Prior Bonus in Chroma Template Matching**:
   - Raw chroma frames from full mixes contain overtones and percussion noise. When computing cosine similarity against the 24 major/minor triad masks, add a small prior bonus (`+0.08`) to chords that are diatonic to the detected key so ambiguous frames resolve musically.
3. **Sample-Accurate Downbeat Alignment (`firstBeatSec`)**:
   - Real recordings rarely have their first downbeat at `t = 0.000s`. Always record `firstBeatSec` from the beat tracker and pass `backingOffsetSec: analysis.firstBeatSec` to `playClipWithBacking` so generated MIDI chords or riffs lock onto the recording's groove.

---

## Core Contracts (`SongAnalysis` & `SongBreakdown`)

```ts
export type ChordQuality = 'maj' | 'min'
export type Chord = { root: number; quality: ChordQuality } // root 0..11 (0 = C)
export type ChordSpan = { chord: Chord | null; startBeat: number; durBeat: number }

export type SongAnalysis = {
  key: string
  scale: 'major' | 'minor'
  keyStrength: number
  bpm: number
  beatCount: number
  firstBeatSec: number
  progression: ChordSpan[]
  barChords: string[]
  durationSec: number
  source: 'mix' | 'stem'
}

export type SongBreakdown = {
  overview: string
  keyInsight: string
  patternName: string
  romanNumerals: string[]
  scalesToSolo: string[]
  similarSongs: string[]
  tips: string[]
}
```

For the complete chroma-to-triad template matcher (`matchChord`), chord chart to playable `MusicalClip` converter (`chordChartToClip`), and LLM song-context grounding block (`buildSongContext`), read [references/chroma-chord-matching-and-stem-grounding.md](./references/chroma-chord-matching-and-stem-grounding.md).

---

## Verification Steps

1. Verify that low-energy/silent chroma frames (`sum < 0.08`) return `null` (`N.C.`) rather than matching random chords.
2. Verify `chordChartToClip(analysis)` produces a valid `MusicalClip` whose block chords align with `progression` beat spans and play in sync with the audio file when offset by `firstBeatSec`.
3. Verify that when a song is loaded into a conversational session, `buildSongContext(song)` is prepended to user turns and `projectContext` is updated to the song's `bpm` and `key`.
