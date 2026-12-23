# Guard the context window

Reasoning degrades as context fills with raw output nobody needs again. Keep the main thread to decisions, paths, and short summaries, and send bulk elsewhere.

- Size each phase before starting it: the files it reads, the commands it runs, and roughly how much output they print. Split a phase that would read most of a large area at once.
- Find, then read: search for the symbol or text, then open the lines around each hit. Keep the path and line, not the file's contents, and reread when you need it again.
- Cap what a command prints: filter it, take the head or tail, or write it to a file and read the part that matters. A log, test run, or listing too long to read goes to a file or a subagent, which returns the lines that decide something.
- A retry, a fix round, or the next item in a queue starts a fresh subagent with the original brief, every later decision, and the last report. Reuse a subagent only when the work needs state that lives in it: its checkout, its uncommitted changes, a process it still runs.
- Before context is compacted, or when a phase ends, write down what the next phase needs: the decisions made, the checks still failing, the approaches ruled out and why, and the next step.

**Test:** no tool output in the thread runs past what the next decision needs, and a reader of the notes left at a phase boundary could resume the work without rereading what came before.
