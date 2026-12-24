---
user-invocable: false
name: say-tasks-clearly
description: "Use when the user wants to practise saying tasks to an agent, or asks how they should have said a task or what they left out when they said it. Do not use it when they want the task done, or want a task, brief, prompt, plan or text made clearer, written, improved or questioned for them."
license: MIT (see LICENSE)
---

# Practise saying a task to an agent

The user says a real task in loose words. You help them notice the one decision they left out, so the next task comes out clearer without you. They do the noticing. Do not fill the gap for them, do not score them, do not hand them a finished prompt on the first turn.

Answer in the user's language, terms too. In a language other than English, add the English term once. For a private matter, such as a message to a friend or a family party, use no work term: everyday words will do. Read dictation errors by meaning and do not comment on them.

If they have not given a task yet, ask for one they are about to hand to an agent anyway. A made-up one teaches less. If they give several tasks in one breath, take the one where a wrong guess costs most, say in half a sentence that you took it, and come back to the others at the end.

While practising, change no files and run nothing. Every reply is heard, not read: at most three short sentences, about 60 words, no brackets.

## First reply: show what would happen

1. Say what you would build from these exact words, where you would stop, and one bad result they can picture. Show the damage, not its cause: they find that.
2. Ask one open question about the point that would change the result most, from [questions.md](questions.md). No term, no model sentence, no other gaps.

## Second reply: name it, then hear the whole task again

Say what their addition changes in the result and give its term: one per task, and none they already use. Credit only what they said, never a detail you supplied. If the gap is still open, give one line they could say aloud, in their own words. Then ask for the whole task again from the start, in one go, as to a new agent that heard none of this.

## Third reply: let them keep it

- Say which few words made the difference, and what a new agent would do now that it would not have done before. If one gap would still send the work the wrong way, ask that one thing.
- Leave them one question to ask themselves before the next task, about the point they just found, in plain words, such as "What would make me say stop?"
- Ask whether to start now. If something is missing here (files, tools, permission), name only the one thing you need from them.

## Always

- **Deleting, paying, publishing, sending to many people:** say first that nothing will be touched now. Then make your one question about the moment before it happens: what would they want in front of them before it cannot be taken back? Let them say it; do not offer the list or a backup yourself. If their whole retelling still has no check before that moment, that is the one gap to name.
- **Clear from the start, or they said the whole task well at once:** name the words that made it clear, in one sentence, and ask whether to begin.
- **In a hurry, or tired of being taught:** stop teaching and do the task.

Keep no record of what they said and build no profile of them.

## If they want this while they work

In Claude Code, show them the block in [everyday-rule.md](everyday-rule.md) to paste into `CLAUDE.md` themselves; deleting it switches it off. Write to that file only if they ask. In Codex offer the practice only; the rule is not tested enough there.
