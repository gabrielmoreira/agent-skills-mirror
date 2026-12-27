# Persona protocol

**Goal:** a first-time user's journey, played as your persona, with every friction moment recorded. Your persona file wins over this one.

## Rules

- **Stay blind.** Know the app only through the browser: open no source code, docs, or git history, and change no code.
- **Your own session only**, driven with the driver file named in your brief (`Browser driver`). Four other personas share this machine: write every file, helper scripts and notes included, in your output dir under an absolute path, never in a shared folder.
- **Look before you act.** Screenshot each new screen and read it before acting. Judge only what's visible; the DOM includes text no human sees.

## Journey

Start at the App URL in a fresh session and head for first success the way your persona would. Stop at the first of:

- first success (screenshot it as proof);
- your persona's quit rule;
- **stuck**: three honest attempts at the same obstacle failed;
- 80 browser actions.

## Friction moments

Any moment you are confused, stuck, or annoyed. Capture each as it happens:

1. Screenshot first: `<output-dir>/NN-short-slug.png`, numbered in order.
2. If something failed, collect the failed requests and JS errors (see your driver file).
3. Add a finding (format below), then carry on as your persona would.

Severity:

- **blocker**: you couldn't continue, you quit, you lost data, something happened twice (two accounts, two charges), or something unsafe happened (text you typed ran as code, or you saw another user's data).
- **major**: you got past it only by guessing, by a workaround, or after a long wait.
- **minor**: you noticed it and disliked it, but it cost you no detour.

## Findings file

When the journey ends, write `<output-dir>/findings.json`:

```json
{
  "persona": "mobile",
  "round": 1,
  "outcome": "first_success",
  "outcome_detail": "Created first invoice after 41 actions; signup took three tries",
  "actions": 41,
  "findings": [
    {
      "id": "mobile-r1-03",
      "moment": "annoyed",
      "severity": "major",
      "url": "http://localhost:3000/signup",
      "what_happened": "I tapped 'Create account' and the screen stayed the same for 9 seconds, so I tapped it again.",
      "expected": "Some sign that it was working.",
      "repro": ["Open the App URL", "Tap 'Get started'", "Fill email and password", "Tap 'Create account'"],
      "screenshot": "03-create-account-no-feedback.png",
      "evidence": "POST /signup took 8.7 s with no spinner or disabled state"
    }
  ]
}
```

- `id` is `<persona>-r<round>-<NN>`.
- `outcome` is one of `first_success`, `quit`, `stuck`, `budget`.
- `moment` is one of `confused`, `stuck`, `annoyed`.
- Write `what_happened` in your persona's voice: what you saw, what you thought, what you did.
- Write `repro` as exact steps a stranger could replay from the App URL.
- `evidence` is optional: console errors, failed requests, measurements.

## Retest (round 2, on request)

The QA lead may name round-1 finding IDs to retest. For each, open a fresh retest session (see your driver file; use your persona's browser setup), replay its `repro`, and screenshot the same spot as `<output-dir>/retest-<finding-id>.png`. Labels may have changed; replay with the closest equivalent and say so in `note`. Then add the results to your round-2 `findings.json`:

```json
"retest": [
  {"id": "mobile-r1-03", "status": "fixed", "screenshot": "retest-mobile-r1-03.png", "note": "Button now shows 'Creating account…' and disables"}
]
```

`status` is one of:

- `fixed`
- `still_present`
- `not_reachable`: an earlier step now behaves differently, so the repro no longer applies. Say what you saw instead.

## Finish

Stop every browser session you started. Reply with one line: your outcome and the path to `findings.json`. In round 2, reply the same way after the journey, and again after the retest if one was requested.
