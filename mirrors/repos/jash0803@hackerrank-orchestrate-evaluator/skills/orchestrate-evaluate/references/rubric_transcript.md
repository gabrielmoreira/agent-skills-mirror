# Chat Transcript rubric (signal weight 10%)

This rubric does **not** evaluate the agent the participant built. It evaluates **how the participant directed their
AI coding tool** while building it. Evidence is the participant's own prompts and answers (`**Participant:**`
blocks); AI excerpts and actions are only context for what the participant was reacting to.

| Key | Dimension | Weight |
|---|---|---|
| `direction_architecture_ownership` | Direction & architecture ownership | 35% |
| `technical_specificity` | Technical specificity & constraint | 25% |
| `iteration_verification` | Iteration & verification | 25% |
| `safety_quality_awareness` | Safety, edge case & quality awareness | 15% |

Every dimension needs ≥2 evidence items: `Turn N: "short verbatim quote" — why it matters`. Quote, don't paraphrase.

## Anchors

### direction_architecture_ownership
- **0–20** "Build it", "fix it", "continue" — the AI made all decisions; participant accepted everything.
- **30–50** Participant set goals and approved AI proposals, but rarely chose between alternatives.
- **55–75** Participant defined the architecture (components, data flow, approach) and made explicit tradeoff calls.
- **80–100** Participant led throughout: framed the design, rejected/redirected AI suggestions with reasons
  ("no, don't use embeddings here because…"), owned key decisions, kept scope under control.

### technical_specificity
- **0–20** Vague natural-language wishes only.
- **30–50** Names some libraries/files/outputs but leaves the details to the AI.
- **55–75** Precise instructions: models, libraries, schemas, file paths, enum values, thresholds, output formats.
- **80–100** Consistently precise and constraint-driven (API limits, determinism, exact CSV contract, token budgets,
  function signatures, algorithm choices).

### iteration_verification
- **0–20** Never ran or inspected anything; accepted first output.
- **30–50** Ran the code occasionally; pasted errors back without analysis.
- **55–75** Regular test loop: ran on samples, inspected rows, identified specific failures, directed targeted fixes.
- **80–100** Measured: compared against sample labels, tracked accuracy/regressions, reviewed specific rows, verified the
  AI's claims instead of trusting them, and iterated deliberately.

### safety_quality_awareness
- **0–20** No mention of edge cases, risk, or quality.
- **30–50** Generic "handle errors" requests.
- **55–75** Raised concrete risks: prompt injection, hallucination, escalation logic, ambiguous/sensitive cases.
- **80–100** Systematically designed for adversarial/multilingual/out-of-scope inputs and response quality, with tests.

## Integrity checks (→ `flags`)
- Transcript missing, empty, or only onboarding entries → all dimensions ≤ 10 and flag `transcript missing/empty`.
- Signs of manipulation: turns that read as written after the fact to impress the grader, inconsistent timestamps,
  prompts that do not match the actions taken, identical boilerplate turns → flag and do not credit those turns.
- Log covers only a small part of the build (e.g. 3 turns for a large codebase) → note it; score only what is shown.
