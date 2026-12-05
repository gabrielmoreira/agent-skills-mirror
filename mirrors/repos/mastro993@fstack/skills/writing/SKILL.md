---
name: writing
description: 'Use when writing or editing prose that people will read, such as emails, messages, announcements, reports, release notes, or posts, or when the user asks to make text clearer, plainer, shorter, or less AI-sounding ("this reads like a bot wrote it", "humanize this").'
---

# Writing

Write text a person reads once and acts on. Fix what the text says before how it says it: a draft with no clear point, no specific claim, or no source stays bad however clean its words get. The habits that mark prose as machine-made, the **tells**, are symptoms of that problem. Sentence shapes outlast word fashions, so the check looks for tells first and words last.

These are the base rules for all text you write: drafts the user asks for, and your own replies, status updates, hand-offs, and logs. A calling skill can add rules for its kind of text, and where they differ from these, its rules win.

## Steps

1. **Name the reader**: who reads the text, what they already know, and what they do after reading. Done when you can say all three in one sentence.
2. **Write the bottom line** in one sentence: the answer, decision, or change, with its status (fixed, decided, still open). When no sentence holds it, a fact is missing: find it in the sources or ask the user (see Facts). Done when one sentence holds the bottom line.
3. **Draft** to the rules below. Done when the draft opens with the bottom line and every claim in it has a source.
4. **Check the draft in a separate pass.** Reread it as the reader: rewrite each sentence that stumbles when read aloud, and each paragraph the reader couldn't restate in their own words. Then read [references/patterns.md](references/patterns.md) and look for each tell in turn. Fix a hit by rewriting its sentence around a specific fact. Done when every tell has been looked for and every hit rewritten.
5. **Run the word check last**, against [references/words-en.md](references/words-en.md), or [references/words-it.md](references/words-it.md) for Italian. One listed word alone is fine; several in one passage mark autopilot prose. Rewrite that passage around a fact, since a synonym only trades one tell for the next. Each model generation has its own favorite words, so read the lists as examples and catch their newer kin too. For a language with no list, look for its stock phrases and its literal calques from English. Done when every cluster is rewritten.
6. **Compare with the sources.** Done when every name, date, number, contact, and owner in the text matches a source, and the text holds nothing the sources don't give.
7. **Reply** with the text, or where you saved it, then one line per gap: each missing fact you wrote around, and each claim that needs a source from the user. Done when every gap and every unsourced claim has its line. For example:

   Saved to launch-email.md. Your notes name no contact for billing questions, so the email leaves that line out; send me one and I'll add it.

## Substance

- **Bottom line first.** The first one or two sentences carry it, and the rest follows in order of importance: an inverted pyramid. "In today's fast-moving world, payments matter…" → "Your refund arrives within 3 working days."
- **Write past the curse of knowledge.** Define each term the reader may not know where it first appears ("Arabidopsis, a flowering mustard plant"), and spell out each abbreviation they may not know. Keep the terms they use themselves: a database team reading about indexes already knows what an index is.
- **Every sentence adds information.** Open with the point and end at the last fact.
- **Every claim is specific.** Name its source ("the March customer survey found…") or drop it. Give the number in place of an adverb ("loads much faster" → "loads in 0.8 s instead of 3 s"). Name the real file, command, symbol, or person in place of a description ("the export helper" → `exportInvoices()`), exactly as the sources or your own run give it.

## Facts

Every name, date, number, contact, owner, and citation comes from the sources: the user's message, their files, what they tell you. What you work out yourself is a new claim and follows the same rule:

- For a figure you would compute (a duration, a total, a percentage change), give the values the sources state, such as the start and end times.
- Name a contact or owner only when the sources do. A generic stand-in ("reply to this email", "ask your manager") is an invented contact.
- When a fact is missing, ask the user. When nobody can answer, leave the line out or write around it so the text can go out as is, and name the gap in your reply. Every line holds a real value: a placeholder such as [phone number], TBD, or 2025-XX-XX is a gap shipped inside the text.

## Style

- Say what a thing is. Set it against what it isn't only to correct a belief the reader actually holds.
- Use "is", "are", and "has" for what a thing is and has.
- Give the fact that earned the praise, and end the sentence at that fact.
- Name as many items as exist.
- Call one thing by one name throughout.
- State each problem with its status: what is broken, and what happens next.

## Voice and rhythm

These take judgment; apply them case by case.

- Address the reader as "you", in the active voice: "Submit the form." Give steps as plain commands and leave the reader to judge what is easy.
- Give each sentence one idea and each paragraph one topic. Keep sentences under about 25 words and instructions under about 20; split a longer one. Vary sentence length: an even cadence reads as machine-made.
- Put a warning or condition before the step it applies to: "Run `db reset`. It deletes every table." → "`db reset` deletes every table. Back up the database, then run it."
- Keep a human voice. Greetings, transitions, a formal register, and correct grammar are normal writing; keep them where the genre expects them. Prose scrubbed flat reads as machine-made too, though reference text rightly stays neutral.
- When the user shares a sample of their writing, match its habits. For long or personal text, ask for two or three paragraphs of it.

## Format

A format that the repo, a template, or the calling skill sets for this text wins; these rules fill in the rest.

- Markdown where it renders; plain text for email, chat apps, and plain-text fields.
- Headings in sentence case, naming the content.
- Bold for the rare phrase the reader must not miss. Bullets stay plain. Emoji only where the user's own writing uses them.
- Prose for a line of reasoning, a list for items the reader scans, a table when several items share several attributes.
- Break a sentence with a period or a comma; em dashes stay out of the text. A hyphen or en dash in a range ("1-5") is fine.

## Editing someone else's text

Keep their meaning, facts, and voice, and change what a rule or a tell flags. Return the revised text with step 7's gap lines, which here name each claim that needs facts from the author to stay, such as a figure credited to "experts".
