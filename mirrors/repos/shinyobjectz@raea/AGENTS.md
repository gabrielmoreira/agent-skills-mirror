# Working in raea

`docs/system/map.md` says how raea's pieces fit: the layers, who owns each fact, the services and what builds them. Read it
before changing where something is computed, checked or deployed. Its roles section says how a project's `moon.yml`
tags tell you where new code goes.

Before anything that runs in raea cloud (agents, renders, footage, indexing), read its [How a workspace runs](docs/system/map.md#how-a-workspace-runs):
one server a workspace and Cloudflare, the names to use, and what one server takes. Add no other place for work to run.

At the start of a change, read the nearest `moon.yml` and the relevant section of the map. Name the owning brick,
its public entry and callers before adding a second implementation. Check the existing tests and the affected tasks
in `.moon/tasks/check.yml`. For project pages follow [Project documents](docs/system/map.md#project-documents).
When a boundary moves, update the map, the moon edge and an executable probe in the same change.

Before a pull request, run `tools/check`: every gate your change touches, as moon tasks (`--all` for every gate;
CI runs the same list, and every gate each night). A finding prints as `raea check` prints one: severity, id, where, what.

When something is broken:

1. Add a row to `docs/system/broken.tsv` with a probe: a shell command, run from the root, that exits 0 once it is fixed.
2. Fix it where `docs/system/facts.tsv` and `docs/system/map.md` say it is owned, never with a sentence in a prompt, a guide or a
   memory note.
3. Hold the fix with a test in a gate (`.moon/tasks/check.yml`), and delete the row.
4. Keep notes only for what no probe can check (taste, direction). Anything else you write goes where the table in
   `docs/README.md` says; code that only asks a question goes in `experiments/`.
5. Ask of every diff: does it make a fact, a name or a rule in a second place? `docs/system/glossary.tsv` has one name per
   concept.
