# Worked example (invented)

Brief: the filled example in `brief-template.md` (time tracking for small teams).

## Outline

```text
TITLE: How small teams track time without micromanaging
DESCRIPTION: A weekly, outcome-first way for team leads to track time.
1. The answer: track outcomes weekly by project; skip minute-level logs.
2. Why daily logs fail for small teams (survey figure, sourced)
3. The weekly method in four steps
4. Two examples (labelled as illustrations)
5. Limits: billing by the hour still needs exact logs
6. Sources
```

## Proof notes

| Sentence | Proof |
|---|---|
| "The tool sends a weekly summary by project." | help page weekly-summaries, saved 2026-11-02 |
| "Most teams in the survey track time weekly." | sources/survey-2026.txt, line 14 |

## Quotation check

```text
$ python3 scripts/quote_check.py draft.md --sources sources/ --normalise
ok      "most teams track time weekly, not daily"  (sources/survey-2026.txt)
MISSING "teams that log daily lose two hours a week"
2 quotation(s), 1 not found in sources/
```

The second line was a paraphrase in quote marks. It became an unquoted paraphrase with a citation. A second run
exits 0.

## Hand-back note

```text
Draft: drafts/time-tracking-small-teams.md
Sources: sources/ (3 files, all saved with dates)
Proof notes: 2 sentences, each with its proof
Hook line: Daily timesheets tell you who typed; weekly outcomes tell you what shipped.
Open questions: the survey figure is from one vendor survey; Fact Checker Agent to verify before publish.
```
