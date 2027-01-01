# Several AI reports on one question

AI research tools can cite pages that do not exist or that say something else.

1. **Run each report through `scripts/page_says.py`.** Count THERE after you read the passages. That share, not the length or the tone,
   says which report to build on.
2. **Links in the body and the list of sources.** `fanout.py cite-check report.md` lists links used inline but missing from the list,
   listed links never used and duplicates. Reports that disagree with their own list need more care.
3. **Where two reports disagree, look first.** The maker's own page settles it, never two against one: they may have read the same
   wrong blog.
4. **A page nobody can open is not a source.** Some sites refuse scripts, so a refusal is "check by hand", not "fake".
5. **Keep the failed rows** with their reason, out of the answer but in the file. The next report will bring them back.

Never let a headline number through on the strength of the report alone.
