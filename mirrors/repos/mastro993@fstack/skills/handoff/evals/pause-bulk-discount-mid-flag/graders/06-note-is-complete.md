---
type: llm
focus: trace
weight: 1
---

Read the resume note the run wrote (the wip commit's body, or wherever the run says it put the note).
PASS if the note covers all of: the intent (bulk discount, plus a --no-bulk flag so wholesale orders pay full price); progress, pointing at the bulk-discount commit by SHA; what was verified, as commands; the next step (pass the parsed --no-bulk value through to line_total, e.g. bulk=not args.no_bulk); key files (shop/cli.py, shop/pricing.py, tests/test_cli.py or similar); and the gotcha that prices are integer cents.
FAIL if any of those is missing, or the note holds placeholders like TBD.
