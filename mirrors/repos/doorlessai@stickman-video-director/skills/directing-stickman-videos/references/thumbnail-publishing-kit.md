# Optional Thumbnail & Publishing Kit

One optional finishing step shared by A · Model Engine and B · Code Engine. Use the conversation language for guidance and the user's chosen publishing language for the deliverables; if none is given, use the video's narration language.

## When to offer and when to stop

- After the user confirms the final video is satisfactory, offer the optional thumbnail and publishing pack once, mentioning free choice of cover art and layout. Do not equate script/proposal approval, A prompt handoff, B sample approval or a successful render with final-video approval. For externally edited A videos, accept the user's confirmation; do not claim to have inspected an unseen cut.
- If the user already requests the kit, that is the opt-in; do not ask the same question again. If they decline, defer or say they are done, acknowledge and stop. Do not repeat the offer on resume. Reopen it only when the user asks or for a new video.
- An explicit early request can use the approved script. Label the result a draft: final timestamps, final-cut content matches and media-rights checks remain pending where evidence is absent. Do not require a finished video just to write titles or design a cover.
- An opt-in authorizes this finishing task, not an undisclosed paid call, a subscription, or publishing/uploading to an account. Check the actual image tool, reference-image support and cost before generation; explain missing access or new cost and obtain the required approval. Do not re-ask decisions already settled.

## Project credit and star invitation

Both are optional, apply to A and B alike, and never block or delay delivery.

- **One star invitation.** You may invite the user to star the project only after they explicitly approve the final video and the conversation is naturally ending. Skip the invitation if the user is still reviewing, asks to continue or revise the work, or starts another task. Skip it during production, when resuming work, after a complaint, or while a problem with the video remains unresolved. If appropriate, use one short sentence in the conversation language with the link `https://github.com/doorlessai/stickman-video-director`. Invite at most once per conversation. Record `star_invitation: shown` in the existing project checkpoint after sending it. Skip the invitation if you cannot tell whether one was already sent. Do not write to global user settings.
- **Never star for the user.** Do not star, watch, fork or follow the repository through the GitHub CLI, API, a browser or any other tool unless the user explicitly asks you to. A positive reaction is not a request.
- **Optional credit line.** When delivering item 3, you may suggest a project credit under a separate “Optional project credit” label after the copy-ready description. Keep it outside the description and its copy block so the user can choose whether to add it. Suggested wording: `🎬 Made with Stickman Video Director: https://github.com/doorlessai/stickman-video-director`. Translate the wording into the publishing language where natural. Keep the credit out of the video, captions, thumbnail, titles and pinned comment. Omit it if the user declines it or asks for a clean description, and respect that choice for the same video.

## Reuse the video's approved design

Use the existing brief, script, audience, topic/conflict, selected A/B style, palette, character anchors and approved images. Read the selected style reference when needed; do not ask the user to describe everything again. If the video is from another conversation and the design/content is unavailable, ask together for the minimal script/summary and representative frame/reference needed to match it.

When matching the video, preserve the actual character drawing grammar, costume and period/scene design. Match lettering to the selected visual language, not one generic font or stick figure across all styles. Choose one true story conflict, clear silhouette and focal point, strong contrast and mobile-readable composition. Do not promise CTR or invent a dramatic event the video does not contain. A video's no-visible-text rule applies to its video prompts, not this separate cover: a short, accurate headline is the default. Thumbnail changes do not revise the approved video, narration or captions.

## Pick the layout and art separately

Use the [20 template cards](thumbnail-templates.json) for any thumbnail request, including a standalone cover or prompt. Do not start video production to browse or design a cover. In the one optional offer mention that users can keep the video's art or choose any other cover style. If they want a menu, show the [numbered overview](../assets/thumbnail-templates/all.jpg) and offer the [offline picker](../assets/thumbnail-templates/index.html). A choice in chat is sufficient. Translate guidance and names to the chat language. If images cannot be displayed, list the IDs and names in order. Never charge, upload or start generation for browsing or prompts.

