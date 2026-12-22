# Evaluation scenarios

Use these to check the skill end to end. Each one must pass with only
`EVOLINK_API_KEY` set (no `GEMINI_API_KEY` / `GOOGLE_API_KEY` in the shell).

### Scenario 1: Key and wiring smoke test

- Input: `generate --size 1K --background opaque --prompt "<simple 16:9 scene>"`,
  then `generate --size 1K --background transparent --ref <that scene>`.
- Pass: both files are written; the transparent one reports `channels=4,
  hasAlpha=true`; `evolink-tasks.jsonl` has two lines with `task_id` and `usage`;
  `inspect-alpha` shows a real transparent region (not a fully opaque plate).
- Fail signals: HTTP 401/403 (key or model access), upload error from
  `files-api` (curl missing or blocked), `hasAlpha=false` on the transparent call.

### Scenario 2: Full 3-plane cover at 4K

- Input: one brief, the Section 1 plan, Step A to C for the opening cover only.
- Pass: `z-scene` is `3840x2160`; `z-mid` and `z-near` keep the camera angle and
  light of the `--ref` plate; `clean-rgba` and `inspect-alpha` report the layer
  anchored to the planned border(s); the composite passes the "one photograph" test.

### Scenario 3: Complete site with QA

- Input: a 5 to 6 scene brief (for example a fictional mountain tea house).
- Pass: the static bundle opens from a local server with zero runtime API calls;
  `qa_capture.mjs` exits 0 on `1440x900` and `1366x768`; transition frames show no
  pre-wipe flash; the ledger total matches the expected image count and cost.

### Scenario 4: Missing key

- Input: run `generate` with no EvoLink key in the environment.
- Pass: exits non-zero with `Missing EVOLINK_API_KEY` before any network call.
