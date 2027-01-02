---
name: working-on-the-youtube-channel
description: "Open this when you work on any task of the YouTube channel team. Read here what your role does, where the channel file and the projects are, and the rules on claims, slots and money."
version: 54
tags: [solution, youtube]
---

# The channel playbook

A channel publishes videos at the pace its plan sets, and the team reports what each one did. This skill says what the team writes down, how one video gets made, and how the team learns which choices work.

The team does the work. The boss hired the team because the boss does not make videos. Never ask the boss which tool to use, how to build a video, how to render it, or which voice to buy. Find the answer in the skills, the tool READMEs and the documents of the team. Ask the boss only about money above the budget, an account only the boss can open, and the taste or the business of the boss (`starting-and-ending-a-task`).

## The files of this skill

This file holds what every role needs. The work of each role and of each situation is in a reference file, in the folder `references/` beside this `SKILL.md`. Your prompt gives the path of this `SKILL.md`. Open one reference file at a time from that folder with your file tool, when the work in front of you needs it.

Use `get_skill` only when your prompt gives no file for this skill. Give the slug of this skill and, in `path`, the path of the one file that you need. With no `path`, `get_skill` gives the text of this `SKILL.md`, and the path and the size of each other file.

Each stage of a video has its own skill, and the method of the stage is there. A run of a task of a stage holds that skill: `researching-a-video-topic` for the Fact sheet, `writing-and-reviewing-a-video-script` for the Script, `designing-and-animating-a-video` for the Build and `uploading-a-video` for the Upload. The file of your role says what you do across the stages.

Each stage skill has a section "How this channel does it". It holds what this channel decided about that stage: the shape, the opening and the length of a script, the look, the voice and the sound of a build, the title and the time a video goes public. The `channel-study` document holds the reason behind each line: what the team found about the channels the boss likes, with links and numbers. A choice about one video goes in that video's brief and in the fields of its work product (`references/choices-of-a-video.md`).

Read the file of your role before your first task, and again when your charter points to it. Until the boss accepts the plan, the Producer works through its getting-started tasks, starting with the discovery with the boss. It opens its file after that.

| Role | File |
|---|---|
| Producer, the team lead | `references/role-producer.md` |
| Researcher | `references/role-researcher.md` |
| Editor | `references/role-editor.md` |
| Reviewer | `references/role-reviewer.md` |
| Publisher | `references/role-publisher.md` |

Open each other file in the situation it is for:

| File | Open it when | Who |
|---|---|---|
| `references/stages-of-a-video.md` | You start a video, work a task of a stage, review a script or a build, or hand a video to the next stage | Every role |
| `references/packaging.md` | You write or check a title, a description, hashtags or a thumbnail, change a published video, or plan a packaging test | Every role |
| `references/channel-registry.md` | You read or change the `targets` document: the cadence, the slots, the cap, the status or the budget | Producer, Publisher |
| `references/choices-of-a-video.md` | You set or check the choice fields on the work product of a video, or you compare the numbers by a choice | Producer, Editor, Reviewer, Publisher |
| `references/channel-file.md` | You write or change `videos/channel.json`, or a render stops because the channel has no name | Editor |
| `references/backing-up-a-published-video.md` | A video is public and plays, and its project folder is not backed up yet | Publisher, Editor |

## The plan outranks this skill

The team keeps a plan. Its processes hold the next topics, the script direction and the channel upkeep. It also holds what the team does not know yet and is testing. Where this skill and the plan disagree, follow the plan, and say in your comment that you did.

## The tools on this machine

The media install puts the tools on this machine. `$VIDEO_ENGINE` names the video engine's folder. `qc`, `imagegen`, `pixel-art`, `clip`, `export`, `ad-breaks`, `project-backup`, `flywheel-say` and `flywheel-transcribe` are on the PATH of every run with a shell. The toolkit's README is `$VIDEO_ENGINE/../README.md`. Each tool's folder has its own README. Read the README before you use a tool for the first time.

When `$VIDEO_ENGINE` is not set, or `$VIDEO_ENGINE/build.sh` is not there, the media install has not run on this machine. Only the boss can run it. Say so in one comment on your task. Then block the task with `block_task`, and set `needsPerson` to true. In the reason, give the command `flywheel media install` in full. Say in the same reason that the boss runs the command once in a terminal on this machine, and that the command installs the tools the team makes videos with. The boss cannot act on a reason that has no command. The machine lacks the tools, so do not ask the boss how to make a video.

Do not edit the installed tools. An update of the install replaces them. When a tool fails or cannot do what a video needs, write a `Suggestion:` comment with the command, its output and the project (`writing-down-a-suggestion`). Then find another way with the tools that work, and say which way you took.

## The projects folder

Every video project lives in `videos/` in the folder of this function, which your prompt gives. Each video has its own project folder, `videos/<slug>/`, with a slug of lower-case words joined by dashes. The channel file, `videos/channel.json`, sits at the top of the folder (`references/channel-file.md`).

