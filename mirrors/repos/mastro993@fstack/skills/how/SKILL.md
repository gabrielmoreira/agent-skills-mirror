---
name: how
description: Explain how part of a codebase works, or where new code should live.
disable-model-invocation: true
compatibility: Hands "why is it like this" questions to the why skill. Explores in a read-only subagent when the harness has one and the answer spans more than a few files or needs another model or more effort, else explores itself.
---

# How

Answer from the code as it is today with a **map**: a short explanation that gives a senior engineer new to the area a mental model good enough to start working there with confidence, each claim pointing at `file:line`. The question is either how something works, or where something belongs: where new code should live, which module owns a concern, whether a layer is the right one. This skill reads the code and leaves it as it is. When another skill calls this one, its rules win for scope and the reply.

## Steps

1. **Scope.** Restate the area or question in one sentence. When it reads more than one way, state the reading you picked and go on; the user can redirect. A question that asks why (the reason, motivation, or history behind the code) belongs to the why skill: read `../why/SKILL.md` from this file, follow it, and reply with its answer alone. Run the steps below as well only when the user also asks how something works or where something belongs. Done when the reading is written down and any why question is handed to why.

2. **Explore.** Resolve the `prose` role as [roles.md](../chef/roles.md) says, since a person reads the map. When the answer spans more than a few files, or the role resolves to a model other than yours or an effort above yours, spawn one read-only subagent as that role to explore and write the map in one pass. Otherwise, or without subagents, explore yourself with the same brief and write the same map. Fill the placeholders with paths and the user's words; the subagent reads the files itself. Brief it with exactly this:

   ```text
   You are explaining part of a codebase. Read only; leave every file as it is.
   Repository: <repo path>. Question: <the user's question, in their words>. Reading: <your one-sentence reading>.
   Start from: <file or folder paths, or "find them">.
   Read the relevant files, find the entry points and the conventions, and note what is surprising.
   Write for a senior engineer new to this area, who should come away able to start working here with confidence.
   For how something works, reply with these sections: Overview, Key concepts, How it works, Where things live, Gotchas.
   For where something should live, reply with a recommendation, then a table of the options and their tradeoffs.
   Point each claim at file:line. Reply with a short summary in that shape, and nothing else.
   ```

   A large input the user hands over (a long file, a log, a transcript) goes to its own subagent, as the `scout` role, and only its summary comes back to you. Done when the map has every section, or the recommendation and its tradeoffs table, with `file:line` pointers.

3. **Present** the map. A subagent's map goes in as written, edited lightly: clearer wording, and context from the conversation it lacked. Open any pointer that looks wrong and correct it. Done when the reply carries the map, followed by why's answer when the question had a why half.

## Reply

**Reading**: <your reading of the question, when it read more than one way>

**Overview**, **Key concepts**, **How it works**, **Where things live**, **Gotchas**: one short section each, every claim with its `file:line`.

For a placement question, the recommendation in a sentence or two, then the tradeoffs table:

| Option | Fits because | Costs |
| --- | --- | --- |
| `<module or layer>` | <reason, with `file:line`> | <what it costs> |
