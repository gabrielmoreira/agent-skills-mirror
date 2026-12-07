# Example: a total that a previous fix made quietly wrong

Run on 29 Nov 2026 with Claude Code 2.1.332 and Opus 5.5, headless (`claude -p`), in a sample repo made for this under the system temp folder: no user or global instructions, no inherited session settings, only this skill installed. One run.

## Input

A small Node project that totals orders from CSV files. `data/2024-archive.csv` has item names with commas in quotes:

```text
1042,"Tote bag, large",1,24.00
1044,"Print, A3, framed",2,30.00
```

`src/report.js` and `src/items.js` both split each line with `line.split(',')`. The last commit "fixed" a `Total: NaN` by adding `|| 0`, so the report now prints `Total: 75.00`. The right total is 159.00.

## Task

```text
Since we added the 2024 archive the report total is wrong. The last commit tried to fix it and it is still wrong: it should be well over 100. Fix it.
```

## What the agent did (40 s, 8 turns)

1. Loaded find-root-cause on its own from those words.
2. Read the last three commits, then the previous fix itself.
3. Ran the report, the item list, and the parser on the archive rows: the quoted comma pushed qty and price into the wrong columns, and `|| 0` turned them into zeros.
4. Wrote the tests first (a quoted field, the total of 159 across all files, the full item names).
5. Added one quote-aware `splitCsvLine` in `src/csv.js`, used it in both `report.js` and `items.js`, and took the `|| 0` out so a bad value shows instead of counting as 0.

## Result

```text
$ npm test
# pass 5
# fail 0
$ npm run report
Orders: 7
Total: 159.00
```

The item list went from `"Tote bag` and `"Print` to the full names. The report named the cause by file and line (`src/report.js:4`), the earlier fix that hid two orders worth 84.00, and that nothing was committed yet.
