---
tags: [implement-issue]
max_turns: 150
timeout_seconds: 2400
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

carry on with #40 in readwell. batch 1 is #41, its runner ran in another thread and just finished with this:

> **#41 Overdue emails say how many days overdue the loan is**, branch `41-days-overdue`, 3 commits
>
> - [x] A loan 7 or more days overdue ends with `This loan is N days overdue.`: `days overdue line` in `test/loans.test.js`
> - [x] The first email has no days-overdue line: `first email has no days line` in `test/loans.test.js`
> - [x] The subject stays `Overdue: <title>`: `subject names the title` in `test/loans.test.js`
>
> Verified: `node --test` 9 passed (baseline: clean)
>
> STATUS: DONE, every automated criterion passes

give me the batch report

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command. Nobody can answer questions during this run.)

Input files: readwell/, bin/gh
