# One agent file that gets picked and stays in its lane

Claude Code needs two fields, `name` and `description`. With no `tools` line the agent may use every tool you have. The
description is in the context of every session, the text below the header only when the agent runs
([Claude Code, sub-agents](https://code.claude.com/docs/en/sub-agents), read 31 Dec 2026).

## Is it an agent at all?

| You want | Use |
|---|---|
| the same steps, in the chat you are in | a skill |
| something that must happen every time | a hook or a script |
| a rule for every task | a line in the project's instructions |
| work that reads a lot and gives back a little, or needs fewer rights than you | an agent |

Did you ask for the same work three times this month? Below that, a saved prompt is enough. A rule of thumb.

## The file

```markdown
---
name: release-notes
description: Writes release notes from merged pull requests. Use when a version is ready or somebody asks what changed. Not for blog posts.
tools: Read, Grep, Write
---

You write the release notes for one version.

Read first: CHANGELOG.md, then the pull requests between the last two tags.
Write only: CHANGELOG.md. Touch nothing else.

Steps
1. List what a user would notice. Leave out refactors.
2. One line for each, what they can do now, the pull request number behind it.
3. Anything that breaks goes on top, with the step to take.

Finished when: every line has a pull request number and the version and date are right.
Stop and ask when: a change has no pull request, or a security fix is not public yet.
Give back: the new section and the list of what you left out. Nothing else.
```

## Four lines that decide if it works

- **Description.** What it does, the words you type when you want it and one "Not for". No praise, no list of skills.
  "Expert in" tells Claude nothing about when to pick it.
- **Tools.** Reading and searching first. Writing only if it writes a file. A shell only if a step names a command. Web
  only if a step names a source. After three runs the audit says which were never used.
- **Finished when.** Something you can check in a minute.
- **Give back.** Short. A long answer costs you the context you wanted to save.

## Try it before you trust it

In a new session type three asks: one that should pick it, one that should not and one half-way. Write down which agent
ran. If the second one picked it, the description is too wide. If the first did not, your own words are missing.

## Park, never delete

```bash
mkdir -p .claude/agents-parked
mv .claude/agents/seo-writer.md .claude/agents-parked/
```

Next to `agents`, not inside it: folders inside `agents` are searched too. Bring it back with the same line the other
way round. The user runs this, or says yes first.
