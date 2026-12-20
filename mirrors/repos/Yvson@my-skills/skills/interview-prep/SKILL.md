---
name: interview-prep
description: Prepare for a technical interview (likely questions by area, STAR stories from real work, questions to ask, study plan). Use when the user asks for "interview prep", "prepare for my interview", "likely questions", or needs practice material for a role.
metadata:
  namespace: career
  topic: interview-prep
---

# Interview Prep

Prepare from the user's real experience and the target role — never generic filler. Output **only** the Markdown prep notes.

## Format

```markdown
## Interview prep: <role/company> — <date>

### Likely questions by area
| Area | Question | My angle (evidence) |
|---|---|---|
| <system design / coding / behavioral> | <question> | <my real example or `<TODO: prepare story>`> |

### STAR stories (from my work)
- **<story title>** — Situation: <…> Task: <…> Action: <…> Result: <…> (metric/link)

### Questions to ask them
- <insightful question about team/product/process>

### Study plan (before the interview)
- [ ] <topic + resource/exercise> — <timebox>
```

## Rules

- **Stories come from real work:** STAR entries cite actual projects/PRs/metrics from the user's history. Missing stories → `<TODO: prepare a story about ...>` with a prompt for what to recall — never invent accomplishments.
- **Questions are role-specific:** derive areas from the job description/company when provided; generic "tell me about yourself" prep only as one line.
- **My angle column is honest:** "no direct experience — plan: study X, relate to Y" beats fabricated expertise.
- **Questions to ask show research:** team rituals, tech challenges, success metrics — not salary/perks first (unless asked).
- **Study plan is timeboxed and ordered** by likely weight (core skills first). No 40-item lists.
- Keep it to ~2 pages. No preamble.
