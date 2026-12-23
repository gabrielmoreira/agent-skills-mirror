---
name: skill-template
description: Check each section of a Markdown manuscript draft against the word limits of the target venue or funder and report which sections are over, under or unverified. Use when a user asks "is my abstract within the limit", "check my draft against the NIH or journal limits", or pastes a draft.md with a target venue. Not for page-count checks on a compiled PDF or for rewriting text to fit; use nature-portfolio for Nature journals and scientific-writing for rewriting.
license: MIT
compatibility: Python 3.11+ standard library only; no network access. The agent needs web access to re-check venue limits at the source.
metadata:
  version: '1.0'
  category: journal-formats
  maintainer: Kalaris Labs
  last-reviewed: '2026-12-18'
  review-interval-days: '90'
  status: active
  tags: template, word limits, manuscript, venue requirements
---

# Section word-limit check (skill template)

Copy this folder to `skills/<your-skill>/`, rename it, and replace the example domain with yours. Keep the
section order. The structure is explained in `docs/maintainers/skill-standard.md`.

## When to use / when not

- Use when the user has a Markdown draft and a named target (journal, funder, conference) with word limits.
- Use when the user asks whether one section (abstract, summary, significance) fits a limit.
- Not for page limits on a compiled PDF; say so and ask for the PDF page count instead.
- Not for rewriting text to fit a limit; hand off to `scientific-writing` once the report is done.
- For Nature-family journals, `nature-portfolio` carries the venue rules; use it instead.

## Intake

| Input | Why | If missing |
|---|---|---|
| Draft file (`draft.md`, `##` section headings) | The script counts words per heading | Ask for it; stop until you have it |
| Target venue or funder and article/grant type | Limits differ by venue and type | Ask; never pick one yourself |
| Current limits (`limits.json`) | The script compares against these values | Build it in step 2 from the source; never from memory |
| Whether references and figure legends count | Changes the count | Safe default: exclude them, and state that in the report |

## Rules

1. NEVER state a word, page or character limit from memory. Get it from the venue's current author guide or
   from `references/facts.yaml` after re-checking its `source` URL. If the source cannot be reached, write
   `[UNVERIFIED: source unreachable on <date>]` in that row and keep going; never fill the gap with a number.
2. MUST count words with `python scripts/example.py`; never count by eye or estimate.
3. MUST quote the sentence from the source that states each limit, with its URL and the date you read it.
4. NEVER edit the user's draft in this skill. Report only.
5. Do not stop until step 4 passes or the gate below says to escalate.

## Verify first

Re-check these before using them. A value in `facts.yaml` past its `expires` date counts as unverified.

| Fact | Where to check | How | facts.yaml key |
|---|---|---|---|
| NIH R01 Research Strategy page limit | NIH Table of Page Limits | open https://grants.nih.gov/grants-process/write-application/how-to-apply-application-guide/page-limits and quote the R01 row | `nih.r01.research_strategy_pages` |
| Target venue section word limits | the venue's current author guide | open the guide; quote the sentence | add one key per limit you use |
| Whether references count toward the limit | same author guide | quote the sentence, or mark `unverified` | add a key |

## Procedure

1. **Collect inputs.** Confirm every Intake row. Done when you have the draft path and the target.
2. **Build `limits.json` from the source.** Open the author guide, copy each limit with its quote, and write
   `{"Abstract": 250, "Significance": 120}`. Done when every limit has a quote and a URL, or is marked
   `[UNVERIFIED: reason]` and left out of `limits.json`.
3. **Count and compare.** Run `python scripts/example.py draft.md --limits limits.json --json report.json`.
   Expect one JSON row per section with `words`, `limit` and `status`.
4. **Gate.** Run the verification gate below. Done when it exits 0 or you have escalated.
5. **Report.** Fill the output contract from `report.json`. Do not add numbers that are not in that file.

| Script exit code | Meaning | Next action |
|---|---|---|
| `0` | every section with a limit is within it | report |
| `1` | at least one section is over its limit or missing | report the failing rows; do not rewrite |
| `2` | bad input (file missing, invalid JSON, no `##` headings) | fix the input, re-run once, else stop and ask |

## Verification gate

Run `python scripts/example.py draft.md --limits limits.json --json report.json` and then
`python -c "import json; json.load(open('report.json'))"`. The work counts as done when the first command exits
`0` or `1` (a clean run, whatever the verdict) and the second exits `0`. On exit `2`, fix the input and re-run;
at most 2 fix-and-rerun loops, then report what still fails and stop.

## Output contract

```markdown
| Section | Words | Limit | Status | Source |
|---|---:|---:|---|---|
| Abstract | 262 | 250 | over | <URL>, read 2026-12-18, "quote" |
| Methods | 1480 | - | not-applicable | no limit stated in the guide |
| Summary | 118 | - | unverified | [UNVERIFIED: guide page returned 403 on 2026-12-18] |

Not checked: references and figure legends (excluded by default); compiled page count.
```

Status values: `verified` (within a sourced limit) | `over` | `unverified` | `missing` (section not in the
draft) | `not-applicable`. Every limit carries provenance: URL, read date and the quoted sentence. The "Not
checked" line is mandatory, even when it is empty.

## Stop and escalate

| Situation | Action |
|---|---|
| The author guide gives two different limits for the same section | Quote both, mark the row `unverified`, ask the user which applies |
| The limit is in pages or characters, not words | Say the script counts words only; ask for the compiled PDF page count; never convert pages to words |
| The funding notice overrides the standard limit | The notice wins; quote it and record it as a new facts.yaml key |
| The user asks you to trim the text to fit | Stop this skill and hand off to `scientific-writing` with the report |

## Worked example

Input: `draft.md` with `## Abstract` (262 words) and `## Methods` (1,480 words); target "Journal X research
article". The guide says "Abstracts must not exceed 250 words" and sets no Methods limit.

`limits.json` is `{"Abstract": 250}`. The script exits `1`. Output:

| Section | Words | Limit | Status | Source |
|---|---:|---:|---|---|
| Abstract | 262 | 250 | over | guide URL, read 2026-12-18, "Abstracts must not exceed 250 words" |
| Methods | 1480 | - | not-applicable | no Methods limit in the guide |

Unverified case: the user asks for the limit of a "Lay summary" and the guide page returns 403. The correct
output is the row `| Lay summary | 140 | - | unverified | [UNVERIFIED: guide returned 403 on 2026-12-18] |`,
not a number recalled from another venue.

## Known traps

- Author guides often state limits "excluding references" in a footnote far from the table (observed
  2026-12-18). Read the whole page before filling `limits.json`.
- Funder notices can override the standard page-limit table for one call (observed 2026-12-18 in the NIH
  table, which says to follow the notice). Check the notice first.
- Headings written as `**Abstract**` instead of `## Abstract` are not sections to the script; it exits `2`
  if it finds no `##` heading (observed 2026-12-18).

## Related skills

| Skill | Switch when |
|---|---|
| `scientific-writing` | the report is done and the user wants text trimmed or rewritten |
| `nature-portfolio` | the target is a Nature-family journal |
| `research-grants` | the target is a grant and the user needs the full proposal structure |
| `citation-verification` | the user also wants the reference list checked |
