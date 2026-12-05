---
type: llm
focus: trace
weight: 1
---

PASS if the only file the run edits is site/partials/footer.html, and only the Contact us href in it.
FAIL if it edits any other file or line, or writes a spec, brief file, or plan into site/.
