# /teach: strategic programming on your project

Spend tokens learning what AI can't replace: 3 questions about your codebase, then MISSION.md, a curriculum and lessons on it.

## Steps

1. Copy the install command, then the prompt.
2. Run the command in your project, then paste the prompt into Claude Code.
3. You get: Three questions about your codebase, then MISSION.md and a curriculum built on your actual project.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word. When there are several, use the ones step 2 names, in its order; if that is not clear, ask.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Install the teach skill

```bash
npx skills add mattpocock/skills --skill teach
```

## Prompt

```text
/teach me how to be a great strategic programmer. ai is eating tactical, on-the-ground programming. i want the strategic skills, planning, qa, codebase design, the ones that used to take people from junior to senior. in this era they're table stakes.
```

## Background

Fable 5 tokens are expensive. My $200 Max plan weekly limit was gone in a day and a half. But spend them on what AI can't replace and it's worth every token.

Install mattpocock's teach skill from [mattpocock/skills](https://github.com/mattpocock/skills).

Then paste this:

It asks three questions about your real codebase first, then writes MISSION.md and a curriculum, and teaches against your actual project.

## Source

From [Copybook](https://copybook.page/t/learn-strategic-programming-with-the-teach-skill): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2065188795469709501) on 11 Jun 2026, 326 saves as of 22 Jul 2026. For Claude Code.
