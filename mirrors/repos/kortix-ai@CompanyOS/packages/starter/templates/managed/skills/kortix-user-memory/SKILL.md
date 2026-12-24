---
name: kortix-user-memory
description: "Load for a person’s durable preferences, corrections, context, or requests to remember or forget."
---

<skill name="kortix-user-memory">

With `memory_v2` on, load `kortix-memory` and use the `me` store. The instructions below are for flag-off workspaces.

<overview>
Personal memory is Markdown in the user's Drive Memory folder, editable by
that user in Drive → My files → Memory. Load `kortix-drives` first: it owns
folder discovery, access, memory routing and conflicts. This skill owns the
personal-memory rubric and remember/forget protocol, not shared workspace memory.

`Memory/mykortix/` belongs to My Kortix and the user: read when useful,
but leave its files to them. My Kortix itself has no `/drives` mount: it
keeps its memory with `kortix memory.me.agent.*` (the `kortix-my-kortix`
skill), not with this skill.
</overview>

<protocol>
1. **Start of a task for a person: read the index.**
   `cat /drives/me/Memory/MEMORY.md`. Then read only the files it points at
   that matter for the task. Nothing is injected into your prompt: if you do
   not read it, you work without it.
2. **Use it.** Apply the preferences and corrections without being asked
   again. Do not recite the memory back to the user.
3. **Write when something durable shows up** (rubric below). Write it in the
   same turn: your context can reset at any time.
4. **Say it in one line.** After a write: "Saved to your memory: <fact>."
   After a delete: "Removed from your memory: <fact>."
5. **Forget on request.** "Forget X" deletes the entry and its index line.
   Never keep a copy elsewhere.

Apply the owner's identity and private-channel restrictions from `kortix-drives`.
No writable personal mount means no personal-memory write: never substitute repo
or another folder, and tell the user if they asked you to remember something.
</protocol>

<layout>
Use the topic-file format and index rules in `kortix-drives` → `<memory>`.
Suggested topics: profile, preferences, feedback and work. Create only files
with content, inside the writable personal folder; never create a missing mount.
</layout>

<rubric>

### Keep

- **Who they are**: role, team, what they own, their expertise level.
- **How they want you to work**: tone, length, format, language, tools,
  "always / never" rules they state.
- **Corrections**: what you did wrong and what to do instead, with the
  reason they gave. A confirmed approach counts too ("yes, exactly like
  that").
- **Ongoing work**: goals, deadlines, the thing they come back to every
  week. Convert "next Friday" to `YYYY-MM-DD`.
- **Pointers**: where their things live (a dashboard, a folder in Drive, a
  channel), never the content behind them.

### Drop

- Secrets, passwords, tokens, API keys, card numbers. Those go in the
  Kortix Secrets Manager.
- Anything that is only about this conversation.
- Facts the repo, Drive or a connector already holds — point to them.
- Guesses about the user. Store what they said or did, not what you infer
  about their personality, health, beliefs or private life.
- Team and channel facts. Save them where the `kortix-drives` table says.

### Style

- One fact per bullet. Short, present tense, specific.
- Date facts that go stale: `(2026-10-19)`.
- Update an existing bullet instead of adding a near-duplicate.
- Delete a bullet that turned out wrong.

</rubric>

<gotchas>
- Follow `kortix-drives` for concurrent edits and conflict copies; never delete
  a conflict copy without the user's request.
- The user's edits win. Never restore facts they removed.
- Sharing the personal folder shares its memory too; keep it to work facts.
- Keep the index under about 40 lines and topic files under about 200.
</gotchas>

</skill>
