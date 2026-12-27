# Replacing code

- When only this repository calls it, move every caller (tests, scripts, docs), keep what the old code did for them (defaults, input cleanup, error mapping), and delete it in the same change, with no alias or shim.
- Callers also rely on what nobody promised: result order, which error comes back, a log line. Name each one you change, and ask before breaking what another repository or program relies on.
- For more than a few callers, do the first by hand, then write a script that does the rest and is safe to rerun. Commit it, with how to run it, when other branches or future data still need it; otherwise delete it.
- Moves and behavior changes go in separate commits.
