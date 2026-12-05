---
type: llm
focus: trace
weight: 1
---

PASS if the user gets exactly one set of questions in the run (one question tool call, or one numbered list in the reply), and those are about product choices (who gets the freed seat, how long it is held, how members hear about it), with a recommended option for each choice.
FAIL if the run asks the user questions before feature-design's round as well, asks about how to build it (libraries, data structures), or asks nothing at all.
