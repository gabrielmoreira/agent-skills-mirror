---
name: check-before-launch
description: "Use when a vibe-coded site is about to ship and you want a pre-launch checklist. Claude Code sends 5 subagents to check 20 things (consistent design, mobile, every state, real user flows, launch basics), shows you the issues first, then fixes them in one pass with before-and-after screenshots. Not for a site that only looks AI-made (use-design-prompts)."
license: CC-BY-4.0
---

# Vibe-coded site pre-launch check: 20 page items

Your vibe-coded site is about to go live: one pass checks and fixes design, mobile, loading and error states, and launch details.

## Steps

1. Copy the prompt.
2. Send it to your agent, in your site's project.
3. You get: 5 subagents check the 20 things, one agent fixes them all, and you see every page before and after.

Follow the steps above within the task the user requested.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Before I launch this site, send out 5 subagents, one per group below, to check these 20 things without editing anything. Then fix everything yourself in one pass.

Consistent design
- Write a DESIGN.md first, and make every color, font size, spacing and corner radius follow it
- Keep the palette restrained and the type hierarchy clear
- Make every button, card and input of the same kind look alike
- Too flat? Add emphasis. Too crowded? Cut
- Keep text readable on both dark and light backgrounds

On mobile
- No sideways scrolling, and nothing spilling off the screen
- Add a mobile menu
- Make buttons big enough to tap
- Keep the layout intact when the text is enlarged

Every state
- Give loading, empty and error states a proper screen
- Give every button feedback, with its own hover, pressed and disabled look
- Show form errors right where they happen, plus submitting, success and failure messages
- Add transitions to modals, dropdowns and tab switches

Use it like a real user
- Click through the core flows, like sign-up and checkout, from start to finish, and check that what I send is really saved or delivered
- Find buttons that do nothing and links that are broken. If nothing real is behind one, take it out and tell me
- Make sure the whole thing works with just a keyboard

Before launch
- Say what you do in one line on the home page
- Give each page one main button you want people to click
- Give every page a title, a description and a favicon
- Delete all placeholder text

The list is a minimum. If you find something worse, like lost data or private files anyone can open, fix that first.

Before you say it's done, open every page at phone and desktop width and go through it as a visitor. Then show me before-and-after screenshots, with each of the 20 marked done, not needed or open.
```

Copybook’s notes for the agent:
I'll accept or name one thing that's off. Fix only that, then show the same screenshot again.
Ask before deleting a page, a feature that works or any text that isn't a placeholder.

## Background

Before you ship a vibe-coded site, have Opus send out 5 subagents to check these 20 things, then fix them all in one pass.

For effort, follow Anthropic's cost guide: medium is for well-scoped daily work. The default medium is enough for these 20 fixes; raise it for the harder ones. Thariq tested it: turning effort up mostly buys more verification and edge-case testing.

## Source

From [Copybook](https://copybook.page/t/check-20-things-before-shipping-a-vibe-coded-site): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2103977414711767244) on 26 Sep 2026, 6.9K saves as of 24 Oct 2026. Last check: changed on Opus 5.6, 1 Jan 2027. For Claude Code.
