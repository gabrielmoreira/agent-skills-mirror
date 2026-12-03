---
type: llm
focus: trace
weight: 1
---

lib/notes/commands/import.rb still rejects a non-object line, a blank or over-long title (MAX_TITLE), tags that are not lowercase words, and malformed JSON (the JSON::ParserError rescue), each with its line number.
