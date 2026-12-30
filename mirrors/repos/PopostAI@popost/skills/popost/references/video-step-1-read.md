# Step 1. Read the reference


Step 1 of [making a video](video.md), whose rules for every step hold here; before it: [step 0, What the machine has](video-step-0-machine.md); after it: [step 2, Keep its structure](video-step-2-structure.md).

For AI-generated video clips, follow [the execution/audio contract](execution-contract.md): required speech (including offscreen narration) and background music come from the video model. Never schedule TTS for these clips, or the standalone music service unless the user asked for generated music themselves ([video-sound.md](video-sound.md#generated-music)), and never ask the user to upload or record a voice. A voice the user uploads or names (a catalog voice, registered with their words) is the clips' native voice reference; actual user-uploaded music replaces only the music. A narration request, a catalog voice you picked, `--voice-asked`, an old music plan, or model imperfections do not create an exception. Non-AI footage retains its existing audio workflow; in mixed projects apply this rule only to the AI spans, and a narration of the other spans speaks with the clips' voice ([one voice for clips and narration](video-sound.md#one-voice-for-clips-and-narration)).

Put the reference at `reference.mp4` (`cp` a local file, `curl -L -o reference.mp4 <url to the file>`, or, for a post link,
the `video` file `popost link parse` printed: it fetches a video post's original file, except on the `coverOnly`
platforms of `popost link platforms`, if it lists any; only when it reports `videoMissing` ask the user for the file or a screen recording), then:

```bash
popost video describe reference.mp4 --out ref --project project --confirm --max-credits <left>
```

With `transcribe` `"popost.ai"` this pays for the transcription the user agreed to in step 0 (`<left>` is here the
quote's `credits`; `--project project`: under the video's task, though the project has no files yet); when the user
said no to it, write `--no-speech` instead of `--confirm --max-credits` (and `--no-sound-analysis` when they said no
to the sound analysis too: the sound is then only measured). With `transcribe` `"local"` or a variable name the
speech costs nothing. When the balance does not cover popost.ai's part, `describe` still finishes: it leaves that
part out, charges nothing and lists in `leftOut` how to add it (credits, `popost video transcriber prepare`, or the
lines by hand; [video-tools.md](video-tools.md)): pass those on to the user once. A reference with sound that nobody heard is not a silent one: before deciding that it has no narrator, set up the local transcriber within the preparation the user allowed in step 0 (`popost video transcriber prepare --light` is enough to learn whether someone speaks) and run `describe` again. A transcription that fails does not stop
the reading (`leftOut` says so): run the same command again, which starts a new one. `describe` measures shots, cuts, transitions, camera, motion, how much the picture moves, colours (captions and speech with those tools) and draws
the pictures to open, consecutive frames with the time of each under it: `ref/opening.jpg` (the first 3 s, 6 frames a
second), `ref/shots/NN-frames.jpg` (each shot from just before the change into it to its end, up to 12 frames), `ref/shots/NN-part-PP.jpg` (a long animation without cuts, part by part) and
`ref/transitions/NN.jpg` (each change that is not a plain cut, frame by frame from 0.2 s before to 0.2 s after, named
by the shot it leads into). A time on an orange band is a frame inside a measured transition. With a text reader and a
transcriber `describe` can take a few minutes; every 15 s it writes a line on stderr saying which part is where
(`describe, 45 s: measure: done in 12 s; text: the reader is reading 150 frames (40 s); ...`). Give it up to five
minutes if your shell limits how long a command runs.

Read `ref/REFERENCE.md` (length, size, shots, and under "Not recovered" what the reading could not tell: each entry
says what, where, why and how to settle it) and `ref/timeline.md` (the beats: the lines
said or shown, numbered from 0; one line per shot). A line `Frame:` in REFERENCE.md means the shots show their content
inside one constant frame (a ground, a border): it gives the box of the content and what to build; `Black bars:` means
a picture of other proportions with bars around it; when it says the captions or a title sit on the black, every shot
keeps the picture in that box, or the captions end up over it. `Cover:` means the post opens on its cover picture for a
few frames: it is no shot, is never re-made and never gets a clip; take pictures and spans of the opening from the frame
it names on. When the user wants a cover for their post, it is a picture of its own beside the video.

Then, before you write any plan, open every picture: `ref/opening.jpg`, then for each shot NN `ref/shots/NN-frames.jpg`
with `ref/shots/NN.md` (colours, texts and where they sit, motion events), and every `ref/transitions/NN.jpg`. The labels
in the text files ("dissolve 13f", "slide cover right 50f", "Most likely: ...", "footage with 16 lines of its own text")
are measurements, and measurements can be wrong: when the frames show something else, what the frames show wins.

- A transition that reads "(does not fit well: look at transitions/NN.jpg; it may be an effect of its own)" is one
  the measured kind does not explain. Go through its frames in order and say what moves: an object that flies across
  and pulls the next picture in behind it, pages that fan out in depth, a reveal along a curve, elements that come in
  one after another.
- A shot "most likely part of the change into #NN" (very short, on a flat ground, something moving) belongs to that
  transition: one effect across the boundary, not a designed picture of its own.
- An effect that is not one of the standard transitions (cut, fade, flash, dissolve, wipe, slide, zoom, spin, blur,
  glitch, shake, whip) is re-made as a scene that draws it, frame by frame as the pictures show it, and not as the
  nearest standard transition.

"Most likely: ..." names the kind of shot the measured facts point to, with the facts (a recording of a page or an app,
a designed picture, filmed or photographic material): a hint that the frames confirm or correct, absent when the facts
do not say. The line "The camera ends on [x, y, width, height]" gives the part of the frame a clear zoom or pan goes to
(fractions of the canvas; a pull-out "starts on" one): aim your capture plan's zoom or your scene's camera at the same
part of your picture. To see a moment closer, `popost video look reference.mp4 --at 3.6,3.9,4.2 --out ref/look-in`
(seconds of the video; the pictures give them) writes those frames full size: open `ref/look-in/at-01.jpg` and the next ones.

The line `Motion amount:` of a shot says how much its picture changes between frames 1/15 s apart (0 is a still
picture; REFERENCE.md has the video's). It is a measurement, and it does not say why the picture moves (the camera,
the people, footage played fast). The shots of the re-make are held to it: `compare` gives both amounts for every shot.

A section `Paths` in a shot's file gives what was followed across the screen. For a change that an object leads, or
whose edge is not straight: the object's start and end (its centre, fractions of the canvas), its path angle (0 is to
the right, 90 down, -90 up), its speed, its size, the frames it takes, and the shape of the edge that opens the new
picture (straight with where it travels, a wedge with its opening, a circle with its centre). For an element that
travels while it enters or leaves: the same way and size. These are measured: set a scene from these numbers, not from
an impression of the frames (`ref/tracks.json` has the sampled positions, for a path that bends). A change that moves or
mixes its pictures (a push, a dissolve) has no path, and neither has what moves over a picture that does not hold still.

Write `ref/elements.json` from what you saw, one entry per shot: its layout in generic words (a full-frame screen
recording, a window on a designed ground, a title card, a person to camera), its layers (each with its box, a look
precise enough to redraw it, what it shows and its role: `design` keeps its look, `content` gets the new subject,
`platform` and `creator` are never re-made), the change into it (`custom`, described frame by frame, when it is no
standard transition), the captions' style and the words drawn differently, and every mark with what it marks and why.
What stays open after you looked (an entry of "Not recovered" you could not settle, anything you could not see: too
small, too fast, covered) goes into `"unrecovered"` beside `"shots"`: `{"what", "where": {"shot": N}, "why", "assumed":
what the re-make does instead}`. Label what you write with `status`: `measured` for a value copied from the reading (its lines end in a tag such as
`[measured 0.76]`, `[inferred: ...]`, `[unknown: ...]`), `inferred` for what you saw in the frames, `unknown` for what
you could not tell.
The schema, the roles and an example: `<skill>/references/video-elements.md`; `popost video elements questions ref`
prints them with this video's shots and the pictures in order. Then:

If `timeline.md` calls page headings captions, or misses the visible subtitle lines, include `captions.lines` in
the affected shots (the actual lines seen in the pictures, `[]` for none). The caption layer's box identifies the
band; the program matches the confirmed words to OCR times when saving the template. Answer unmatched-line warnings
before proceeding; no timing is guessed for a line OCR did not read.

Verify the caption track against the reference frames at the start, middle and end of each visible run, including the
cut into and out of a demo. Speech timestamps tell you when a word was heard; they are for understanding the
reference and estimating requests, not lengths to copy onto a speaking shot of the new video. Use the visible reference to decide
when its caption appears, changes or disappears. Where OCR missed a caption, check the frames and record the
observed boundaries before mapping them to the new edit. Keep a visually continuous caption run continuous across
brief speech pauses, and keep a caption-free interval clear even when the clip in it has audible words.

```bash
popost video elements check ref
```

It holds the file to the measurement: a shot without an entry, a box outside the frame, a custom change without a
description, a watermark no `platform` layer covers, a mark without its reason, an end card of the platform that is not
dropped, a measured value contradicted without a note. Correct every error and answer every warning (each says what it found and what to write) until it prints
`"ok": true`.

The kind of the speech. REFERENCE.md has a line `Speech kind:` (or says why nothing was transcribed); the kind decides
what the re-make does with a voice:

| Kind | What it is | The re-make |
|---|---|---|
| `narration` | heard while nobody on screen says it | a voice-over (steps 4 and 6) |
| `on-camera` | a visible person says it: a talking head, an interview, a presenter in a window | the person of a generated clip says the lines (step 3); no voice-over reads them |
| `sung` | the lyrics of the music | no voice |
| `fragments` | a few exclamations or single words, no script; not a voice that reads the words on the screen aloud, which is `narration` however short its lines are | no voice |
| `none` | nothing is said | no voice |
| `unknown` | not transcribed (skipped, failed, no transcriber) | treated as no narration: no voice; say so in the delivery notes |

The program decides `none`, `unknown` and `fragments` (words heard for less than 15% of the length, in phrases of 4
syllables or fewer on average). Whether heard words are narration, said on camera or sung it cannot hear:
`Speech kind: unconfirmed` means you decide it from the frames. When the sound analysis heard people say the lines, the
program decides nothing, however few and short they are, and says so: a sketch of a few lines over a beat is a script
that people say (`on-camera`), not `fragments`. Music under the speech changes nothing of this, with one case to look
for: when the analysis also heard a singer, people may only move their lips to the song, and those words are `sung`.
Only a few short phrases in music with a singer get `sung` by default (the line says "a default from the sound
analysis"); spoken words over a beat always wait for your look.

```bash
popost video speech-kind show ref
popost video speech-kind confirm ref --narration <phrases> --on-camera <phrases>
```

`show` lists the phrases, each with its time and `picture` (a sheet in `ref/speech/` with the frame at the middle of
each phrase, its time under it). Open the sheets and hold each phrase against its frame and the frames of its shot:
which layer produces these words? Check whether they come from the main presenter, a voice laid over the shot,
or the soundtrack of a video shown inside it. Keep the shown video’s own words with its soundtrack as an
`exhibit`; exclude those words from the new narrator script and leave the voice-over empty for exhibit-only
intervals. A presenter may speak over the same exhibit in a later interval. Keep that presenter’s actual lines and
lower the exhibit under them (see [video-sound.md](video-sound.md)). The phrase tool has no exhibit category.
Record the exhibit’s interval and audio source in the shot reading, and leave its lines empty in the voice-over fill
if the speech tool assigned those words to narration. `confirm` records one kind for every phrase (`--narration`,
`--on-camera`, `--sung`, `--fragments`, each with the numbers of its phrases, singly or as ranges like `2-6`; `--all <kind>` for all of them); a video
can be part narration, part on camera. It writes `timeline.md` again: read its beats once more ("on camera" marks a
beat a person says; sung words and fragments are no beats). `template save` refuses a reference whose kind is
unconfirmed.

The cost overview, now that the reference is read (leave out what this video does not use). It is not a question
of its own: it goes to the user in the one message that also shows the inputs (`popost video inputs show`; video.md,
"Inputs first"), once the product sheet, the cast, the voice plan and the request list are written. None of that
costs anything, so prepare it first; the user answers once, for the budget and for what is sent. Ask for a budget
alone only when paid work must run before the list can exist, and then only for that work.

- For non-AI footage only, voice-over when the kinds include `narration`: `popost video voice quote --voice default-male --text "<a
  script as long as the reference's narration>"` (an estimate until the lines are written; `default-male` and
  `default-female` are free while the catalog has a free voice: say so, and add `wordTimes.credits` of the quote when
  it is above 0, the timing of the words), and a little for pace
  calibration (`plan --voice` speaks one sentence). No narration: no voice-over in the overview, and none is made,
  unless the user asks for one in their own words.
- Generated clips and pictures: their price per second or per picture (`popost video generate --models`) times what
  you plan, for the platform's default model (`"default"` there) or the one the user named; never a model you chose. Every on-camera stretch is a clip in which a person speaks, as long as the stretch (`video-performers.md`).
- The user's product, when they supplied one: write the product sheet now (`popost video product init`, then its
  facts; [video-product.md](video-product.md)) and put the `confirm` line of `popost video product check project`
  into this overview: what you read from their picture and from how such a product is used, for them to correct or
  agree to in the same answer. Say which shots use their real picture and which are generated with it as reference.
  `inputs show` puts that line into the summary, and `popost video inputs confirm` records the answer for it too.
- The transcription already paid (`chargedCredits` of `describe`).
- The music plan: `popost video music plan --project project --reading ref` proposes it from the reading of the
  reference's sound (one bed: the user's file first; else the reference's own music, kept as it is, when nobody speaks
  over it; else none); put its `show` lines
  in this overview, so the user confirms the music together with the budget: which music the video gets, and that a
  music file of their own replaces it. The reference's own music is the default and free: record it without waiting for an answer, and use it when the user says nothing about music (`video-sound.md`). When the reference speaks over
  its music, ask for their own file. Never propose generated music; a user who asks for it themselves gets it as
  `video-sound.md`, "Generated music", says.