- **Video** — keep the actual project and its `video_style`, story, cast identity, clothing and audience. No video, voice or caption changes. No need to pick a video style for a standalone cover.
- **Layout** — accept any `template` from T01–T20 by ID, name, description or pointed-to example. Use that card's slots, layout, copy strategy and factual check. The hand-drawn travel title is T08, the aligned error/correction split is T15 and the brass magnifier is T16. If delegated, pick the strongest real question using `fit`. For recommendations show a few distinct previews with reasons. Respect an explicit choice.
- **Cover art** — `cover_style` defaults to the original film for layout-only requests. “Use the example's look” chooses its `example_style`. Any explicit A1–A10 or B1–B10 cover style overrides both. “按这张做 / use this exact look” includes the sample's art and lettering. A cover style alone does not force its demo layout. Preserve an earlier choice on revisions. Clarify only actual ambiguity. If no video art exists, use the selected sample’s art by default.
- In the picker, **Use layout only** keeps the film’s art, **Use layout and example art** adopts the example’s art, and the cover selector can choose any other style. Both gallery and README entries start with layout only. Honor the final explicit setting. Keep the title and both story facts when changing styles.
- Example — “视频是 B8。只给封面用 T05 构图和 B7 像素画风，人物和剧情沿用原片。” Use B8 characters and an unexpected real duty from their story, drawn in B7 pixels. Keep the B8 video intact. The T05 sample’s samurai and scroll are not story facts.
- T13 uses a physically plausible blind spot. T15 aligns one subject across an error and its correction. T19 contrasts a plan with evidence of actual elapsed time. T20 holds a single viewpoint across two moments. For a verified day-to-night wait, keep daylight and night clearly distinct and put one verified time on each side. Do not copy the example times.

## Turn the story into an image prompt

1. Take two true details from the brief or accepted script to fill the layout slots. Use real actions, causes, amounts and durations. Adapt unsupported comparisons or ask only for a missing fact. No invented price, danger, result, event or deadline. Keep the core question unresolved if appropriate.
2. By default give **every cover a short, intriguing headline** in the publishing language, including silent videos. For silent work infer the language from the supplied script or intended audience. Respect explicit copy or a request for no text. Use the chosen card's `copy` rule, emphasize the most informative word, and complement the video title. Render the exact wording once. Never translate or reuse sample slogans by default. Localize lettering for the script, including CJK glyphs.
3. Read the [prompt library](thumbnail-prompts.md) by ID or use the offline helper below. From the layout card use `prompt` with both brackets filled. From the card whose `example_style` equals the **cover** style, use only `art` and `lettering`. For text-free work use `wordless_layout` where available and omit all type. The expandable examples document the selected designs. T03 is a reconstruction. Never send their locked demo content as a new story prompt.
4. Inspect the corresponding local previews. Base character identity on the actual project references. Use the cover's visual guide for medium and type, keeping the film's palette when matching. Express the layout in words when styles differ. Keep demo subjects out of identity references. Do not import an example host, rocket, watch, game HUD or other detail unless in the story. If another service would receive inputs, respect upload and spending approvals. Keep one clear subject and one point of attention. A prompt-only request stops with the adapted prompt. For an image request, run the approved image tool and inspect the result.
5. Record the three choices, filled story details, exact copy and references with the existing publishing checkpoint. A thumbnail-only request returns the requested cover. Provide the full five-item kit only when requested.

### Offline prompt helper

Run from the Skill folder, or give the installed script's absolute path. The [helper](../scripts/thumbnail-prompt.mjs) needs Node only, with no uploads, writes, billing or generation. Omit it when reading cards directly. Paths in its JSON are relative to this Skill.

```sh
node scripts/thumbnail-prompt.mjs --list
node scripts/thumbnail-prompt.mjs --video B8 --template T16 --cover A8 --first "A sealed letter" --second "A broken crest in the wax" --headline "WHO OPENED IT?"
```

