---
name: writing-and-reviewing-a-video-script
description: "Open this when your task is the Script stage of a video: you write the narration of a video or review a script. Read here the steps of the stage, how this channel shapes, opens and ends a video, how to write for the ear and a synthetic voice, and how to review line by line."
version: 13
tags: [solution, youtube, writing]
---

# Writing a video script

A viewer hears the narration once, at speed. The viewer did not choose the video and cannot read it again. Write for the ear and for a cold viewer. Think of a person who half watches on a bus with the sound on.

This skill holds the method that works for any channel. How a video is shaped, how it opens and how it ends is the channel's choice, made with the boss. It is in the section "How this channel does it".

The reference file `references/shapes-of-a-video.md` is in the folder of this `SKILL.md`. It describes the shapes, openings, turns and endings a script can use, and when each one fits. Your prompt gives the path of this file. Open the reference file from that folder with your file tool when you need it. Use `get_skill` only when your prompt gives no file for this skill. Give the slug of this skill and, in `path`, the path of the one file that you need.

## How this channel does it

The team writes this section for its channel during setup, from what it learned with the boss.

Until this section is written, ask the lead. Do not pick a shape yourself. When this section and `references/shapes-of-a-video.md` disagree, this section wins.

### The shape

### The opening

### The ending

### The words the channel uses and never uses

### The length

### The humour

## The Script stage

The Editor writes the script in the Script stage, and the Producer reviews it before anybody builds, because a problem found after the build costs a full render.

### The Editor's task

1. Read the brief in the deliverable (`read_deliverable`), the Researcher's `fact-sheet` document on the fact sheet task (`get_work_product` names the task), "How this channel does it", and the plan.
2. Write the script by this skill: the shape, the opening and the ending from "How this channel does it", the planned length, one question with at most two ideas (one question per chapter in a long video), beats with visual cues, a blank line at each beat break, and a source for every fact. Check your own facts. Every claim in the narration and the packaging must be in the fact sheet, and say no more than it does, hedges included. Find a source for anything else, or cut it.
3. Write the packaging by `working-on-the-youtube-channel`, `references/packaging.md`. A short video: the title, the alternates you considered, the choice in one line, the description with its `Sources:` line, and the hashtags. A long video: the upload text (the description with sources and chapters, the tags), and the moments that work as Shorts when the plan calls for them.
4. Run the flow check (Flow: bridge every jump). List your results in your done comment.
5. Write the script and the packaging into the deliverable with `write_deliverable`. Set `hook`, `story-format` and the planned `duration-seconds` with `update_work_product` (`working-on-the-youtube-channel`, `references/choices-of-a-video.md`).
6. Reuse the open Producer script review for this video. If none exists, create the Producer's review task on the work product, then mark your task done (`working-on-the-youtube-channel`, `references/stages-of-a-video.md`, Script).

### The Producer's review

When revised wording needs approval, replace the pending request in the same conversation. Name the exact script revision. Link the approved revision in the handoff to Build.

Your review task on each script comes before any build. Check:

- the story and its opening against your brief;
- the shape, the opening and the ending against "How this channel does it";
- every claim in the narration and the packaging against the Researcher's `fact-sheet` (a claim it does not support is a defect);
- the packaging, against "How this channel does it" of `uploading-a-video` (`working-on-the-youtube-channel`, `references/packaging.md`);
- for a long video, the flow of the whole video.

Review line by line (Reviewing a script, at the end of this skill). Decide by `asking-for-and-doing-a-review`. To approve, mark your task done. To ask for changes, create a task for the Editor on the work product with the list, then mark your task done (`working-on-the-youtube-channel`, `references/stages-of-a-video.md`, Script). One round of changes, then approve or use `stop_work_product` with the reason for dropping the video.

## Narration is creative writing

The house style rules of this organization apply to how this skill is written, and to your comments, tasks and documents. They do not apply to the narration. In the narration, voice, rhythm, wit and clarity come first. These are tools of narration, and you may use each one:

- a question that the next line answers;
- a list of three that breaks on the third item;
- a fragment of two to five words, for punch;
- a key word said again, on purpose.

The channel's humour comes from The humour in "How this channel does it". Its narrator is under The voice, and its mascot under The look, in the same section of `designing-and-animating-a-video`. Read that skill with `get_skill` and its slug. Where those sections and the rest of this skill differ, follow the sections.

## The test for every line

After each sentence, ask what a viewer would answer to "what just happened?". The line fails when the answer needs a word the viewer was not given. It also fails when it points at "that", "it" or "they" and the viewer does not know what those are. Fix those lines first. They cost more viewers than a weak joke.

## Scope: one question, at most two ideas

A short video answers one question with at most two ideas. Pick the ideas that answer it. Cut the rest, even true and interesting facts. A script that tries to explain five features of a thing in 45 seconds explains none of them.

A long video gets one question per chapter.

