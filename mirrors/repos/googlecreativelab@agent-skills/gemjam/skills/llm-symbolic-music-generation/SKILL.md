---
name: llm-symbolic-music-generation
description: >-
  Orchestrates LLM (Gemini) symbolic music generation, clip transformation, melody
  harmonization, and polymorphic music-agent routing (playable MIDI clips,
  multi-step lessons, practice drills, or prose). Use when building AI music
  composition agents, interactive music tutors, or structured MIDI generation APIs.
---

# LLM Symbolic Music Generation & Polymorphic Agent Routing

Use this skill when prompting an LLM (such as Gemini via `@google/genai`) to generate, transform, critique, harmonize, or teach music using symbolic MIDI representations.

## Core Design Principles

1. **Symbolic Notes in Prompts & Outputs (Never Raw Audio Bytes for Symbolic Tasks)**:
   - LLMs reason accurately over symbolic note lists (`pitch`, `startBeat`, `durationBeats`) and chord charts. Feed prior clips in compact notation (`C4@b0:d1`) or clean JSON, and enforce structured JSON outputs (`responseSchema` + `validateMusicalClip`).
2. **Phrase Completeness & Cadential Resolution**:
   - Explicitly instruct the model in `systemInstruction` to carry every generated or transformed clip through to the **logical conclusion of the musical phrase or section** with a proper cadence/resolution (e.g., 4, 8, 16, or 32 bars)—never cutting off mid-measure or leaving a leading tone unresolved.
3. **Complete Revised Clips Over Fragile Diffs**:
   - For single-clip generation and transformation, have the agent return a **complete `AgentRevision`** (`title`, `explanation`, `revisedClip`, `annotations`, `suggestedActions`) rather than a partial patch. Complete clips are trivial to validate, play immediately, attach as context for follow-up turns, and compare in chat history.
4. **Polymorphic Auto-Routing (`runMusicAutoAgent`)**:
   - In a conversational music workspace, the user's prompt might ask to *hear/create* music, *learn* a concept step-by-step, *practice* an exercise drill, or simply get a quick *prose* answer. Use a discriminated union (`clip` | `lesson` | `practice` | `text`) so one unified chat input handles all four seamlessly.
5. **Parallel Pre-Flight Intent & Stage Classification**:
   - Full symbolic music generation can take 5–12 seconds. Fire a fast parallel call to a lightweight model (such as `gemini-4-hydrogen`) to classify whether the turn is musical and generate 3–4 context-aware status stages (e.g., `["Thinking…", "Composing…", "Reharmonizing…", "Polishing…"]`) so the UI shows meaningful musical progress.

---

## Response Shapes & JSON Schemas

See [resources/agent-schemas.json](./resources/agent-schemas.json) for the complete JSON schemas for:
- `AgentRevision` (`title`, `explanation`, `revisedClip`, `annotations`, `suggestedActions`)
- `EduLessonData` (`topic`, `steps: [{ title, text, clip }]`)
- `PracticeData` (`topic`, `steps: [{ title, instructions, targetPitches, targetClip }]`)
- `LessonCritique` (`assessment`, `strengths`, `suggestions`, `readyToAdvance`)

For full system instructions, prompt templates, post-parse validation, automatic key backfilling (`detectKey`), and retry strategies, read [references/prompt-contracts-and-auto-routing.md](./references/prompt-contracts-and-auto-routing.md).

For choir or other sampled ensembles, read [references/sampled-ensemble-arranging.md](./references/sampled-ensemble-arranging.md) to ground the arrangement in the instrument's actual recordings and check the voicing at transitions.

---

## Verification Steps

1. Validate every LLM-generated `revisedClip` with `validateMusicalClip(revision.revisedClip)` (or run `validate-clip.mjs` from the `symbolic-midi-and-theory` skill) before returning it to the client.
2. If `revisedClip.key` is omitted by the model and `revisedClip.notes.length >= 3`, backfill `revisedClip.key = detectKey(revisedClip.notes)`.
3. Confirm that `runMusicAutoAgent` cleanly discriminates `{ revisedClip }`, `{ lesson }`, `{ practice }`, and plain Markdown prose.
