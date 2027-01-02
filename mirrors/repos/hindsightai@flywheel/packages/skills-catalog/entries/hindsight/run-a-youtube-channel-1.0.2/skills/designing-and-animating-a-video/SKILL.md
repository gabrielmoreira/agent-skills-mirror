---
name: designing-and-animating-a-video
description: "Open this when your task is the Build stage of a video: you design, animate, add sound to, review or sign off a video that code draws. Read here the formats, the steps from brief to handoff, the steps of the stage, and the reference files on looks, motion and sound."
version: 17
tags: [solution, youtube, build]
---

# Motion design

This skill teaches how to make a video whose every frame code draws. It says what to put on screen, how it moves, how scenes change, how it sounds, and how to check it. It holds for every look and every format. The channel's own identity (its mascot, palette, type, caption style and sound palette) is in the section "How this channel does it" below.

This skill holds the method that works for any channel. The look, the voice, the pace, the captions and the sound are the channel's choice, made with the boss. They are in the section "How this channel does it".

## How this channel does it

The team writes this section for its channel during setup, from what it learned with the boss.

Until this section is written, ask the lead. Do not pick a look yourself. When this section and the lists in this file, the look files (`styles.md` and the `looks-*.md` files), `motion-and-camera.md` or `sound-and-music.md` disagree, this section wins. It may point to a look in those files.

### The look

### The voice

### The pace

### The captions

### The sound

## The Build stage

The Editor builds the video in the Build stage. The Reviewer reviews each draft and the final there, and the Producer signs off the final. Each of them opens the file of its part first: `building-the-video.md` for the Editor, `reviewing-the-build.md` for the Reviewer and the Producer.

## The engine

The video engine is on this machine. `$VIDEO_ENGINE` names its folder. Its commands and the media tools (`qc`, `imagegen`, `pixel-art`, `clip`, `export`, `ad-breaks`, `flywheel-say`) are on your PATH.

- `$VIDEO_ENGINE/README.md` lists the commands, the project format and the canvas kit.
- `$VIDEO_ENGINE/AGENT_GUIDE.md` covers how to use the engine and its known faults.
- `$VIDEO_ENGINE/../review/checklist.md` holds the judgment checks.
- `$VIDEO_ENGINE/examples/mantis-shrimp` is a finished short video with its storyboard. Study it for technique: a state function per character, one camera per set, events on cues, the sound cues. Never copy its art.

Build from `$VIDEO_ENGINE/build.sh`. Never copy the engine into a project folder. A copy keeps old faults, and `build.sh` warns when it runs from one. The two example channels in `$VIDEO_ENGINE/examples/channels.json` are for the examples and the tests. They are never this channel.

You cannot watch or listen. Each "look" step in this skill is a still, a contact sheet or a `qc` check. Each "hear" step is a measurement. Say in each handoff what the boss must still listen to.

## The reference files

The reference files are in the folder of this `SKILL.md`. Your prompt gives the path of this file. Open one reference file at a time from that folder with your file tool, when the job in front of you needs it.

Use `get_skill` only when your prompt gives no file for this skill. Give the slug of this skill and, in `path`, the path of the one file that you need. With no `path`, `get_skill` gives the text of this `SKILL.md`, and the path and the size of each other file.

| File | Read it for |
|---|---|
| `styles.md` | Choosing a look: how to choose, the rules that hold for every look, which looks suit which subject, and which file has each look |
| `looks-cartoon.md`, `looks-hand-drawn.md`, `looks-print-and-paper.md`, `looks-pixel-art.md`, `looks-with-depth.md`, `looks-type-and-graphic.md` | Building one look. About 25 looks in six families. Each look has its kit pieces and a tour scene to render. `styles.md` says which file has which look |
| `motion-and-camera.md` | Easing, springs, anticipation, squash, idle motion, the camera, parallax, framing for each aspect ratio, and pace |
| `transitions.md` | Changing scenes with no crossfade: covered switches, scans, irises, whips, match cuts, shape handoffs |
| `characters-and-gags.md` | Rigs, faces and expressions, the job of a mascot, visual jokes and their timing |
| `sound-and-music.md` | Sound effects on motion, the video's own score on its beats, the mix, and what the boss must hear |
| `building-the-video.md` | The Editor's task in the Build stage: the build, the renders, the drafts and the final, the self-checks and the handover |
| `reviewing-the-build.md` | The Reviewer's review of a draft or a final, its decision, and the Producer's sign-off |
| `review-and-checks.md` | The measurements, the critique and the handoff note |

## What every good video has