## Write for a viewer from the feed

Write for a viewer who found the video in the feed. Nobody searched for the subject. They were scrolling and the video started. Assume they never heard of the thing, the place, the event or the usual explanation.

- The opening names the subject by its everyday name, so a viewer who only hears the audio knows what the video is about.
- Set the subject up before you explain it. A stranger needs to know what this is before the how makes sense.
- Never lean on outside knowledge. "You've probably heard", "the famous one", "as everyone knows", and a named effect the viewer was never told about all fail. When a common belief is the turn, state the belief in full first.
- A name, a date or a place comes with what it is, in the same sentence.

Write the narration by speaking it.

- Draft it the way you would tell a friend across a table, out loud, in the first words that come. Then tidy it. Do not draft in headline fragments and add the joins later.
- Context comes before punch. Before a number, a name or a surprising claim, one sentence says what it is and why we care. An opening phrase that sets up a contest must say what the contest is.
- Every beat answers a question the beat before it raised, in a sentence the viewer could repeat to a friend.
- Do not tease the answer before the viewer knows the question.

## The middle: build it on changes

- Explain what changes, not a tour of the parts: something holds, something stores energy, something lets go, and something happens as a result. Bring in each part when it acts.
- Give each step a signpost ("First", "Then", "Now", "So") and its cause ("so", "because", "that's why").
- One idea per beat. A beat is one or two sentences and one picture that changes. When you cannot write the visual cue for a beat, the beat is too abstract.
- At most one new noun per sentence, with an everyday handle in the same sentence. Technical words go on the labels, not in the voice. Do not narrate what only a picture can show.
- Name a thing once and use the same word each time. Say the noun again instead of "it" when two things are in play.
- Count out loud. When the script claims two hits or three tricks, name each one as it arrives.
- The voice gives the cause. The picture shows where the part is and how it changes. A viewer who looks away must still follow the narration.
- A short question that the next sentence answers is a tool. Use it to carry a change of topic. Use one or two in a short video. Cut a question with no answer.

### Flow: bridge every jump

A script can be accurate and still sound stiff when it states facts in fragments with nothing between them. Test it: read it aloud once, as a viewer who knows nothing.

- Bring in a thing before you use it as a known thing. Say what it is the first time, in the same sentence. Then name it.
- Each beat opens with a signpost or a reason that links it to the beat before ("So", "Then", "But", "That's why"). The opening line is the only exception. A beat that opens cold is a jump.
- Do not put more than two fragments in a row. One short line after a big fact is a tool. Four in a row is a list of claims. After a fragment, give a full sentence that says why.
- Give every claim its "why" in a few words, even a claim the viewer might accept. When the why does not fit, cut the claim.
- Count the words for the joining sentences first: about a fifth of the words of a short video. Fit the facts around them. When the facts do not fit, cut a fact, not a bridge.

## Sentences for the ear

- Subject first, an active verb, one idea. Mix the lengths. Most sentences have 8 to 18 words. A line of two to five words after a big fact lets it land. A script of nearly all short sentences sounds choppy and drops the links between ideas. Two "and"s in one sentence is too long.
- Put the new word last, where the voice puts its stress.
- Use contractions and spoken joins ("You see,", "So").
- Never announce a turn, a twist or a surprise. Say it. A line that promises one and gives none loses the viewer.
- A comparison says both of its halves in the same sentence. A line that stops at "bigger" leaves the viewer asking "than what?".
- Read every line aloud at speed. When you run out of breath or stumble, split the line.

## Numbers

Use one or two numbers in a short video. Round them. Use the units of the audience, with the other unit on a screen label. Give each number a picture or a comparison that makes it human sized.

A number that is not surprising alone needs its partner to become surprising: the time it takes, the place it happens, the size it acts on. The exact figure goes on the screen, not in the voice.

## Writing for a synthetic voice

A synthetic voice reads every line. The engine's local voice reads at no cost. A paid voice reads when the organization has one (`working-on-the-youtube-channel`, Narration).

- Write numbers and units as they are spoken. No symbols, slashes, brackets, dashes, semicolons or all caps. Voices read them in ways nobody can predict.
- Periods and commas set the pace. A question mark raises the pitch. Text with too few stops sounds rushed.
- Check what the voice will read before you narrate: `python3 $VIDEO_ENGINE/engine/voice.py <project> --check`. It writes the numbers out and lists each "likely" misreading. Respell each one in `SPOKEN` in `script.py`. The captions keep the written form.
- Avoid tongue twisters and words that read two ways (lead, read, live).

## Pace and pauses

This is the one place that sets the narration pace. Other skills point here.

