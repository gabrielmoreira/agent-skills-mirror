---
name: inspecting-a-video-before-it-goes-out
description: "Open this when you must inspect a still or a video before it goes out. Read here how to use `qc`, the checklist, how to report a defect with its region or time, and how to decide."
version: 9
tags: [solution, youtube, review]
---

# Visual review

This skill is for every visual (SVG, PNG, logo, avatar, banner, thumbnail, style frame, still) and every video. The maker runs these checks before it marks its task done. The Reviewer runs them again before it decides. A look at the whole image at 1x misses broken joins and leftover guides, so these checks are not optional.

You cannot watch a video or listen to it. You review it with measurements, stills and contact sheets, as this skill says. A review that says "watched it" without a command and its result is not a review.

`asking-for-and-doing-a-review` says how a review stage works. This skill says what to check and what the decision holds. The review of a cut is a step inside the build stage, not a stage of its own. `working-on-the-youtube-channel`, `references/stages-of-a-video.md`, says how its tasks pass between the Editor, the Reviewer and the Producer.

## The 3x rule

Before a visual is marked done or approved, look at it:

1. at 1x, whole;
2. at 3x, every tile (`qc zoom`), because a viewed image larger than about 1500 px is shrunk before you see it;
3. at the smallest size it is shown: a thumbnail at 320x180 and 168x95, an avatar at 98 and 48 px in a circle.

Run `qc lint` on every SVG, and look at each finding's region at 3x. A finding is a place to look, not a verdict. Fix it, or say in your comment why it is meant. Your done comment or your decision lists what you checked: the lint findings and what you did with each, the tiles you viewed, the sizes, the contrast ratios.

## Tools

`qc` is on your PATH. Output files go next to the input unless `--out` names a folder. Put them in your own folder, not in the project's `out/`. To view a PNG, open it with your file reading tool.

| Command | What it gives you |
|---|---|
| `qc render art.svg` | `art@1x.png` and `art@3x.png` (rsvg-convert, the renderer the exports use) |
| `qc render avatar.svg --width 98,48 --circle` | the sizes a platform shows, cropped to a circle |
| `qc zoom art.svg` | the 3x render in tiles of 1200 px, each with its 1x region |
| `qc zoom art.svg --region x,y,w,h` | one region at 3x (`--scale 6` for more) |
| `qc grid draft.png --step 50` | a coordinate grid over an image, to measure or name a spot |
| `qc lint art.svg` | strokes that stop short of a join, cross it and stick out, or poke out of a shape; guides, notes, hidden or off-canvas elements, embedded rasters, too many stroke widths, missing fonts |
| `qc contrast <colour> <colour>` | the WCAG ratio; `--image x.png 10,20 40,50` samples pixels |
| `qc sheet video.mp4 --count 12` | a contact sheet with timestamps (`--every 2`, `--times`, `--cue` with `--timeline`) |
| `qc frames video.mp4 --cue NAME --timeline build/timeline.json` | every frame 0.3 s either side of a cue (`--at 12.4`) |
| `qc transcribe video.mp4 --expect build/timeline.json` | local speech to text (Whisper small.en), the word error rate and each difference with its time |
| `qc captions video.mp4 --srt out/x.srt` | each caption's timing against the spoken words, the reading speed, text differences |
| `qc loudness out/video.mp4` | integrated LUFS, loudness range and true peak against the format's targets (read from the build's timeline; `--format` sets it) |
| `qc pace build/timeline.json` | the narration pace, every beat gap and sentence gap, against `writing-and-reviewing-a-video-script` (Pace and pauses) and the format's limits. A run of the Build stage does not hold that skill: read it with `get_skill` and its slug |
| `qc seams build/timeline.json` | narration joins a listener hears as cuts: drop-outs, digital silence, hard edges, scraps, level jumps between takes |
| `qc joins video.mp4 --timeline build/timeline.json` | picture cuts that land on the next word instead of in the pause |
| `qc holds video.mp4 --timeline build/timeline.json` | one picture on screen too long, pans and zooms included |
| `qc realmedia video.mp4 --timeline build/timeline.json` | the real photos and footage per chapter, and the claim-risk time |
| `qc layout build/layout.json` | text that overlaps, sits in the caption band or the frame's safe margins, or is cropped, per frame (the engine writes the file) |
| `qc coldview video.mp4` | Gemini as a viewer who knows nothing: a summary, where it got lost, the payoff, scores. It needs `GEMINI_API_KEY` |