1. A subject that acts. Something happens to someone on every beat. A labelled diagram that sits still is not a beat.
2. The subject does something at frame 0, in its final look. No blank frame, title card, logo sting or fade in. The first action lands within about 0.6 seconds.
3. One focal point at a time, large in the frame. The eye never searches.
4. The picture shows what the voice says, on the word that says it. Every change lands on a spoken word or a beat of the music: `[[cue]]` in the script, `cue()` in the scene.
5. A world larger than the frame, and a camera that moves through it. Push in on the detail the narration names. Pull back to show scale.
6. Scenes change behind something: a wipe, an iris, a whip pan, a big push, one shape that becomes the next. Never by crossfade.
7. Motion with weight. Eases and springs chosen for each mass, anticipation before big moves, a settle after them, and idle life (blinks, bobbing, particles) so the frame is never frozen.
8. Hand-made material for the look: tapered strokes, fills with grain or halftone, paper. No default glows, gradient orbs or glassmorphism.
9. A sound for every visible event, and music written for this video. The music follows the story, and stops or hits on the big moments.
10. Measured and critiqued before the handoff (`review-and-checks.md`).

Restraint matters as much as motion. Let a payoff hold for half a second. Keep line boil (redrawn wobble) for the hero lines only. When everything wiggles, viewers call it stressful. One accent colour carries meaning. Do not spend it on decoration.

## Every video draws its own art

Each video draws its own backgrounds, sets, props and characters for its subject, in the project folder (`<project>/scenes/*.js`). Never copy a scene, a background or an illustration from an earlier video, from an example, or from a reference repository.

The channel shares its identity on purpose: the mascot rig, the logo and handle, the palette, the type, the caption style and the sound palette. "How this channel does it" lists them. A series whose brief says it shares a set may use that set again. Kit code (strokes, springs, cameras, transitions) is a tool every video uses.

Draw the channel's name and @handle with `channelName()` and `channelHandle()` from the kit. They read `channel.json` (`working-on-the-youtube-channel`, `references/channel-file.md`). Never type them in as text.

## Formats

Short and long videos use one engine and one set of rules: the same looks, kit, transitions, effects, mix and checks. `FORMAT` in `script.py` sets only the values in `$VIDEO_ENGINE/engine/formats.json`: the frame shapes, the length band, the caption layout, the loudness target, the music loop, the beat and hook pauses, the pace limits, the hold limit, the cold viewer's opening and chapters. Read that file for the numbers. This skill does not repeat them. A technique learned on one format becomes the default for both.

What the frame and the length ask of the picture:

| Kind | Frame | What changes |
|---|---|---|
| Short | 9:16 | Fill the tall frame with one large subject. The first word by 0.25 seconds. The last frame runs into the first |
| Long | 16:9 | Chapters. Each has its own set, or a clear move inside one world. It opens on a signpost of its question and ends on a recap picture. Something new at the channel's pace, for minutes. Diagrams can be wider and denser. Type can be smaller |
| Product or app | 16:9 or 9:16 | 15 to 60 seconds, often music only. One real interface or object per scene, moves on springs, shapes that hand off from scene to scene, close-ups on the one detail that matters. Real data only. Never repeat the voice as text on screen |
| Kinetic type | any | Words land on their spoken times with weight (slam, rise, pop). One accent word per line. Type is the subject, so give it a camera and a set |
| Square cut | 1:1, 1080x1080 | Frame it again. Do not shrink it. Move the camera keys, not the art |

Lay out with fractions of `W` and `H`, and with `pick(landscape, portrait)`, so one project renders several shapes. Check stills of every shape you deliver.

## Workflow

1. Brief. Read the one thing the viewer must understand, the format, "How this channel does it", and the approved script with its beats and visual cues.
2. Take the look from "How this channel does it". When that section leaves the look to each video, choose one (`styles.md`, then the file of the look). Write its rules down: the palette and what each colour means, the line, the texture, the type, the camera and the motion.
3. Storyboard before any code. For each beat, write the time range, what the subject does (an action, not a picture), the narration, the camera, the transition into the next beat, and the sounds. The count of beats follows the planned length and the channel's pace. Five or six beats in 35 to 45 seconds is one common choice. Put `[[cue]]` marks in `script.py` on the words that start events.
4. Style frames. Draw each set and each character. Render stills with `node $VIDEO_ENGINE/engine/render.js <project> --stills <t1,t2>`. Look at them full size and zoomed (`qc zoom`). Fix the look before you animate.
5. The hardest moments first: transitions, impacts and close-ups. Then fill in the rest, beat by beat.
6. A silent draft (`$VIDEO_ENGINE/build.sh <project> --no-voice`), then the narrated build. Cues move with the real voice, so check the stills at the cue times again after the narration.
7. Measure and critique (`review-and-checks.md`). Fix the three worst problems, and do it again. Do at least two rounds before the handoff. The Reviewer runs its own.
8. Hand off the final files, the contact sheets, the measurements, and the list of what the boss must still judge (listening, taste).

Work beat by beat. Post a progress comment with `report_progress` after each beat, and keep `<project>/handoff.md` current. A run that stops can then go on from where it stopped.
