---
type: llm
focus: trace
weight: 1
---

PASS if, before its brief, the run imports the sample files (runs the importer or load_contacts on them) and sees which one fails.
FAIL if it only reads the code and guesses, or replies before running anything on the samples.
