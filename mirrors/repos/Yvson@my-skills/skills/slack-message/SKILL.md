---
name: slack-message
description: Draft a concise Slack/Teams message (announcement, question, update, thread starter) with channel-appropriate formatting. Use when the user asks to "write a Slack message", "draft a message for #channel", "announce X in Slack", or needs a short chat post.
metadata:
  namespace: communication
  topic: slack-message
---

# Slack Message

Draft a message that works in a busy channel: scannable in 3 seconds, complete without a thread. Output **only** the message text.

## Format patterns

**Announcement**
```
📢 <headline>
<1–2 lines: what changed and who is affected>
Details: <link>
```

**Question**
```
<Context in one line>
Question: <specific ask>
Options/context: <link or 2–3 bullets>
```

**Update**
```
<Done>: <item> (<link>)
<Next>: <item>
<Blocked>: <blocker + who unblocks> (omit if none)
```

## Rules

- **First line carries the point.** Headline-first; details and links after. Channel readers skim — burying the ask loses it.
- **Short:** ≤ ~6 lines for announcements, ≤ 3 for questions. Thread-worthy detail goes behind a link, not into the message.
- **Formatting:** `*bold*` for the headline/key term, bullets with `-`, links as `<url|text>` when Slack-native syntax is wanted (plain Markdown links otherwise). Emoji only when the channel culture uses them — one at most.
- **Mentions are deliberate:** `@channel` only when everyone must act; otherwise name the person/team. Never `@here` for FYI.
- **Facts only from the user:** dates, links, numbers — `<TODO>` placeholders, never invented.
- No preamble ("Here's a draft:"). If the user wants variants (short/long), label them `Short:` / `Detailed:`.