`$VIDEO_ENGINE/../qc/README.md` says what each check measures and when it fails.

## The checklist

The judgment checks are in the review checklist, `$VIDEO_ENGINE/../review/checklist.md`: vector hygiene, composition and spacing, positions and layers, legibility at real sizes, contrast, platform sizes and safe areas, motion and timing, captions and audio, looking at a video, the critique, and the long-form review. Go through every part that applies to the work.

The checklist's last sections hold the checks of the two example channels. They show how a channel's own checks read. They are not this channel's checks. This channel's own checks are the lines of the section "How this channel does it" in the skill of each stage: `writing-and-reviewing-a-video-script` for the script, `designing-and-animating-a-video` for the build, and `uploading-a-video` for the title, the description and the thumbnail. Each line there is a check. A review task of the Build stage holds the Build skill. Read the script and upload skills with `get_skill` and their slugs.

When the same defect gets past the checks on two or more videos, say so in your decision. Ask first whether a measurement could catch it. When one could, write a `Suggestion:` comment that names the check and the videos (`writing-down-a-suggestion`). When only judgment can catch it, ask the team lead to add the check to "How this channel does it" in the skill of the stage where the defect was made.

## Reporting a defect

Name each defect with its region or its time, so the maker can find it. A still: the element, what is wrong, by how much, and the region as `x,y,w,h` with the `qc zoom --region` command. A video: the time range to the tenth of a second, the element, what is wrong, and the result you want. Ask for the fix, not a new design.

## Review rounds on drafts

The Editor hands in a draft for each round: `out/<name>-draft.mp4`. The engine renders it at half resolution with DRAFT on every frame.

- On a draft, judge the story, the timing, the pace, the layout, the motion, the sound and the captions.
- Fine text, thin lines, small details and the sharpness of photos and footage show only on the final. Judge them there.
- When a draft has no open defect, ask for the final: `move_work_product` to the stage the work product is in, with the note "Final render". The owner of that stage gets it as a new task. Then mark your review task done. The Editor renders the final, runs the self-checks on it, and gives you a new review task.
- The final then gets a short check. The build's `final:` line says the final came from the same script, scenes and narration as the draft you passed. A warning there means you review what changed. The Editor's numbers are from the final. The DRAFT label is gone. The fine text and the small details are right on frames at full size.
- Never approve a `-draft.mp4`.

## The decision

Every review ends in a decision, in the same run. `asking-for-and-doing-a-review` says how to record it.

- Approve when no defect a viewer would notice at phone size is open, every measurement meets its target or has a stated reason, and the cold viewer reached the payoff. List the smaller problems as notes in the resolution.
- Send it back when one of the three worst problems is a defect a viewer would notice, or a measurement misses its target with no stated reason. Hand it back with `move_work_product` to the stage the work product is in. The note lists each change as a sentence the maker can act on, with its region or its time and the check that shows it. Write the task of the maker in `task`: a title, and what the maker does this time. The owner of that stage gets that task. The send-back closes your task.
- A defect that only a new script can fix goes back to the script stage with `move_work_product`, with the reason.
- Ask for changes only when the item is worth the fix. Spend each round on defects a viewer would notice.
- A missing self-check is not a defect. Run the checks yourself, because they are commands.
- One round per defect. When the same defect is still open after the maker's revision, send it back once more. Then tell the team lead in a comment on the work product's task: name each open defect, its time or region, and the check that shows it. Ask for a clearer plan or a simpler shot for the next pass.
- When a voice, a look or a style keeps failing for a reason its rules cannot fix, on two builds, say so in the decision. Tell the team lead, and name the two builds.
- The decision is the record. Make it complete: what you checked, the outcome, each reason, each required change, and, when you approve after a revision, what fixed it.

Your job is to find what is wrong and name it. Whether a video is worth publishing is the team lead's decision.
