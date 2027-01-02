# Worked example: six files, three that work

Invented agents and runs. A founder copied agent files from the web over some months. They are in `examples/solo/` in
the repo.

`python3 -I scripts/agent_audit.py --agents agents --transcripts transcripts --today 2026-03-31 --ignore-age --fix agents.diff` prints:

```text
5 agents, about 169 tokens of descriptions in every session (4 characters a token, an estimate)
KEEP      code-reviewer: ran 11 times, about 29 tokens a session
KEEP      support-reply: ran 6 times, about 22 tokens a session
KEEP      release-notes: ran 4 times, about 19 tokens a session
PARK      seo-writer: ran 0 times, about 73 tokens a session
MERGE     bug-hunter: ran 0 times, asks for the same work as code-reviewer, about 26 tokens a session
RISK      release-notes: reads text from outside (WebFetch) and may act on it (Write). A page or mail can carry an order. Take one side out
IDLE TOOL release-notes: never used Grep, WebFetch in 4 runs. Take them out
ALL TOOLS seo-writer: no tools line, so it may use every tool you have.
ALL TOOLS support-reply: no tools line, so it may use every tool you have. It used only: Grep, Read
SAME ASK  bug-hunter and code-reviewer: 70% of the words match (bug, code, commit, missing, problem, security). Which one should Claude pick?
FIX       old-tester.md: no description, so Claude Code skips it
3 ran, 2 did not. Parking those saves about 99 tokens in every session

Wrote agents.diff: 2 file(s). Read it first, then from this folder: patch -p0 < agents.diff
To park seo-writer: mkdir -p 'agents-parked' && mv 'agents/seo-writer.md' 'agents-parked'/
To park bug-hunter: mkdir -p 'agents-parked' && mv 'agents/bug-hunter.md' 'agents-parked'/
```

The diff holds two changes, both from what ran:

```diff
--- agents/release-notes.md
-tools: Read, Grep, Write, WebFetch
+tools: Read, Write
--- agents/support-reply.md
+tools: Grep, Read
```

## What she did with it, in ten minutes

| Finding | Change |
|---|---|
| bug-hunter and code-reviewer want the same work and only one ever ran | the one good line of bug-hunter, "when a test fails", went into code-reviewer. The file is parked |
| seo-writer never ran | parked |
| support-reply may use every tool and used two | in the diff: `tools: Grep, Read`. An agent that reads customer mail has no shell now |
| release-notes never used two of its four | in the diff: `tools: Read, Write`. The RISK line goes with it |
| old-tester has no description, so it never loaded at all | deleted by her, nobody had missed it |

The tokens were the small part: 99 in a session. What counted was the rights. A pasted customer mail can carry an
instruction, and the agent that read it could have run commands.

## The code-reviewer line after the merge

```yaml
description: Reviews a change for bugs, security problems and missing tests. Use before a commit, after changing code or when a test fails. Not for style or naming.
```

She ran the audit again after 30 days.

## The job that had no agent

`python3 -I scripts/agent_audit.py --repeats --transcripts transcripts --today 2026-03-31` prints:

```text
5 runs of a general agent since 2026-03-01
REPEAT 1  reconcile invoices: 3 runs. Example: "Reconcile March invoices"
          tools: Read in 3, Bash in 2
A job that comes back may earn its own file with only these tools. The table in references/lean-agent-file.md decides
```

Three times in a month, it reads a lot and gives back a little: an agent. With `--draft invoice-check.md` the script wrote the header with
these two tools and the headings of the body. She filled what stood in square brackets and got `invoice-check.md` with `tools: Read, Bash(python3 *)`
and the last line "Give back: the invoices with no payment and the payments with no invoice. Nothing else."
