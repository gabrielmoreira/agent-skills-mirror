---
kind: guidance
title: What a finished change is held to
---

A change is finished only when its final diff has been held to every rule that governs it. After the last edit, read the whole diff, whoever wrote it, with any increment already reported complete, and take these sources in order:

1. **This page:** what every change owes; every movement in the diff belongs to the requested outcome, its verification, or the correction of something this change broke; nothing temporary remains, and nothing the change superseded survives beside its replacement; and no compatibility or migration work is left unfinished.
2. **Each guide this page lists, one by one, and each guide those lead to:** decide its condition again from the final diff, since what was written can meet a condition the plan did not, and read it if it now holds and the guide is unread.
3. **The project:** the rules it records for its code, its design, and changes of this kind, such as the dependency direction and ownership boundaries it adopted.

Give each source whose rules the diff gives something to apply to an entry of its own in re-readable working state, one for each such guide: the rules applied, what in the diff each was decided on, such as each changed test with the promise it observes, and one disposition: passed, corrected, retained with a stated reason, or reported open beside the claim it limits. An entry that names nothing in the diff, or whose evidence would serve another entry as well, decides nothing, and a governing source without a deciding entry bars reporting the change complete. A correction reopens the entries it touches. Checks that tools run establish the behavior they exercise, not these.

A review holds the change it was given to the same rules, and a failed one is a candidate finding.
