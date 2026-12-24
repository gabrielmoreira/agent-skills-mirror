---
name: midi-capture-and-assessment
description: >-
  Captures live MIDI note-on/note-off performances into beat-quantized MusicalClips
  with count-in and pause/resume transport, and evaluates student/player MIDI
  performances against target exercises for pitch and timing accuracy. Use when
  building DAW MIDI recorders, rhythm/pitch practice drills, or music assessment
  engines.
---

# Live MIDI Capture & Performance Assessment

Use this skill when recording real-time user MIDI input into a `MusicalClip`, or when grading a player's live performance against a target musical phrase or exercise goal.

## Part 1: Live MIDI Performance Recording State Machine

A responsive DAW-style MIDI recorder requires coordinating four states:
1. **Idle / Ready**: User configures `bpm`, `timeSignature`, `metronomeEnabled`, and `countInEnabled`.
2. **Count-In (`isCountIn`)**: Fires `beatsPerBar` metronome clicks at interval `(60 / bpm) * 1000` ms before opening note capture.
3. **Active Recording (`isRecording && !isPaused`)**:
   - Record `recordingStartMsRef.current = performance.now()`.
   - On `noteOn(pitch)`: compute `startBeat = Math.max(0, Math.round((performance.now() - recordingStartMsRef.current) * (bpm / 60000) * 100) / 100)` and store `{ id, pitch, startBeat }` in `activeNotesRef`.
   - On `noteOff(pitch)`: pop from `activeNotesRef`, compute `endBeat`, clamp `durationBeats = Math.max(0.25, Math.round((endBeat - startBeat) * 100) / 100)`, and append to `recordedNotes`.
   - On `stop()`: close any still-held notes in `activeNotesRef` at the current `recordingBeat` so sustained chords are never lost when stopping a take.
4. **Pause / Resume (`isPaused`)**:
   - On pause: record `pausedAtMsRef.current = performance.now()`.
   - On resume: shift `recordingStartMsRef.current += performance.now() - pausedAtMsRef.current` so the pause gap is subtracted from all subsequent beat calculations.

---

## Part 2: Deterministic Performance Grading & Practice Evaluation

When evaluating a player's input against a target exercise (`targetClip` or declarative `MusicAssessmentGoal`), support two complementary grading modes:

1. **Real-Time Interactive Practice Mode (Live Key-Press Matching)**:
   - Listen to `userActivePitches` as the player presses keys.
   - Match incoming pitches against the next unhit target note(s) in `targetClip.notes`.
   - If the reference transport is playing, compute `beatDiff = Math.abs(currentBeat - targetNote.startBeat)`:
     - `beatDiff <= 0.35` beats -> `'perfect'`
     - `beatDiff > 0.35` beats -> `'off'` (early/late)
   - If the user is practicing untimed (transport stopped), mark pitch matches as `'free'` so learners can master fingerings at their own pace before playing in time.
2. **Declarative Document Assessment (`evaluateMusicGoal`)**:
   - Deterministically score a completed `MusicalClip` / `MusicDocument` against declarative checks (`note-start`, `note-pitch`, `reference-document`) with configurable `timingToleranceBeats` (e.g., `0.25` beats).

For full code implementations of both the live recorder hook and the assessment evaluator, read [references/live-recording-and-grading.md](./references/live-recording-and-grading.md).

---

## Verification Steps

1. Start recording with a key already held down or still held when pressing Stop: verify that `handleStop` flushes `activeNotesRef` into the final `MusicalClip.notes` array.
2. Pause a recording for 5 seconds and resume: verify the next played note starts immediately after the pre-pause beat rather than jumping 5 seconds ahead.
3. Test `evaluateMusicGoal` with `timingToleranceBeats: 0.25`: verify notes within `±0.25` beats of the target pass with `score: 1`.