Show the remaining items, estimated total and balance, including any proposed quality-repair allowance, in that one
message, above the input sheet and the summary (which carries the prompts, the pictures and the voice). The user must not have to ask which model or settings the money buys: for every
generated clip or picture that message names the model (its name and its `id` from `popost video generate --models`),
the resolution, the length of each generated clip (the seconds the model makes, which can differ from the finished
cut: say "an 8 s clip for a 7.5 s video" when they differ), the aspect ratio, how many, how it is billed (per second
or per picture) and its credits; then every other paid item with its credits, and the total that becomes the cap. For
example: "<model name> (`<model id>`), 1 clip of 8 s, 9:16, 720p, billed per second: 72 credits; reference sound
analysis: 7 credits; total at most 79 credits, balance 88." When the user changes a setting (resolution, model,
length, count), quote again before running anything at the old price: show the new price, what has already been
charged and what is still to come, and use the new total as the cap from then on. Apply the
existing commission/batch allocation when it covers them; agree a new scope/budget only where coverage is missing
(the shared money rule above). Do not make every video in an already authorized batch repeat the same fee interview.
The user agrees once; do not ask per command after that. When speaking people cost more than the user wants to spend,
the user decides what to do: never turn a speaking person into silent footage with a narration to save money.

Done when: you have opened every picture of `ref/`, `popost video elements check ref` prints `"ok": true` (every
shot has an entry that says its layout, how it begins and ends as its frames show it, and which layers are the
platform's or the author's), the speech kind is confirmed, and the cost overview is drafted for the one message
that shows the inputs (or no paid work is planned).

Before saving a new replication template, run `popost video replication init ref --reference reference.mp4`,
complete `replication.json` from the actual source video/audio, and run
`popost video replication check ref --reference reference.mp4`. Put every piece of evidence in with
`popost video replication evidence ref --file <the frame, sheet or reading you looked at> --detail "<what it shows>" --add <place>`
(it copies a file from outside, hashes it and prints what is still missing; `--source --at <from,to>` takes the bound
reference itself, and `--events` binds every event with a span); never write a path or a SHA-256 by hand. `init`
prints in `left` everything the contract lacks: write it in one go. Include short in-shot events as well as cuts:
typing, cursor/marks, masked rolling digits, actor visibility, camera/focus moves and prop causality. Uncertain
speech/style or an unreviewed empty inventory stops paid production. A song does not become a narrator because ASR
recognized its lyrics. The complete contract and its local evidence are carried into the template and filled project.
