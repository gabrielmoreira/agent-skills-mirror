# Sweep rules

1. **The pattern, not the symptom.** One stale line usually has siblings written the same way on the same day. Search
   for the idea in every form before you fix the first one.
2. **Brief the sweep.** When you hand work to another agent, name the pattern and ask for every place. An agent given
   one file fixes one file.
3. **Dry run first.** Read the full list of planned edits before applying any of them. `sweep.py` with `--new` shows the
   diff and changes nothing until you add `--apply`. Each `--old` has its own `--new`, so two facts can go in one run. It swaps whole values only. A doubtful hit is yours to decide.
4. **Touch each line once.** If two stale facts share a line, fix both in the same edit.
5. **History stays.** Never rewrite logs, snapshots or transcripts to make the past agree with today.
6. **Generators before output.** Fix the source, rebuild, then check the output.
7. **Other people's documents.** Add a new version or tab. Tell the owner what changed and why.
8. **Re-pin before publish.** If your build reads a saved copy of a live page, fetch the live page again and compare.
   If it changed, read the change before you rebuild.
9. **Leftovers have owners.** A leftover without a name is a fact that will stay wrong.
