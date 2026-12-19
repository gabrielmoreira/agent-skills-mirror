# Continuity across generated clips

For AI-generated video clips, follow [the execution/audio contract](execution-contract.md): required speech (including offscreen narration) and background music come from the video model. Never schedule TTS for these clips, or the standalone music service unless the user asked for generated music themselves ([video-sound.md](video-sound.md#generated-music)), and never ask the user to upload or record a voice. A voice the user uploads or names (a catalog voice, registered with their words) is the clips' native voice reference; actual user-uploaded music replaces only the music. A narration request, a catalog voice you picked, `--voice-asked`, an old music plan, or model imperfections do not create an exception. Non-AI footage retains its existing audio workflow; in mixed projects apply this rule only to the AI spans, and a narration of the other spans speaks with the clips' voice ([one voice for clips and narration](video-sound.md#one-voice-for-clips-and-narration)).

Read this before planning more than one generated clip in a shared scene, and again when repairing a visible seam. It applies to built-in models and user-provided API adapters on every Agent host.

## Plan the handoff before generation

Group continuous action into the fewest generations the model in use supports (on popost.ai the platform's default model, unless the user named another). Its maximum duration is a production limit. Select the editorial cut from the reference action and dialogue, reserving short handles within the requested duration for trimming. Do not add time or compress speech to fit a rigid split.

For each join, keep the handoff in the project’s production notes with the preceding and following material, intended cut type (continuous shot, motivated shot change, or reference scene change), source cut-out and cut-in positions once known, speaker turn and sound continuity. Record the actor's position, gaze, hand pose and action phase, prop ownership, product details, framing, camera axis, motion direction and lighting. Inspect the actual previous clip before selecting these values.

- Continuous shot. Use a verified video continuation capability when available. For a frame-constrained model, `continues` takes the previous generated clip as the source. Optional `continueAt` selects its reviewed source frame instead of its last frame. This uses the source clip's frame index, independently of the project FPS. Existing requests without it still continue from the last frame. Select a frame with the correct product and cast. Inspect several preceding frames to understand motion, then describe how that motion proceeds. A still alone cannot preserve velocity.
- Motivated shot change. Cut on an actual movement, glance, reveal or conversational turn. Match the action phase and screen direction, preserve camera axis and space, and select the new framing before generation. Use reference video or consecutive frames only when the selected provider supports them. Retain product and cast references within its limits.
- Reference scene change. Preserve the reference's motivated transition and the user's subject changes. Shared actors and products still retain their identity.

Clips of one scene made in separate calls that would have been filmed in one sitting share a sitting's picture: the look of each person and the place come from it, the pose and the framing from each clip's own description ([Look and place](video-performers.md#look-and-place-one-sitting)). A clip made from frames keeps what its frame shows instead.

A reference image constrains appearance. It does not enforce the first frame. Verify the selected API's actual frame/video/audio request fields and mode combinations. `POPOST_GEN_FRAMES=true` applies only to a verified exact-frame adapter. Frame mode currently excludes image, video and audio references. When the needed visual and voice constraints cannot coexist in that mode, use a supported multimodal route with an editorial action match, or report the capability gap. Do not silently discard voice references or change the provider/model.

`continues` dependencies run sequentially and use actual predecessor bytes. Preserve receipts, request keys and accepted clips. Reconcile a pending submission before any replacement request.

## Select the actual cut

Inspect the preceding tail and following opening at normal speed, then frame by frame. Find a pair with compatible action and sound. Trim start-up pauses and repeated motion with source `in` positions and project spans. Preserve complete requested words and native lip sync. For off-camera dialogue, a J-cut or L-cut can bridge a motivated shot change when the timeline supports the required audio placement. Keep ambience continuous, and compare speaker timbre, pace, room sound and loudness. Crossfade ambience only where it helps; overlapping different spoken syllables is a failure.

Small exposure or colour differences can be matched. A different pose, camera axis, location, product structure or repeated action needs a repaired generation or a different valid cut. Regenerate the affected material within repair authorization and retain the earlier accepted files.

A static product photograph is permitted when the brief or reference calls for a product insert. It requires its own entry and exit review. Do not insert one as the default way to cover a failed generated join. A dissolve, zoom or optical interpolation also needs a motivated use and review for ghosts or invented product detail.

## Review every actual boundary

Run `replication review` on the rendered artifact. It samples segment joins and image/video layer entry and exit boundaries, writes their `join-<frame>.jpg` sheets and audible `join-<frame>.mp4` previews, and creates a separate pending `join-<frame>` finding for each. Review the whole render for internal generated-shot cuts, and register each internal cut with `--join <output-frame>` before recording verdicts. A repeated `--join` accepts more boundaries.

```bash
popost video replication review project --artifact project/renders/final.mp4 --join 243
# Watch each audible join preview and the complete video, then record actual findings.
popost video replication review project --artifact project/renders/final.mp4 --passed join-243,join-450
popost video replication check project --artifact project/renders/final.mp4
```

At normal playback speed, check action progression, pose, gaze, camera direction, framing, spatial anchors, identity, garment structure, speech, lip sync and ambience. Different framing can be appropriate when the action motivates it. Similar-looking stills alone cannot establish continuity. Automated measurements identify candidates for inspection and never replace this verdict.

A mismatched clock must produce an actionable failure. Equal frame counts and less than a quarter-frame accumulated timing drift allow frame-index mapping despite small container-rate differences. Larger drift requires a current render or an explicit retiming implementation. A general visual pass cannot pass an independent join. Changed artifact bytes reset verdicts. Missing, failed or pending joins remain visible in acceptance status. Deliver an unfinished version as a draft with its actual gaps when a capability or authorized budget prevents repair.
