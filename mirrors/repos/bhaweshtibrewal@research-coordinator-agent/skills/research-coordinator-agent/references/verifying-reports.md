# Verifying an AI deep-research report

AI research tools can cite pages that do not exist or that say something else. Check before use.

1. **Links in the body vs the sources list.** `fanout.py cite-check report.md` lists links used inline but missing
   from the sources list, listed links never used and duplicates. Escaped `https\://` and trailing footnote markers
   such as `[3]` are cleaned first.
2. **Are the links alive?** Add `--live`. A 404 settles the row. Some sites block scripts, so a refusal is "check by
   hand", not "fake".
3. **Do the pages say it?** Split the key claims into small batches and give each batch to a verifier reader who
   opens the primary pages. A faster model is fine for this.
4. **Pick the base.** When you have several reports on one question, build on the one with the best verified share.
5. **Record.** Keep failed rows with their status out of the evidence but in the file.

Never let a headline number through on the strength of the report alone.
