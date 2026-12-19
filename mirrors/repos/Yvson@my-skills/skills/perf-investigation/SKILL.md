---
name: perf-investigation
description: Structure a performance investigation (symptom, baseline, hypotheses, measurements, findings, fixes) from profiling data or session work. Use when the user asks for a "perf investigation", "why is X slow", "performance analysis notes", or needs measured evidence before optimizing.
metadata:
  namespace: performance
  topic: perf-investigation
---

# Perf Investigation

Structure the hunt so optimizations are driven by measurements, not guesses. Output **only** the Markdown notes.

## Format

```markdown
# Perf investigation: <symptom> — <YYYY-MM-DD>

## Symptom
<Observable slowness: what, where, since when, who is affected.>

## Baseline
- Metric: <p50/p95 latency, throughput, memory…>
- Before: <value + conditions: load, data size, environment>
- Target: <value that counts as fixed>

## Hypotheses & measurements
| # | Hypothesis | Measurement | Result |
|---|---|---|---|
| 1 | <cause guess> | <profile/query/log used> | <confirmed/ruled out + numbers> |

## Findings
- <confirmed cause with evidence: flame graph, EXPLAIN, trace>

## Fixes applied
| Fix | Before | After | Verified by |
|---|---|---|---|
| <change> | <value> | <value> | <benchmark/profile rerun> |

## Follow-ups
- <remaining risk or next optimization>
```

## Rules

- **Baseline before hypotheses.** No numbers, no investigation — state the metric, conditions, and target first. Missing baseline → `<TODO: measure>` instead of guessing causes.
- **Every hypothesis gets a measurement** (profile, trace, query plan, log timing) and a numeric result. "Probably the database" is not a finding.
- **Before/after pairs are mandatory** for claimed fixes, measured under comparable conditions. Unmeasured fixes are labeled unverified.
- **Conditions travel with numbers:** load, data volume, environment, warm/cold cache. A latency without conditions is meaningless.
- **Ruled-out hypotheses stay recorded** with their evidence — they prevent the next person re-testing dead ends.
- No invented profiles, timings, or query plans. Keep it to ~1–2 pages; link raw profiles/traces instead of pasting them.
