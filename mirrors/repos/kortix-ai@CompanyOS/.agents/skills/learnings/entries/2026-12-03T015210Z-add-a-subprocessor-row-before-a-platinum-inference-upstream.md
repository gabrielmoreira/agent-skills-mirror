---
recorded: 2026-12-03T01:52:10Z
incident_date: 2026-11-11
---
# Add a subprocessor row before a Platinum Inference upstream (chat, image or audio) sees customer data

**Rule:** Before Platinum Inference sends Kortix customer data to a new vendor (a chat, image, speech-to-text or text-to-speech upstream, a fallback included), add the vendor's row to `packages/shared/src/subprocessors.ts` and hold the route until the row's effective date (`addedOn` + 37 days). A fallback vendor is a subprocessor too: it receives the same data when the first vendor fails.

**Trigger surface:** Changing the upstream chain of a Kortix-managed model in Platinum Inference (`AUDIO_MODELS`, the chat `chain`, an image model), replacing a vendor that went down, or adding a fallback.

**Incident:** 2026-11-11. Groq's key answered 401, and Platinum moved both transcription ids to Inworld STT 1, with Google `gemini-3.5-flash-lite` as the fallback; text-to-speech moved to Inworld with a Google fallback. Google also serves `gemini-3.5-flash-lite` chat directly. Neither vendor had a subprocessor row, so no customer got the 30-day notice the DPA (section 7.3) promises. Every workspace's dictation audio went to Inworld (and to Google on a fallback) from 2026-11-11. Found on 2026-12-03 while building the EU data boundary's dictation refusal. The rows were added on 2026-12-03 (effective 2027-01-09).

**Enforcement:** none yet. The upstream table lives in the Platinum repository, and this repository has no copy of it to test against. The compliance skill ("Add a subprocessor") names audio and fallback upstreams. The enforcer to build: a Platinum test that fails when an upstream in its model tables has no vendor in an allowlist kept beside the Kortix subprocessor list.
