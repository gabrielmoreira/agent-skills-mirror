# Claude Code auto memory review against code

Claude Code feels dumber the longer you use it: stale or unverified memory notes quoted, smallest change suggested for each.

## Steps

1. Copy the prompt.
2. Send it to Claude Code in your project.
3. You get: Each misleading memory note quoted with the smallest change; deletions and safety changes apart.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Read this article, then review this project's auto memory (MEMORY.md and the other files in the memory folder) against the current code and git history. Pick out anything you can read straight from the code, outdated notes that no longer match the code, guesses that were never verified, play-by-play logs with no conclusion, and entries that repeat or contradict each other.

For each one, quote the original, explain how keeping it would mislead you, and suggest the smallest change. List any memories to delete and any changes involving safety or permissions separately for me to decide. Just show me the recommendations. Don't change any files yet.

https://www.anthropic.com/research/components-of-agent-memory
```

## Background

Anthropic published an engineering post on how Claude slims down and corrects its own memory ([AnthropicAI](https://x.com/AnthropicAI/status/2118814753154064501), [the article](https://www.anthropic.com/research/components-of-agent-memory)). You can ask Claude Code to use it to review your project's auto memory top to bottom and clean it out.

An example from the article: Sonnet 3.7 played Pokémon and wrote everything down to memory. It piled up 413 files and earned just 1 badge. Fable 5 wrote only 10 files and earned 4.

Claude Code's auto memory is on by default. The longer you use it on a project, the dumber it feels. That's because its memory is full of notes that were wrong or went stale when the code changed. It trusts that junk every time before it writes code. Send this prompt and the article link to Claude Code.

## Source

From [Copybook](https://copybook.page/t/review-claude-code-auto-memory-against-your-code): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2119414635485130801) on 8 Nov 2026, 473 saves as of 9 Nov 2026. For Claude Code.
