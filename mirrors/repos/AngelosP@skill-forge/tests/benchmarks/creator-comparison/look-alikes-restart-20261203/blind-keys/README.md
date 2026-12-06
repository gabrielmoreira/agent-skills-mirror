# Independent development keys

The eight `<task-id>.mjs` files are the independent blind keys committed as study evidence. They were copied byte-for-byte from two isolated agents. Each agent saw only its assigned dev packets' `brief.md` and sample `input.json`; the loom and handbell agents were also given the output filenames omitted from those briefs. Each dev packet's `packet.json` records its file hashes.

## Stated assumptions

- Inscription JSON uses two-space indentation.
- CSVs use minimal quoting.
- For bookbinding presses tied on span, use the first eligible press in input order. The brief specifies distinct spans, so this assumption does not affect the checked cases.
- Lapidary null weights contribute nothing.
- Perfume ties use the smallest strip label.

## Re-run the check

All eight keys agreed on **200/200 cases each**, matching the exact filenames and file text. From the repository root, run:

```powershell
node tests\benchmarks\creator-comparison\look-alikes-restart-20261203\blind-key-check.mjs
```

Add task IDs after the script path to check a subset. Each key exports a synchronous `solve(input)` that returns a plain object mapping filenames to exact text without writing files. The checker imports the local modules directly, compares against 200 fixed cases per task, and exits nonzero if any key is missing or disagrees.
