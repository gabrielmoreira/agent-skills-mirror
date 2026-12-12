# Working in raea

`docs/system/map.md` says how raea's pieces fit: the layers, who owns each fact, the services and what builds them. Read it
before changing where something is computed, checked or deployed.

Before a pull request, run `tools/gate.sh` (CI runs the same list).

When something is broken:

1. Add a row to `docs/system/broken.tsv` with a probe: a shell command, run from the root, that exits 0 once it is fixed.
2. Fix it where `docs/system/facts.tsv` and `docs/system/map.md` say it is owned, never with a sentence in a prompt, a guide or a
   memory note.
3. When the probe passes, mark the row `fixed`. CI fails from then on if it comes back.
4. Keep notes only for what no probe can check (taste, direction).
5. Ask of every diff: does it make a fact, a name or a rule in a second place? `docs/system/glossary.tsv` has one name per
   concept.