- Pace: measure it. Count the spoken words a second in the channel's best videos and in 3 popular videos of the same format. Count from the first spoken word to the last, with the pauses included. Write the measured range under The length in "How this channel does it", and the measurement behind it in the `channel-study` document. The range is a start. No number in it is a limit that a plain line must fit.
- The story sets the length. Write the story in plain words first. Then divide the spoken words by the pace to get the length. When the length falls outside the brief's band, cut a beat or write the new length and its reason in `short-facts.txt`. Never swap plain words for jargon to fit a length.
- Leave air. Each beat is its own scene in `script.py`. The engine puts the format's pause at every beat break and after the hook line: about 0.5 and 0.3 seconds in a short video. `formats.json` in the engine holds the numbers for each format. `BEAT_PAUSE` and `HOOK_PAUSE` in `script.py` override them. Mark the beat breaks in the script with a blank line.
- Never change the speed of the voice, slower or faster, to fit a length or a pace limit. When the narration runs too fast, let the video run longer, or cut a beat. Keep the words that make each line plain.
- `qc pace <project>/build/timeline.json` measures the pace, every beat gap and the sentence gaps on the build. It fails on a miss against the format's limits.

Why: narration at about 3 words a second, read with no pause, sounded rushed. The joins and the context got lost, and the audio filled the whole length. A fixed cap on the pace then made the scripts drop plain words for jargon. So the measured videos set the pace, and the story sets the length. These numbers are a first setting. The team changes them when the numbers of the videos made at this pace say so (`learning-from-results`).

## Humour

- The humour in "How this channel does it" says how much humour the channel uses. The team tests that choice like any other.
- Put a joke right after the fact it comments on. Never put information the viewer needs inside a joke. Never explain a joke.
- These sources work: understatement; a deadpan verdict; a thing that acts like a person; the narrator noticing the absurd thing the viewer already thinks; a list of three whose third item breaks the pattern; a callback to a line from the first third.
- When the channel has a mascot, the narrator and the mascot share the work. The line sets the joke up, and the mascot's face lands it. Write the reaction into the visual cue.
- No pun that needs a second read. A nod to a film, a game or a brand follows the rules on brands and real people in `starting-and-ending-a-task`.

## Hedging that sounds natural

- State solid facts flat. When a claim is shaky, first ask whether the script needs it. When it does not, cut it. Do not spend a sentence on its caveat.
- When the claim stays, hedge once, at the doubtful word, in a few spoken words: "up to", "about", "sometimes", "may", "seems to", "as far as we know". Or name who says it. Never put "research indicates" on every line, and never stack two hedges.
- An observed maximum is a maximum: say "up to".
- An analogy explains one relationship. Make sure the animation does not turn its simple picture into false anatomy or false physics.

## Endings

The channel's ending is in "How this channel does it". Write the ending in the script header.

No outro, no call to action, no "thanks for watching". A viewer leaves at the first line that is not the story.

## The script file

The script stage writes the script into the work product's deliverable with `write_deliverable`. The Editor also keeps a copy in the project folder as `recipe/script.md`. The file has four parts, in this order:

1. A title line with the working title.
2. A header line: the ending, the count of spoken words, and the length estimate at the planned pace.
3. A `Script` section with one numbered item per beat. Each item starts with the visual cue in square brackets: what the subject does, the camera, and the mascot's reaction. Then the narration of the beat. A blank line separates the beats.
4. A `Notes` section: why you made the key choices, which facts carry a hedge and why, and each source with a link or a full citation.

Only the narration counts as spoken words. A visual cue names an action the animator can time to a spoken word. It does not describe a still picture. Mark the cue word.

## Long videos

The same rules hold, scaled up. Say the key term at least twice in a chapter. The shape of a long video is the channel's choice too.

## Reviewing a script

This is for the agent that reviews a script: the Producer, or the Reviewer.

- Go line by line. For each line, check its accuracy against its source, whether a needed hedge is there and sounds spoken, and the logic of cause. Does each step follow from the step before? Does the payoff answer the question the opening raised? Does a later line contradict an earlier one?
- Give the source for every objection about a fact.
- Flag the opening lines and the joke lines. Do not rewrite them. Say what is wrong and why. The writer decides the fix. A note on precision that would flatten a good line is a note, not a blocker.
- Do the cold read. Read the narration alone, without the visual cues, as one paragraph with no beat numbers and no line breaks. Line breaks hide the jumps. Read it as a viewer with no context. Name the hardest line to follow, and why. Each "what is that?" is a term nobody defined, or a vague pointer. Each "wait, why?" is a missing reason.
- Do the flow check. It can block. Read the narration alone and list each of these:
  1. a thing named as known before the script brought it in;
  2. a beat, or a list item, that opens with no signpost and no reason;
  3. a setup that assumes the viewer already knows the subject, the event, the name or the common belief;
  4. a run of three or more fragments with no full sentence of explanation between them.
- Each item on that list is a defect. The writer fixes it and chooses how. "A cold viewer would have to guess what this is, or why it follows" is a reason to send the script back. A long sentence that a viewer can follow is only a note.
- Before the script is locked, the writer fixes the hardest line or answers for it.
