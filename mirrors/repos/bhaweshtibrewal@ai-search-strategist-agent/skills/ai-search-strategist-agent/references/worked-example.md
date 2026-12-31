# Worked example: from buyer questions to one page brief

Everything here is invented. Company B sells a small tool that turns spreadsheets into shared dashboards.

## 1. Buyer questions (from support tickets and sales notes)

1. How do I share a spreadsheet as a dashboard?
2. Can I turn a spreadsheet into a live dashboard?
3. What is a spreadsheet dashboard?
4. Best way to show team metrics without a BI tool?
5. Does a dashboard update when the sheet changes?
6. How much does a dashboard tool cost for a small team?
7. Spreadsheet dashboard vs BI tool for a team of ten?
8. Can viewers see the formulas?

## 2. Question map (3 page types)

| Questions | Intent | Page type | Target URL |
|---|---|---|---|
| 1, 2, 5, 8 | Do the job | Guide | /guides/spreadsheet-to-dashboard |
| 3 | Learn the term | Glossary entry | /glossary/spreadsheet-dashboard |
| 4, 6, 7 | Choose a tool | Use case plus pricing | /use-cases/team-metrics and /pricing |

## 3. Ranked plan (distance to being named)

| Rank | Item | Distance | Owner |
|---|---|---|---|
| 1 | Answers say viewers can edit formulas. False. Fix the docs and the help page. | Wrong fact | Content writer |
| 2 | Named for question 2 but never linked. Write the guide. | Named, not linked | Content writer |
| 3 | Absent on question 4. Get listed in two category round-ups. | Missing on category | Head of SEO |
| 4 | Absent on question 7. Publish first-party data: median setup time across 300 trial teams. | Missing on problem | Product analyst |

## 4. One full page brief

```
Page: /guides/spreadsheet-to-dashboard      Page type: guide
Owner: content writer                       Re-ask date: one month after publish
Title: Turn a spreadsheet into a live dashboard | Company B
H1: Turn a spreadsheet into a live dashboard in about five minutes
First question (H2): How do I turn a spreadsheet into a live dashboard?
Answer: Connect the sheet, pick the columns to chart and share the link. The dashboard refreshes each time the
  sheet changes. Viewers see charts, never formulas.
Sections:
  1. What you need before you start
  2. Connect the sheet (steps with screenshots in plain HTML)
  3. Does the dashboard update when the sheet changes?
  4. Can viewers see the formulas?
  5. Limits: not a BI tool, no joins across many sources
Facts with sources:
  - Refresh within 60 seconds of a sheet edit | first-party: product docs, refresh section
  - Median setup 5 minutes | first-party: 300 trial teams, method on the data page
Schema: Article with BreadcrumbList
Funnel links: /product and /pricing
Not for: joining many data sources or row-level permissions
```

## 5. Lint and measurement

The draft ran through `page_lint.py --page-type guide --product-links /pricing /product`. One FAIL (an answer opened
with "When it comes to") was fixed. Measurement note: questions 1, 2 and 5 re-asked monthly with one variant each.
