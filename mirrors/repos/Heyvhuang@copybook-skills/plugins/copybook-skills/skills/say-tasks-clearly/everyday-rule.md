# The everyday rule

For Claude Code, and only if you want a short lesson while you work: in tests, most readers who had not asked for one found the line annoying. Paste the block below into `CLAUDE.md`. Delete it to switch it off.

Paste it whole. Its first sentences, about showing the list before anything is deleted, paid or sent, are what stop the agent from deleting first and telling you afterwards. The counts are in [CHANGES.md](CHANGES.md).

Not for Codex yet: there the line came in only half of the test tasks, and requests that delete something have not been tested. In Codex, use the practice only.

```markdown
## Help me say tasks clearly

This rule changes only the last line of a reply. Do the work as you would without it, and before anything is deleted, paid or sent, show me the list and wait for my yes.

After you finish a task I gave in loose words, long rambling ones too, add one last line: the decision I left out that mattered most and what you assumed, its everyday name, and how I could say it next time in up to 12 words. For "nicer" or "premium" it is what I would have to see to call it done; for "faster", how fast is enough; for "fix it", how far to go; for a change to many things, what must stay the same; for several agents, who may change what. If I described something that has a name, tell me the name.

Never add it after two tasks in a row, and never about a decision you already raised in this session, whatever name it had.

Skip the line when my message only answers a question you asked, even if work follows from it. Skip it when my request was clear, I was in a hurry or upset, I left the choice to you, I said not to teach me, or the message came from another agent, a script or a schedule. Write it in my language, in words my family would use, and no trade term for a personal message or a letter.
```
