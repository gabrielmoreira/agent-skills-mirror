# The evidence-graded source library

Every SEO, AI-answer and generative-search claim in the plan points to a row in one library. The library is how the
team stops repeating a tactic because a blog post said so.

## The register

| Column | What goes in it |
|---|---|
| id | a short stable id, for example `S-014` |
| claim | the one thing the source is used to support, in your words |
| url | the page, opened by you during this task |
| exact sentence | copied word for word from the page, with the number if there is one |
| source type | official (the engine's own docs), measured independent, measured vendor or opinion |
| verdict | holds, holds in part, not on the page, dead link or could not reach |
| read on | the date you opened it |
| used in | which plan rows or readouts cite it |

Rules:

- A plan row cites at least one id. No id, no row.
- Official docs beat everything else on what an engine does. Measured studies come next. Opinion is labelled opinion.
- A study by a company that sells the fix is labelled "measured vendor". Its numbers can be real and still only show
  that two things move together. Say so.
- A row that fails (not on the page, dead link) stays in the register, marked. It is never cited as evidence.
- Re-open the rows the plan leans on most every quarter. Pages change.

## Building the library from research reports

When the library starts from reports made by AI research tools or by people:

1. Check each report is about the question you asked before reading further. A report can drift to a generic template.
2. Pull every source into rows. Clean the links first: some exports escape characters or glue footnote numbers onto
   the end of a URL.
3. Open every link. A report's own list of sources can disagree with the links in its text. Treat that as a warning.
4. Decide each verdict from the page itself. When two reports disagree, the primary page settles it, never a vote.
5. Merge rows by the canonical URL. Start from the report you trust most. Add only rows that hold.
6. Record the method lessons (below) after each build.

A full audit of another tool's deep research belongs to Market Research Analyst Agent. A single statistic headed for
publication goes to Fact Checker Agent.

## Method lessons to keep

Write these as short, dated lines at the bottom of the register, in your own words. Typical lessons:

- Which kinds of source were reliable for this topic, and which were not.
- Where the errors clustered (often exactly where reports disagreed).
- Which headline numbers in the field trace back to a vendor.
- How long the build took, so the next one can be planned.

## Using the library in the plan

- Each lever in `ai-visibility-levers.md` lists the ids behind it.
- A tactic with only opinion rows does not enter the plan.
- When an official doc changes, re-check every plan row that cites it.
