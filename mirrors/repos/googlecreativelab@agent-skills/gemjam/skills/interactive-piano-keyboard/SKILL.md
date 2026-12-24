---
name: interactive-piano-keyboard
description: >-
  Builds a responsive, multi-actor piano keyboard UI supporting pointer/touch
  glissando, computer QWERTY tracker keybindings, Web MIDI hardware input, octave
  shifting, and distinct visual states for user notes, AI/playback notes, and scale
  hints. Use when adding an interactive keyboard or MIDI input controller.
---

# Interactive Piano Keyboard & Web MIDI Surface

Use this skill when building an on-screen playable piano keyboard, wiring up computer keyboard shortcuts to MIDI pitches, or connecting external USB/Bluetooth Web MIDI hardware controllers.

## Core Design Principles

1. **Pure Keyboard Geometry (`computeKeyboardGeometry`)**:
   - Separate pitch-range math from DOM/CSS rendering.
   - Partition visible MIDI pitches (`minPitch..maxPitch`) into `whiteKeys` (each carrying its sequential `whiteIndex`) and `blackKeys` (each carrying `leftWhiteIndex`, the index of the white key immediately to its left).
   - Position white keys as equal-width flex items (`width: ${100 / numWhiteKeys}%`) and overlay black keys using percentage left offsets (`left: ${((leftWhiteIndex + 1) / numWhiteKeys) * 100}%`, `transform: translateX(-50%)`).
2. **Multi-Actor Visual Highlighting**:
   - A shared keyboard in an interactive or AI music app must distinguish *who* is pressing a key:
     - `userActivePitches: Set<number>` (e.g., blue/cyan highlight when the human plays via mouse, QWERTY, or Web MIDI)
     - `geminiActivePitches: Set<number>` / `playbackActivePitches: Set<number>` (e.g., warm orange/gold highlight driven by `activePitchesAtBeat(sortedNotes, currentBeat)`)
     - `scalePitchClasses?: Set<number>` & `highlightedPitches?: Set<number>` (subtle dots/badges for scale degrees or target lesson notes)
3. **Unified Note-On / Note-Off Path**:
   - Mouse/pointer events, QWERTY keydown/keyup events, and hardware Web MIDI messages must all funnel into the same `onNoteOn(pitch)` and `onNoteOff(pitch)` callbacks so audio synthesis, active-key UI state, and MIDI recording work identically regardless of input source.

---

## Pure Geometry & QWERTY Mapping

For the complete `computeKeyRange`, `computeKeyboardGeometry`, two-octave QWERTY tracker keymap (`buildKeyboardShortcuts`), and Web MIDI byte parser (`parseMidiMessage`), see [references/keyboard-geometry-and-webmidi.md](./references/keyboard-geometry-and-webmidi.md).

---

## Pointer Glissando & Input Guards

- **Pointer Glissando**:
  - Track `isPointerDownRef` on the keyboard container. When dragging across keys (`onPointerEnter` while pointer is down), trigger `onNoteOn(newPitch)` and `onNoteOff(previousPitch)` on `onPointerLeave`.
- **QWERTY Text-Input Guard**:
  - Ignore `keydown` events when `e.repeat` is true, when modifier keys (`metaKey`, `ctrlKey`, `altKey`) are pressed, or when focus is inside an `<input>`, `<textarea>`, or `[contenteditable]` element so typing a chat prompt never triggers piano notes!

```ts
const isTypingInInput = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable
}
```

## Verification Steps

1. Verify that typing in a chat `<textarea>` or `<input>` does not trigger QWERTY piano notes.
2. Verify that holding a QWERTY key does not re-trigger `onNoteOn` on OS key-repeat (`if (e.repeat) return`).
3. Verify that Web MIDI status byte `0x90` with `velocity === 0` is decoded as `noteoff`, not `noteon`.
