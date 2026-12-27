# Long work

- Split it into steps that each end in a check you run before the next. Lay what later steps build on first. When a step leaves checks red, say which ones and which step turns them green.
- Before a phase, estimate what it reads and prints, and split one that would read most of a large area at once.
- Search first, then read the lines around each hit. Keep paths and line numbers, not file contents.
- Cap what a command prints. A log or listing too long to read goes to a file, or to a subagent that returns the lines that decide something.
- Use a script over a fan-out of subagents when the work is mechanical.
- A retry, a fix round, or the next item in a queue gets a fresh subagent with the original brief, every later decision, and the last report. Reuse one only for state that lives in it, such as its checkout.
- When a phase ends, write down the decisions, the checks still failing, what was ruled out and why, and the next step.
