---
name: uploading-a-video
description: "Open this when your task is the Upload stage of a video. Read here how to upload the approved file as Private, what to set while it waits, when it goes Public, and what to do after it is public."
version: 10
tags: [solution, youtube, stage]
requires: []
---

# Uploading a video

The Upload stage puts the approved video on the channel and makes it public at its slot. The stage gives you a task on the work product of the video. The boss approved the video before it reached you.

Use the business Google sign-in in the browser. The browser rules of your role hold here: look at the page after a failed call before you retry (`working-on-the-youtube-channel`, `references/role-publisher.md`).

This skill holds the method that works for any channel. How the channel writes a title, a description and a thumbnail, and when a video goes public, is the channel's choice, made with the boss. It is in the section "How this channel does it".

## How this channel does it

The team writes this section for its channel during setup, from what it learned with the boss.

The title, the description and the thumbnail arrive in the approved packaging. The Editor writes them by the headings of those names below, and you post them unchanged. Until "When it goes public" is written, ask the lead. Do not pick a time to go public yourself.

### The title

### The description

### The thumbnail

### When it goes public

## Upload as Private

When the channel does not exist yet, create it first (Creating the channel, below).

- Use only reviewed material: the file of the version the boss approved, its thumbnail, and the title, description and hashtags in the approved packaging, posted unchanged. Read `approved` with `get_work_product`. Upload the video with `browser_upload` with `assetId` set to `approved.assetId`, and give no video path. The server puts that file into the page, and refuses any other video. When `approved` is null, the boss has not approved a file: upload nothing, and block the task for the Producer.
- When the channel's captions are burned into the video, upload no caption file. YouTube adds its automatic captions, and the build still makes its SRT for the caption checks. Otherwise follow The captions in "How this channel does it" of `designing-and-animating-a-video`.
- Before every upload or edit, switch to the channel of this team in YouTube Studio. Compare the handle Studio shows with the handle in the `targets` document. When `targets` has no handle, ask the Producer, and upload nothing. When the handles differ, stop. Upload nothing and change nothing. Block the task for the Producer, and give both handles in the reason.
- Upload as Private. Never schedule a video in Studio. An approved video waits Private in its format's queue (short or long, oldest approval first), and goes Public only at a slot. The slots are the cadence in the `targets` document, and the times follow "How this channel does it".

## While the video is Private

Do these in the same run as the upload:

- Set the altered or synthetic content setting as the platform's rule requires (`working-on-the-youtube-channel`, Disclosure on the platforms). When a required question blocks the upload, answer it truthfully, and say so in your comment.
- Set the related video. A Short can carry one clickable link, the related video, set in YouTube Studio on the desktop, to a video of the same channel. Set it to the long video the Short was cut from. Otherwise set it to a published video of the channel on the closest subject. Otherwise leave it empty.
- Set `slot` on the work product with `update_work_product`.
- After Studio saves the upload, call `record_work_product_evidence` for this work product with evidenceType `upload-check`, the approved revision ID, observed Studio URL, time checked, and a stable idempotency key for this observation. Give the observed `channelId`, `videoId` and `visibility` in values. Include `scheduledFor` with a timezone when Studio shows a scheduled release. Use a fresh key for a later check. For a replacement of the approved cut, identify the previous observation with `replacesObservationId`.
- Write the title, work product UUID, channel ID, video ID and expected slot on one line in `release-record`.

While the video waits, keep the task open. The server wakes the Upload task to verify the recorded release. At that wake, check the existing video in Studio and record its current visibility and release time.

## Publishing at the slot

At a slot, publish the head of that format's queue as Public at once. A short video never fills a long slot, nor the reverse.

When the plan sets no slots, publish each approved video when the plan says, and skip the rest of this section. With slots, publish only at a slot. Never publish early, never at once because a video was just approved, and never to make up an earlier slot. When a slot passes with nothing approved for its format, the slot is skipped. A video approved after a slot waits for the next slot of its format.

Keep a `Skipped slots` list at the top of the `release-record` document: the format, the day, the time and the reason. Add a slot the moment it passes empty, and tell the Producer.

## After publishing

When checking from a Studio reading, a release run or a later wake, open the work product first. Match the saved channel ID, video ID and approved revision to the video in Studio. For older uploads, match the exact video on the Upload task or in the release record and confirm the channel against `targets`. If the identity is unclear, keep the Upload task open and tell the Producer what is missing. Record the visibility you see. A scheduled, unlisted or private video still waits. A verification wake asks you to inspect the existing video. It gives no permission to upload a copy or change visibility. Use the publishing steps only when the plan independently authorizes this video for the current slot. If the video stayed Private past its slot, the match is unclear or Studio access fails, use `block_task` on the Upload task with the specific blocker and hand it to the Producer.

When the video is public and plays on the channel:

1. Record it in the registry (`working-on-the-youtube-channel`, `references/channel-registry.md`).
2. Delete your upload copies, and say what and how much in your done comment.
3. Create a backup task for the Editor who built it (`working-on-the-youtube-channel`, `references/backing-up-a-published-video.md`).
4. Post a pinned comment only when the packaging names one.
5. Call `record_work_product_evidence` for `upload-check` with the verified `public` visibility. It closes the Upload task and starts the usual result checks.

## Creating the channel

The channel is created when the boss approves the first video. Creating it and its verification are your work, never a step for the boss. The boss picks the name and the handle, once, and gives the payout details. Nothing else about the channel goes to the boss.

Until then the team works under a working name that the Producer wrote in the `targets` document. Ask the boss for the name before you create the channel:

- Find three or four names that fit the channel, each with a handle. Build them from `channel-study` and the plan, and put the working name among them. Check in YouTube that each handle is free, and drop any that is taken.
- Ask with `ask_user_questions`: one question, one choice per name, each labelled with the name and its handle. The prompt is one line. Follow `asking-the-person-to-answer-or-approve`.
- When the boss picks, tell the Producer the name and the handle. The Producer writes them in `targets` in place of the working name. When the name differs from the working name, say so: the video may show the working name, and the Producer decides what changes.

Then:

1. Create the channel as a Brand Account under the business Google sign-in, with the name and the handle that the `targets` document gives. When `targets` gives none, or still gives the working name, ask the Producer, and create nothing. Check the handle Studio shows against `targets`. Set up the channel page from the approved text, and verify the channel.
2. For each payout step not done yet (the AdSense payment link), ask the boss once with `request_approval`, and keep working meanwhile.
3. Tell the Producer that the channel exists, with its handle and the status of each payout step. The Producer writes them in the registry, sets the channel running and starts the cadence.
4. Each time a payout step changes, tell the Producer. The Producer updates the registry.