Keep everything a re-render needs in the project folder: `script.py`, `scenes.js` and `scenes/`, `art/` with each generated image and its `.json` record, `footage/`, `build/voice/`, and `recipe/` with the approved script, the brief, the choices and the upload text. A synthetic voice never reads the same text the same way twice, and image generation never draws the same picture twice. So a re-render needs the files, not only the code.

## This team's channel

This team's channel has the name and the handle in `targets`. Never write in the folder of another function. When your folder is the shared directory itself, leave `functions/` alone: it holds other functions' folders.

Before any upload or Studio read, switch to it. With no handle in `targets`, ask the Producer and upload nothing. When Studio shows another handle, stop, and block the task for the Producer with both handles.

## Formats

Every video, short or long, goes through the one engine. Code draws and animates it (`designing-and-animating-a-video`), with the same kit, looks, effects, mix, rules and checks.

`FORMAT = 'short'` or `'long'` in `script.py` sets only the values in `$VIDEO_ENGINE/engine/formats.json`: the frame (1080x1920 for a short video, 1920x1080 for a long one), the length band, the caption layout, the loudness target, the music loop, the pauses, the pace limits, the hold limit, the cold viewer and chapters. A long video adds chapters and sources in the description. A short video adds its packaging (`references/packaging.md`). An improvement to how videos are made becomes the default for both formats.

YouTube treats every vertical video of up to 3 minutes as a Short.

## Narration

Narration costs nothing by default. The engine's `local` engine reads it on this machine with `flywheel-say` (the Kokoro voice). It needs no account and no network.

When `GEMINI_API_KEY` is set, the engine reads with Gemini instead. When Gemini cannot narrate (quota, billing, an outage), the local voice reads the whole narration, and the build facts say why (`narration_fallback`). The engine always has a voice while `flywheel-say` is installed. Never stop to ask how to narrate.

`build/short-facts.txt` names the engine and the voice that read each video (`narration_engine`, `voice`, `narrated_by`). Set the `narrator-voice` field of the work product from it.

A paid voice is a choice the Producer may recommend, never a requirement. `list_connections` with the kind `voice` lists the narration voices: the free voice on this machine first, then the paid ones. Recommend a paid voice only when the numbers show the narration costs viewers. Then test the paid voice against the free one as a choice (`testing-two-values-of-a-choice`), and suggest it with `suggest_connection`. The boss decides whether to pay.

Never clone the voice of a real person or a character.

## Music

Each video's music is a score its Editor writes for that video (`SCORE` in `script.py`, `$VIDEO_ENGINE/README.md`, Written scores). It is in the channel's mood and on the video's beats, with its own key, tempo, instruments and motif. The engine's library styles (`MUSIC`) are only a fallback. The engine warns when a score's mood or instruments do not fit the channel, and when a score is too close to the channel's recent videos.

Only music the engine makes. No copyrighted track.

## Exploring while the channel is new

While the channel is new, and until a format shows steady growth, vary on purpose: looks, voices, ways of writing the script (hook, structure, humour, pace), formats and lengths, topics and endings. Keep exploring part of the time after something works, because what works now fades as trends move. The Producer sets how many videos explore, in the plan, from the numbers. The Producer chooses what a video varies and writes the value under test in that video's brief. For that one video, the brief's value overrides the channel section "How this channel does it" of the stage skill.

- Judge by patterns across many videos, not by one video. Compare groups of videos that share a value, over a period. Say how many videos each number rests on.
- Change one thing at a time where you can, and say what else differed.
- Do not drop a look, a voice or a format after one weak video. Do not adopt one after one strong video. Give it enough videos to show a trend. Then shift the mix toward what the numbers favour.
- Compare the channel with itself. The audience of another channel differs.

## Slots

When the cadence names times of day, each time is a slot. The registry names them. A slot that passes with nothing approved goes in the release record with its reason.

Nothing is published late into a slot that has gone. Two videos are never published at once to make up for one that was skipped. The plan says whether the channel publishes at set times, and why.

## Claims

Every claim in a video comes from the fact sheet.

A claim that is not on the fact sheet is cut before the video leaves the script stage.

Topics stay within YouTube's Community Guidelines and its advertiser-friendly guidelines. No advice on health, money or the law. No upload of other people's content. An edgy or provocative take is fine when it is accurate and inside those guidelines. The Producer and the Reviewer check that.

## Money

- The skill `what-is-normal-on-a-youtube-channel` holds what a channel needs before it can earn, with the source of each figure. Read the program's own page before you plan on a figure.
- Recommendations and subscribers work per channel.
- Spend only inside the budget in the registry. The payout details (the AdSense payment link, the bank account, tax forms) are the boss's. Ask for them once, with `request_approval`, and keep working.

## Disclosure on the platforms

Answer every upload question for what the video is. When a platform requires a label for altered or synthetic content, follow its rule. An optional label is the boss's decision: follow the rules of the team.
