---
name: threat-model-notes
description: Produce lightweight threat-model notes (assets, trust boundaries, threats, mitigations) for a feature or system using STRIDE. Use when the user asks for a "threat model", "security review notes", "STRIDE analysis", or a feature needs security risks documented before implementation.
metadata:
  namespace: security
  topic: threat-model-notes
---

# Threat Model Notes

Lightweight STRIDE-based threat model for one feature/system. Output **only** the Markdown notes. This is a design aid, not a substitute for a security review of production systems.

## Format

```markdown
# Threat model: <feature/system> — <YYYY-MM-DD>

## Scope & assets
- <asset> — <why it matters: data, money, access>

## Trust boundaries
- <boundary: what crosses it, in which direction>

## Threats (STRIDE)
| # | Threat | STRIDE | Asset/boundary | Likelihood | Impact |
|---|---|---|---|---|---|
| 1 | <threat scenario> | <S/T/R/I/D/E> | <asset> | <H/M/L> | <H/M/L> |

## Mitigations
| Threat # | Mitigation | Status |
|---|---|---|
| 1 | <control: authZ check, rate limit, encryption…> | <planned/done/N-A + reason> |

## Residual risks & open questions
- <accepted risk or unknown needing security review>
```

## Rules

- **Assets and boundaries first.** Threats without assets/boundaries are generic lists. Name the data, the actors, and where trust changes.
- **Scenarios, not categories:** each threat is a concrete attack path ("attacker with stolen session token calls …"), tagged with its STRIDE letter.
- **Likelihood/impact are judgments — label them as such** and base them on exposure (public/authenticated/internal), not vibes. Mark unknowns `<TODO: confirm>`.
- **Every threat gets a mitigation or an explicit accepted-risk note.** "N/A" without a reason is incomplete.
- **No invented controls:** mitigations must exist in the design/code or be marked planned. Flag gaps as residual risks.
- Keep it to ~1–2 pages. Link the design doc/ADR; escalate high-impact findings to a security review instead of resolving them here.
