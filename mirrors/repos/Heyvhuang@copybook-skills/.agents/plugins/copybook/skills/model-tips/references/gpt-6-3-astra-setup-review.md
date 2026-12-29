# Setup review by OpenAI's GPT-6.3 Astra guide

Your prompts, rules and API calls predate GPT-6.3 Astra: find broad style rules and old Pro or Ultrafast configs, a diff for each.

## Steps

1. Copy the prompt.
2. Send it to Codex in your project.
3. You get: Your lines quoted beside the guide's, the smallest fix for each as a diff, nothing changed yet.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Read https://developers.openai.com/api/docs/guides/latest-model and review my AGENTS.md, skills, prompts and OpenAI API calls against it. Flag:
1. Broad formatting, coding style or frontend design rules the guide says to try removing.
2. Configs still using Pro or Ultrafast mode.
3. Rules that stop you midway for confirmation, or tasks with no way to verify the result.
4. Audio transcription or frame extraction scripts your native audio and video could replace.

For each, quote my line and the guide's line, and give the smallest fix as a diff. List safety and permission changes separately. Show me first. Don't change anything yet.
```

## Background

OpenAI's official guide to GPT-6.3 Astra is out ([OpenAI's announcement](https://openai.com/index/introducing-gpt-6-3-astra/)). You can ask Astra to read it and update your prompts, rules and API calls for the new model.

Pro mode and Ultrafast mode are gone, so old configs set to them need a change. The guide also says to try removing broad rules on formatting, coding style and frontend design, one at a time. Native audio and video: Astra can watch and listen to what it builds, like an animation or a screen recording, and refine it.

If /model doesn't show it, run `codex update`. Start with `codex -c web_search=live` and send this.

## Source

From [Copybook](https://copybook.page/t/review-your-setup-with-openais-gpt-6-3-astra-guide): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2131467351472365956) on 11 Dec 2026, 1.8K saves as of 18 Dec 2026. For Codex.
