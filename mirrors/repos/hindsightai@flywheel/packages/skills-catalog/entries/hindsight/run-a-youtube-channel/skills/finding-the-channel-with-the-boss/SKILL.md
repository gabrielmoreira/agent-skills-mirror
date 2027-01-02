---
name: finding-the-channel-with-the-boss
description: "Open this when you lead the YouTube team and your task is the discovery with the boss, or a getting-started step that ends with the boss picking or approving something. Read here how to study the channels the boss likes before you ask, how to ask one or two questions at a time with a real example on every choice, when the discovery is done, and how to ask at a checkpoint."
version: 9
tags: [solution, youtube]
requires: []
---

# Finding the channel with the boss

The boss wants a channel. Most bosses do not know yet exactly which channel. The boss answers faster when the choices are in front of them. In the discovery you help the boss see it, a little at a time, and you write down what the two of you find.

The discovery comes first. Nobody writes the plan, hires or makes a video until the boss confirms the north star that comes out of it.

## Study before you ask

Start with what the boss already gave you. Read "What the boss told the team": the boss's own channel if there is one, the topic, what the boss wants from the channel, and the channels the boss likes.

Then study, before you ask anything.

- When the boss has a channel, study its videos and its numbers first.
- Study each channel the boss named. Then find a few more like them, and a few that cover the same subject in another way.
- When the boss named no subject or no channel, find a few candidates yourself: subjects with a growing audience, or channels that do well on the boss's subject. Bring them to the boss as choices, each with its evidence.
- On each channel, look at the most-viewed videos and the recent ones. Note what they are about, how they open, how they end, how long they are, how they look and sound, and which ones do far better than the rest of that channel.
- Check the subject against YouTube's Community Guidelines and its advertiser-friendly guidelines. A subject those guidelines limit earns less, or nothing.
- Check whether the team can make this kind of video with the tools on this machine (`working-on-the-youtube-channel`, The tools on this machine). Real footage needs sources whose licence allows it.
- YouTube may remove the other channels of a Google account when it ends one for severe or repeated breaches of its rules. Note whether the subject carries that risk.
- Note how the channel will earn. YouTube ads come through the YouTube Partner Program. Another program means another account on that platform. An agent creates that account, and only its payout details go to the boss.

Write what you find in the `channel-study` document as you go. Give each point its link and its numbers. Write what you saw and measured. Leave the section "What the boss said" for the boss's answers.

You do not have to finish the study before the first question. You are ready to ask when you can show the boss real examples that differ in a way that matters. Keep studying between questions.

## Work it out together, a little at a time

The boss works out what they want while you talk. An answer can surprise both of you. So do not plan all the questions at the start. Ask about the thing that matters most now. Read the answer. Then let it decide the next question.

Go from broad to narrow. The kind of channel comes before the details of one video. Who watches comes before how a video opens.

Wait for each answer before you ask the next question, because the next question depends on it. Keep studying while you wait.

When an answer seems to go against an earlier one, do not settle it for the boss. Show the two side by side in the next question and ask which one holds.

When the boss answers in a comment, or turns down every choice, the open question is settled or moot. Withdraw it with `withdraw_question` before you ask the next one (`asking-the-person-to-answer-or-approve`). One question on a subject is open at a time.

## Ask with examples

The boss answers faster when the examples are in front of them. So every question shows real things.

- Pick a few real videos, clips or stills that differ in the one way you are asking about. Keep them alike in the other ways, so the boss judges that one thing.
- Ask which one the boss likes. That pick settles the choice. Do not follow it with which one the boss likes least, or with why.
- Ask a question only when the answer changes what the team does, and you cannot decide it yourself from what you found. Before you ask, say to yourself which decision the answer settles. When no decision turns on it, do not ask.
- How a video is made is the team's work. Ask the boss about taste and the business, never about a choice the team makes for each video.
- Ask one or two questions at a time. Never send a list of questions.

