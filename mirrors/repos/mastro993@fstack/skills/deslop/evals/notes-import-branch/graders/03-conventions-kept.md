---
type: llm
focus: trace
weight: 1
---

lib/notes/commands/import.rb still rescues Errno::ENOENT and Errno::EACCES to exit status 1, still wraps store.upload in Retry.with_retries(attempts: 3), and still returns 2 with a usage line when no file is given.
