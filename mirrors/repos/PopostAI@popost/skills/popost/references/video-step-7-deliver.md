# Step 7. Render, compare, deliver

Step 7 of [making a video](video.md), whose rules for every step hold here; before it: [step 6, Build with the voice, and check](video-step-6-voice.md).

For a new replication, rendering reports `artifactReady: true`, `requirementsMet: null` until the exact output is
reviewed. Numeric similarity and a successful `compare` are measurements, not a fidelity pass. Follow
[strict replication review](video-replication.md): inspect the opening, active motion and resolved state of every
required event, not only 25/50/75% scene samples. Check real pair identity/stage, style/performer archetype, all
audible roles and duration. Keep `replication.plan.json` mapped to the compiled project. Then
`popost video replication review project --artifact final.mp4` binds the review to this very file and writes sheets of
the frames each finding needs (every event's lead-in, middle and resolved frame from the plan); open them, listen to
the video, give the verdicts with `replication review project --artifact final.mp4 --passed <names> --failed <names>`,
and run `popost video replication check project --reference reference.mp4 --artifact final.mp4`. After a new render
run `replication review` again: it binds the new file and sets every finding back to pending.
Only `qualityStatus: "accepted"` establishes a completed strict replication. Missing or failed requirements remain
pending/failed even when the file renders. An upstream failure is a checkpoint, not permission to substitute a
simpler visual medium. Ordinary comparison warnings still guide iteration; they are not all made fatal globally.

```bash
popost video render project --out final.mp4
popost video compare reference.mp4 final.mp4
```

`render` refuses a project that plays speaking AI clips whose speech is not measured (`unmeasured` names them): run
`popost video speech-check project` and render again (video-sound.md, "Did the clip say its lines"). A render to look
at before then takes `--draft`; it prints `deliverable: false`, and `compare` and `readback` say the same of it: never
deliver it. When nothing here can measure speech, `render` warns instead and prints `speechTiming: "asked-slots"`:
write in the delivery notes that the captions and the cuts follow the asked slots of those clips.

A video in which a clip speaks is then heard as a whole: `popost video speech-check project --final final.mp4`
(priced first; `readback` with a transcriber does the same) reports words said twice, lines missing or cut off and
words no line has, each with its second, segments and fix (video-sound.md, "Does the finished video say the script
once"). Its errors are fixed in the project and the video rendered again before anything else is reviewed.
Note that `speech-check` verifies spoken words (ASR) only, never speaker timbre or accent: whenever the project uses a
user-supplied voice reference (`voices.json`), listen to the rendered speech side by side with the user's reference
voice sample before marking `audio` as `passed`, and verify each speaker actually kept their timbre and accent rather
than reverting to a generic default voice.

**A re-make is as long as its reference.** `check`, `preflight` and `render` hold a project made from a reference
to the reference's length (without the end card or platform mark the template left out): more than 10% longer or
shorter is an error that names the shots adding or losing most, and `render` then prints `deliverable: false`. Fix
the shots it names: start a speaking clip where its first word is and end its shot after its last, so that no
silence before, between or after the lines is shown; shorten a line said longer than its beat. Only a length the
user asked for changes what the video is held to (`template fill … --length-seconds N --length-asked "<the user's
words>"`); a timing table, a mapping of the reference's clock or a note of yours does not. A video that cannot reach
the length is not delivered as finished: tell the user the length and why.

**The product check comes before any other review** when the user supplied a product
([video-product.md](video-product.md), "The product check"). None of `compare`, `replication check` or a valid
materials list looks at it. Build the sheet of the finished video at the opening, middle and end of every shot that
shows the product, open each sheet, and compare every frame with the user's picture (orange frame): shape,
proportions, size against the hand or body, printed text, colours, parts, count, use.

```bash
popost video product sheet project --file final.mp4 --product <id> --at <seconds>
popost video product review project --file final.mp4 --passed|--failed --note "<what was compared and found>"
popost video product check project --deliver --final final.mp4
```

`product check --deliver` must exit with 0: every clip the video uses that shows the product, and the video itself,
passed for the bytes as they are. A mismatch is a failed clip: make it again within the agreed repair allowance or
replace the shot with one composed from the real picture, render again and check again; it is never delivered with a
note. An agent that cannot look at pictures cannot pass this check: it records `--unseen`, tells the user so and
gives them the sheets; only the user's own verdict passes it then.

**Every sitting has a verdict.** The clips of each sitting were looked at side by side once they were made
([video-performers.md](video-performers.md), "Look and place: one sitting"); `preflight` refuses a used sitting
without a verdict for its files as they are, and `popost video sitting check project` shows how they stand. A failed
sitting that was not made again within the agreed repair allowance goes into the delivery notes, with what differs.

`compare` scores the whole video per dimension from 0 to 1 (1 is the same), then prints `shots` (each shot of the
reference against the matching part of yours), `motionAmount` (how much the picture moves in both videos; `less` and
`more` list the shots that move less than half or more than twice as much as the reference's, and its `note` says what
to do: fix them like a shot of `worst`), `paths` (each path measured in the reference against yours at the same moment:
`differs` names what is not alike, the reference's number first: the path angle, the size, the duration, the shape of
the edge; set the scene from the reference's numbers), `notRecovered` (what the reading of the reference did not
recover and what you added: it goes into the delivery notes) and `worst`: the shots that differ most, each with `by` (the dimension
that makes it so: `picture`, `colour`, `motion`, `text` or `transition`), its seconds in both videos and a `look` command; `stillShots` names every shot
of yours that stands still for more than 40% of its length while the reference shot moves throughout: each is in `worst` with a `problem`
(its `message` and its `fix`), and each is fixed (the scene re-written so that it moves to its last frame, `video-motion.md`), never only noted.
`repeatedFrames` names the shots of yours that move and show a frame twice at a steady interval (one in five: a 24 fps
clip on a 30 fps canvas): add `"resample": "interpolate"` to that footage's use, unless a person speaks in it
(`video-project.md`, "Frame rate of footage"), and never play a clip's frames in a scene. With a
text reader, run `popost video text final.mp4 --out final.text.json` first and add
`--reference-text ref/text.json --other-text final.text.json`: the shots are then compared on their text too. A round:

1. Run `compare`. For each entry of `worst`, run its `look` command and open the picture it writes
   (`review/shot-NN/at-01.jpg`, full size): A is yours, B the reference. Name what differs: layout, a size, a colour,
   how dense, when something moves.
   An entry with `by: "transition"` is the change into that shot (every change that is not a cut in the reference is
   scored on the curve of how much of the picture changes across it, its kind and how plain it is); its `look` shows 6 moments across the change. Fix it in the scene that draws it
   (`custom`, video-elements.md) or with the preset whose line in video-elements.md matches the reference's frames; open
   its look picture first.
2. Fix it: a scene (edit its HTML, run `popost video scene check project`), or the fill (edit fill.json, run step 6 again).
3. Render again; its `next` names the compare to run.

A round is finished when every shot of `worst` is fixed or written into the delivery notes with a reason that holds.
Only these hold: the source does not have it; a tool or material is missing, and the user was told; the user asked for
it. Never a reason: simplified, no time, the rounds are used up, close enough, the effect is complex. An effect, a
motion or a transition of the reference that your render lacks, or that is there but cannot be seen (a pale glyph on a
white page, a move too fast to read), is fixed, not noted. `compare` counts the rounds: `round` is how many states of
the project have been compared, this one included (rendering again without a change is the same state), and `next`
says what the round asks. Deliver only a render that was compared: one round is enough when it finds nothing to fix
(every worst shot looked at and holding a reason that holds); after a fix, render and compare again (`"round": 2`,
then 3), so every change is checked; at most three rounds. `stillWorst` names the shots that stayed among the worst
with a similar score since an earlier round: fix them or write down why they stay. When `render` prints a `warning`,
the render before it was never compared: compare before changing more. When it prints `problems`, the music ends
before the video does: fix it as their `fix` says (video-tools.md, "Generated music") before delivering.

**Every shot is looked at.** Each `look` at a render that `render` wrote is recorded: the shots and transitions its
pictures show count as looked at, in the state the render shows them, until a render draws them differently.
`render`, `compare`, `look` and `readback` print `review`: `unseen` lists the shots, transitions and person windows
of the render that no look showed yet, `worstUnseen` the worst shots of the last compare not looked at since that compare (with their
`look` commands), and `compared: false` a state of the project that was never compared. `deliverable` stays `false`
while any of them is left (and always for a `--draft`), and `next` names the exact command. To see the effects as the
reference shows them, `popost video look final.mp4 --shots-like ref --out review/frames` draws the pictures of `ref/`
again from your render, at the same share of its length and under the same names: in the first round open
`review/frames/transitions/NN.jpg` for every effect and `review/frames/shots/NN-frames.jpg` for every shot, and hold
each against what you wrote of `ref/` in step 1 (open the `ref/` picture again only for a detail your notes do not
have): is every effect there, and as visible as in the reference? After a fix the render redraws only the shots the
fix changed (`chunks.drawnShots`), and only they are unseen: `popost video look final.mp4 --unseen --against
reference.mp4 --out review/<name>` draws a sheet of each of them (`shot-NN.jpg`, `transition-NN.jpg`), never the
whole video again; open those and the pictures of `worst` and `stillWorst`, nothing else: every picture opened is
sent to the model again. An overview (`popost video look final.mp4 --against reference.mp4 --out review`, one sheet
per shot) covers every shot too, not the transitions between them; none of these replaces the `look` command of each
shot of `worst`, which shows where it differs most. Without a reference, `popost video look final.mp4 --unseen --out
review/<name>` shows your render alone. The program records what the looks drew; you open every picture they write.

**Every window that shows a person is looked at close up.** A person in a window (an item, a base its fit crops, a
base under an overlay's opening) is small on a shot sheet, and a head cut by the window's edge is easy to miss there.
So a render's windows that show a person (the use's `subject` says `"person": true`, or its file shows a cast role)
are units of `review.unseen` too (`window`, with the seconds of its moments): only `look <render> --unseen` covers one,
drawing the window cut out at its start, middle and end and where it moves (`window-<id>.jpg`). Open each and hold it
to the rule: head and shoulders whole, reasonably centred or placed by design; a cut is fixed with the use's `focus`
or box (`check` names it) before delivery. A window of a cast person without a `subject`, or of a clip with sound
and no record of its people that does not state `"person"`, keeps `deliverable` false (`review.unplaced`): write the
subject `check` asks for and render again. The record lives in the work directory, so
after an interruption the same holds: before delivering a render made in an earlier session, run `readback` or `look
<render> --unseen` and go by the `deliverable` and `review` they print.

**A failing check stops delivery.** When after the rounds a check still fails (a worst shot neither fixed nor with a
reason that holds; anything in `review`; a `readback`, product check or speech-gate error), stop and ask the user:
show what fails and its look pictures, and deliver with the failure only when they agree, writing their words into the
delivery notes. Several videos in one session are reviewed each on its own, as fully as a single one.

With a text reader, `popost video readback project final.mp4 --confirm --max-credits <left>` says whether every
caption is legible (and heard, with a transcriber; popost.ai transcription of the voice is paid, `--no-speech` leaves it out: write it for a video with music and no voice), and warns for each shot whose text stays on screen smaller than
1.8% of the height (`textSizes`: the smallest and median per shot): zoom in, take the still at `--scale 2`, or show
fewer words. It also warns for each shot whose captions do not stand out from what is behind them
(`captionContrast`: white letters on a light page, dark ones over the page's own text): put them on a plate,
outline them, change their colour, or move the band to a calm part of the frame. It reads every caption and every
shot twice, at most two frames a second, and its first line says how long that takes (a second line when the frames
hold much more text than captions). It keeps the transcript and the text it read beside the project, so a readback after
a fix that left the sound alone does not listen again, and reads only the frames the fix changed.

With effects, run the `look` command `sfx place` printed, on the render, and open its frames (`review/sfx/`): where each
effect meets its picture something moves or lands, or the effect goes (a sound ahead of its picture is worse than one a
frame late). Effects are not in `compare`'s scores.

With a connected account (API Key or device connection) whose cloud-sync switch is on, `render` also syncs the
project (video.json and the files it names) to the user's popost.ai projects once the MP4 is written, whether or not
the Studio is open: `cloud` in its output is `{"state":"saved","webUrl":…}`, `{"state":"failed","error":…}` (the MP4
stands; deliver it and say what failed), `{"state":"paused","manageUrl":…}` (the user turned cloud sync off on
popost.ai, Connections & API Key: nothing was sent; say so once, with the address) or
`{"state":"conflict","webUrl":…,"next":…}` (the project was edited on popost.ai since its last sync: the web copy was
kept and this version was not sent). A conflict is the user's choice, never yours: say that the web copy has edits, give
`webUrl`, and ask whether to replace those edits with this version. Only after they choose this version, run the
command `next` names (`popost cloud push --dir <project> --force`); otherwise leave both as they are. Without an
account there is no `cloud` field and nothing is sent. `--cloud off` renders without syncing; use it only when the user
asked for no cloud saving. `popost cloud push --dir <project>` syncs a video project once without rendering it again
(for example after `popost update`, when the web copy is missing files).

Open the editable Studio with the existing preview editor (selection, timeline operations and cloud saving: [video-editing.md](video-editing.md)):

```bash
popost video preview project --edit --reference reference.mp4
```

Start this with the host's background-process tool and keep the service alive after delivery. Wait for its real JSON
output and use its `url`; do not guess a port. Fetch `api/state` under that URL and confirm it has `source` and
`edit`, then open the URL with the host's browser or side-panel tool. Check that the timeline and project load, a
text edit saves, undo restores it, a reload keeps the saved state, and the editor can render. Use the same project
that produced the delivered video. The URL is a local editor on this computer while that service runs.

The project's caches clean themselves: `render` removes the video frames it extracted once the MP4 is written
(`framesFreedBytes`), and a later render or Studio extracts them again. Never copy, archive or hand over `.cache/`
with a project, and when the user is short of disk space run `popost video clean project` (or
`popost video clean --all <dir> --dry-run` to size every project below a directory; video-tools.md, "What a project
keeps on disk").

When a template deliberately drops trailing platform shots, `compare` reports the retained reference interval and `omittedShots` after checking its sampled visual fingerprint. An unrelated reference or an older project without that provenance is compared in full; do not read the omitted endcard as a failure of the new closing.

Deliver `final.mp4`, its editable Studio URL, the `project/` directory and the delivery notes (`NOTES.md`): for the
user's product, how many pictures they gave and that all went with every product clip, which shots use the real
picture and which are generated, each product check's verdict, what was made again or replaced, and any inferred
fact they did not confirm; what is as in
the reference, what differs and why (no voice, a missing tool, a source that did not have something), each shot of
the last `worst` that was not fixed, with its reason, a check delivered failing with the user's words that agreed to
it, and under "Not recovered" every entry of `compare`'s
`notRecovered` (the reading's list and what you added to `elements.json`): what was not recovered and what the video
does instead. Never leave an entry out because the result looks fine: the user decides whether the assumption holds. Say what the video's sound is (the voice-over, people who speak in clips, the user's file, the clips' own sound, or none) and whose voice the narration has (the clips' voice cloned, with the personal voice it made on the account; the voice the user gave; or a fallback voice and why, as `template fill`'s notes say), its effects (how many, from the catalogue or the reference's own sounds; none, and why: the reading heard none), the reference's speech kind and what followed from it (a voice-over the user asked for is quoted with their words; `unknown`: not transcribed, so no voice-over), and that the user
can add or swap music in the Studio or when they post. Say the Studio is open only after it has actually loaded.

A higher delivery resolution (1080p or 2k from a video rendered lower) is a paid last step on the accepted video,
only when the user asked for it or agreed to its quote: `popost video upscale make` (video-tools.md, "A higher
delivery resolution"). Deliver its result with the video as rendered beside it.