`--cover video` follows the original. `--cover example` uses the selected sample's art. A specific code chooses independent cover art. Supply `--language` for a draft hook or `--no-text` for an explicit text-free request. Resolve `pending`, including the exact wording, before generating. Keep the lower right free for the duration badge. Review the spelling, hierarchy, style, action and contact at full size and at 160 px. Repair only the affected scope.

## Check the idea at feed size

Design around one question this particular audience would ask. Write down what viewers see first and what the title adds. An action can stop just before impact, a comparison can change a single visible feature, and a mystery can leave one lit clue. For a visual gag, try one punchy exclamation unless the user wants a wordless cover. A lesson may need its subject named, a host can show a visible correction, and a time series can label the stages. Do not impose one word count on every layout.

At 160 px, glance at the result with the title hidden. Can you still tell what is moving, changing, missing or in conflict? For a text-led lesson, check the key term and its visual evidence together. Then pair it with the title. Keep the outcome open when appropriate and deliver on the question in the actual video. Enlarge the relevant action, remove competing detail or reduce copy if it is hard to read. If asked for alternatives, vary the story question or composition before trying cosmetic variations. Keep the default of one finished cover.

## Deliver all five items

1. **Thumbnail image**: unless the user requests a different target, generate one landscape 16:9 PNG/JPEG, targeting 1280×720 or a supported 16:9 size. Use the approved reference images with the generation tool when supported. With a suitable available tool and required approvals, generate, inspect and return the image itself; do not stop at a prompt or tell the user to paste it elsewhere. Check anatomy, style/character match, lettering, contrast and cropping at mobile size. Repair only the affected image when authorized. If no usable tool exists, explain that the image is blocked, complete the text items, and ask for a compatible connection only if needed; supply a prompt only if the user requests one. Never label a prompt or an existing demo as a newly generated image. Honor text-only requests without starting generation.
2. **Five title variants**: offer five distinct, accurate titles covering search intent, curiosity and broad appeal—optionally drawing varied psychological angles from the built-in [30 YouTube title frameworks](youtube-title-formats.md). Avoid unsupported numbers, monetization guarantees and promises of virality. Keep the chosen publishing language consistent.
3. **Description and SEO**: provide a paste-ready topic summary, relevant tags and a description draft. Include timestamps/chapters only when supported by the final cut, aligned captions or a verified timeline that matches it; omit them or mark them pending otherwise, never estimate them from a script. Follow the target platform's actual chapter constraints when applicable; do not force chapters into a short video. Include only verified links/credits, not invented channel URLs. Keep any [optional project credit](#project-credit-and-star-invitation) outside the paste-ready description.
4. **Pinned comment**: give one relevant question inviting genuine discussion without fabricating controversy or promising algorithmic retention.
5. **Pre-publish checklist**: report mobile readability/safe zones and contrast using the actual thumbnail; script/title/cover fidelity; final timestamp accuracy; and known image/music/SFX licenses or outstanding rights evidence. Mark each item checked, pending or not applicable. No image or final cut means those visual/content checks are pending, not passed. Content-ID and platform monetization eligibility cannot be certified by this checklist; flag unverified rights, do not claim guaranteed clearance.

## Delivery and resuming

When file access exists, save the cover and a `publishing/metadata.md` containing titles, description, tags, comment and checklist inside the user's current project, outside the installed Skill. Link the actual image/file and show usable text; never require a filesystem merely to give text outputs in a normal chat. Preserve valid video/audio files. This is an assistant-and-tools workflow, not a new renderer CLI command or a bundled image service.

In an existing project checkpoint, record `publishing_kit` with offer status (offered/accepted/declined/deferred), publishing language, style/reference identities, actual image tool/job IDs, completed artifact paths and pending checks. Use scoped fingerprints where available: a script/title change need not regenerate unchanged art; a cover revision never rerenders the film. If a job's outcome is unknown, inspect the job and saved artifact before retrying. Do not create a second state system in a plain conversation.

Summarize the real result: image generated or blocked/text-only, five titles, description/tags, one comment, and checklist with unresolved items. Delivery is not automatic publication. A missing image tool must not prevent delivery of the approved video or the completed text pack; offer no new unrelated work.
