---
name: web-audio-synth-transport
description: >-
  Implements a browser audio synthesis and transport engine using Tone.js and Web
  Audio API for sampled instruments, gapless looping, live BPM changes, 60fps beat
  playhead tracking, metronome synthesis, and sample-accurate backing-track
  synchronization. Use when adding MIDI playback, synth voices, or audio transport
  controls.
---

# Web Audio Synth & Transport Engine

Use this skill when building browser-based MIDI playback, sampled instruments, transport controls (`play`, `pause`, `resume`, `stop`, `seek`, `loop`), or synchronized audio + MIDI playback.

## Core Architectural Rules

1. **Strict Engine Boundary**:
   - **Never import `tone` directly inside UI components or LLM agent modules.** Isolate all Tone.js / Web Audio state inside a single `musicEngine` module exposed via a React context/hook (`useMusicEngine`).
2. **Lazy AudioContext & Sample Allocation**:
   - Browser autoplay policies block `AudioContext` creation/resumption until a user gesture (`pointerdown`, `keydown`, `click`). Call `await Tone.start()` and lazily load instrument samples (`Tone.Sampler`) on the first playback or note attack.
3. **Single Active Transport / Mutual Interruption**:
   - Starting a new clip (`play(clip)`) must cleanly cancel and release any previously scheduled transport events (`Transport.cancel()`, `sampler.releaseAll()`) so overlapping clips never bleed together.
4. **Audio-Clock Playhead Tracking**:
   - Drive visual playheads (`currentBeat`) from `requestAnimationFrame` reading `Tone.getTransport().seconds` (or beat position), never from `setInterval` timers which drift against the Web Audio clock.

---

## Public Engine Contract

```ts
export type MusicEnginePlayOptions = {
  signal?: AbortSignal
  loop?: boolean
  onProgress?: (beat: number) => void
  onEnded?: () => void
  metronome?: boolean
}

export type MusicEngine = {
  load: () => Promise<void>
  play: (clip: MusicalClip, options?: MusicEnginePlayOptions & { startBeat?: number }) => Promise<void>
  pause: () => void
  resume: () => Promise<void>
  stop: () => void
  seek: (beat: number) => void
  toggleLoop: (clipId: string) => boolean
  isClipLooping: (clipId: string) => boolean
  attackNote: (pitch: number, velocity?: number) => void
  releaseNote: (pitch: number) => void
  playNote: (pitch: number, durationSeconds?: number) => void
  playClipWithBacking: (
    clip: MusicalClip,
    backingUrl: string,
    options?: MusicEnginePlayOptions & {
      backingOffsetSec?: number
      backingVolume?: number
    },
  ) => Promise<void>
  setBackingVolume: (volume: number) => void
  dispose: () => void
}
```

For full implementation details including gapless looping, live BPM updates without playhead jumps, oscillator metronome clicks, and synced backing tracks, read [references/tone-engine-and-transport-sync.md](./references/tone-engine-and-transport-sync.md).

---

## Verification Steps

1. Verify that calling `play(clipB)` while `clipA` is playing immediately stops `clipA`, releases held notes, and transitions `activeClipId` to `clipB.id`.
2. Verify that toggling `loop` mid-playback wraps `currentBeat` seamlessly at the clip's bar-aligned end boundary without stopping the transport.
3. Verify that unmounting the host provider calls `dispose()` / `stop()` so no orphaned audio loops continue playing in the background.