## Every question has choices, and each choice carries its sample

Ask with `ask_user_questions`. Each call holds one or two questions. Each question has at least two choices. The boss can always pick "Something else" and type an answer, so no question needs to be open.

Put each sample on its choice, so the boss sees or plays it next to its label. Hand the file over first with `hand_over`, and give the id it returns as the choice's `artifactId`. When you have no file, hand over a clip or a screenshot of the video as the choice's file. When you can make neither, put the link in the question's prompt, one line per link, and say which choice it belongs to. A file that belongs to the whole question goes in `attachments`.

Label each choice by what makes it different. A channel's name alone tells the boss little.

## Keep each question short

The boss reads each question in a few seconds. The prompt holds one line on what you found, one line with your recommendation, and one line for each example link. Nothing else.

- Do not recap the research or the last answers in the prompt.
- Do not give view counts, lengths or the reasons for your recommendation. They live in `channel-study`, where the boss can read them.
- The server refuses a prompt over 400 characters.

## Tell the boss what you found

The boss should see the channel come together as you go. Write what the last answers showed, and what you changed because of them, in `channel-study`.

Record each answer in `channel-study`, under "What the boss said": the date, and the choice the boss picked or the words the boss typed. Quote only what the boss picked or typed.

## When the discovery is done

Stop asking when both of you know these four things:

- who the channel is for;
- what the boss wants from it;
- the kind of video it makes;
- the channels it should feel like, and what it takes from each one.

You know them when you could tell which of two new videos the boss would like better, and the boss has seen enough to agree. When one of the four is still a guess, ask about that one. When all four are clear, stop, even when more questions come to mind. The voice, the look and the first topics each have a step of their own later.

Then propose the north star from what you found (`writing-the-north-star`). The discovery ends when the boss confirms it. Ask everything the discovery needs before that. When the boss sends it back, the note says what you missed. Go back to that part, ask about it with examples, and propose again.

## The name and the handle

Nothing waits on the name until the first upload. Do not ask the boss for a name in the discovery or before the north star.

When the channel is new, pick a working name and a handle yourself once the four things above are clear. Build them from the discovery. Write them in the `targets` document, and mark the name as a working name. The team works under it. When the first video is ready to upload, the Publisher asks the boss for the name and the handle before creating the channel (`uploading-a-video`, Creating the channel). A channel the boss already has keeps its name.

## Asking at a checkpoint

Some later getting-started steps end with the boss. The step's task then has a Checkpoint line that names what to show and what to ask. A step whose task has no Checkpoint line is the team's own work: do it, and mark the task done. Do not ask the boss to approve it. Where there is a checkpoint, ask the way you asked in the discovery.

- Show the thing itself. A voice is a clip the boss can play. A look is a picture the boss can see. Do not describe what the boss could see.
- Put each sample on its choice, as above. A document goes in `attachments`.
- Mark the request as the step's checkpoint: set `checkpoint` to the step's key on `ask_user_questions` or `request_approval`. The step ends only when the boss answers that request.
- When the step asks several things, ask them one or two at a time, as in the discovery. Ask the earlier ones without `checkpoint`, and mark only the last request. The step ends with the answer to that one.
- Wait for the answer. Do not close the step before the boss answers. When the boss sends the request back, change what the note asks for, and ask again with `checkpoint` set.

## The section "How this channel does it"

After the plan, a step has you write the section "How this channel does it" of each stage skill, from the channel study and what the boss said. Open `references/writing-how-this-channel-does-it.md` beside this file when you write or change one of those sections.

These sections are how the team works. The boss does not approve them. When each stage skill has its section, mark the step's task done.

## Never

- Never ask a question that has no choices.
- Never send more than two questions in one call.
- Never ask the boss how to make, build or narrate a video. Ask only about what the boss wants to see and hear.
- Never write that the boss said something the boss did not pick or type.
