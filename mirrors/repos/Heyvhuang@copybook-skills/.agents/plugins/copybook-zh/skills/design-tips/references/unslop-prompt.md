# Unslop prompt for pages that look AI-made

[See the same page before and after this prompt](https://copybook.page/design)

Your page looks AI-made at first glance: the glows and emoji go, and it's rebuilt around one real thing your customers know.

## Steps

1. Copy the prompt, or the install command for the full skill.
2. In your project, send it to Claude Code.
3. You get: The page keeps its features and section order. The copy pass can rewrite headings and other text.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word. When there are several, use the ones step 2 names, in its order; if that is not clear, ask.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Take the AI look out of this page. Keep its features, facts and section order. Change the craft, and any words that could sit on another company's site.

1. Audit: save a copy of the page first. Then list every sign of AI slop and where it is, worst first. Look for purple gradients, glows, gradient text, emoji labels, "New ✨" badges, all-caps labels with wide letter spacing, animations that never stop, and uneven spacing.

2. Direction: think of three real things this product's customers know, such as a paper form, a tool, a place or a habit. Choose the one that would make the least sense on another company's page, and build the whole page out of it. Before you start, tell me in three lines: the thing, the one spot that gets rich color and detail while everything else stays quiet, and the one small detail only this product would have.

3. Passes: go through the whole page in this order: spacing, color, icons, copy, type, layout, details, visuals, motion.
- Spacing: everything on a 4px grid, things of the same kind the same size
- Color: one slightly tinted neutral scale, three text levels, one accent color. No hue gradients, glows or colored shadows
- Icons: swap emoji for one set of line icons, same size and stroke width
- Copy: no exclamation marks, no "Welcome back!" headings, no words like seamless or supercharge
- Motion: remove looping animations, transition-all and hover scale-ups

4. Check: swap in another company's product name. If the page still makes sense, it isn't distinctive enough yet, so push the real thing and the small detail further. Then open the page 1280 and 390 pixels wide, fix what is cut off or hard to read, and show me before and after, the signs you found, and any you left in and why.
```

## Install the full skill

```bash
npx skills add heydamir/unslop
```

## Background

If that's still not enough, install the full skill. It'll even make the before/after video for you:

## Source

From [Copybook](https://copybook.page/t/unslop-prompt-for-pages-that-look-ai-made): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2116515537496993856) on 31 Oct 2026, 238 saves as of 28 Nov 2026. Last check: works on Opus 5.6, 1 Jan 2027. For Claude Code.
