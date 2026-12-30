# Step 6. Build with the voice, and check


Step 6 of [making a video](video.md), whose rules for every step hold here; before it: [step 5, Write the scenes](video-step-5-scenes.md); after it: [step 7, Render, compare, deliver](video-step-7-deliver.md).

For AI-generated video clips, follow [the execution/audio contract](execution-contract.md): required speech (including offscreen narration) and background music come from the video model. Never schedule TTS for these clips, or the standalone music service unless the user asked for generated music themselves ([video-sound.md](video-sound.md#generated-music)), and never ask the user to upload or record a voice. A voice the user uploads or names (a catalog voice, registered with their words) is the clips' native voice reference; actual user-uploaded music replaces only the music. A narration request, a catalog voice you picked, `--voice-asked`, an old music plan, or model imperfections do not create an exception. Non-AI footage retains its existing audio workflow; in mixed projects apply this rule only to the AI spans, and a narration of the other spans speaks with the clips' voice ([one voice for clips and narration](video-sound.md#one-voice-for-clips-and-narration)).

For a wholly AI video, skip voice selection and all `--speak` examples below. Run `template fill` without `--speak`, retain the clip soundtrack, and continue to the actual-word, layout and join review. In a mixed video whose AI clips speak, do not choose a voice either: once the clips are made, `popost video voice narrator project --speaker <id> --fallback <catalog voice>` makes the narration voice from them (or records the voice the user gave), the fill keeps `"voice": "speaker:<id>"`, and `--speak` speaks only the lines of the other spans, in that voice ([one voice for clips and narration](video-sound.md#one-voice-for-clips-and-narration)); put its notes about the voice in the delivery notes. Use `video shots --onto` when matching generated multi-shot footage to template shots; read its source-frame mapping instead of guessing project-rate in-points.

```bash
popost video template fill template --fill fill.json --out project --speak --fit-tempo 1.12 --pace <budgets.pace> --confirm --max-credits <left>
popost video sfx place project
popost video preflight project
popost video template check template --fill fill.json --assets project --pace <budgets.pace> --fit-tempo 1.12
```

The voice was shown to the user with the other inputs before anything was paid (video.md, "Inputs first"): `popost
video inputs voice project --speaker narrator --voice <voice> --fill fill.json` writes the voice plan (voice, speed,
lines), `inputs show` adds the voice's name, its script, its price and a sample the user can hear. The sample is the
platform's own preview of the voice (free; `production/inputs/voice-<speaker>-sample.wav`) or the recording
registered for the speaker; a voice without one gets no sample, and the summary names what a one-sentence sample
would cost so that the user can ask for it. Nothing is spoken to build the confirmation. `template fill --speak`,
`retarget --speak` and `voice speak` with `--confirm` speak only the voice and the lines of the confirmed plan: when
a line changed (shortened to fit, corrected), write the plan again, run `inputs show` and show the user the voice
alone.

`preflight` is `check --layout`, `scene check` and `sitting check` in one call and, for a strict replication, what `replication check
--artifact` finds before there is a video (the contract, `replication.plan.json` against the compiled timeline,
`replication.audio.json`): it prints every problem at once, so correct them all and run it once more. Run it again
after every change and before every render. A video that plays no sound but placed effects, although its reference has
lines or music, is an error here and in `render` (a warning in `check`): give it its sound; only the user's own words make it silent on
purpose (`popost video music plan --project project --silent-end "<their words>"`).

`--speak` reads the narration like a narrator reads a script and lets the picture follow the voice. With popost.ai
the consecutive caption lines of the narration are spoken in one call (a take; a line a person says on camera is
left to its clip and ends a take), the speaker's word times say where each line begins, and each beat lasts from its
line's first word to the next line's: the shots move with their beats and the video is as long as the reading. A take
stays continuous by default. Add `--keep-pauses` to retain long silent reference holds between lines; `--keep-length`
also cuts it wherever a beat must wait for its reference duration. When the reading is longer than the reference,
every take is sped up by one tempo, the pitch kept, until the video is as long as the reference: at most 1.25 times,
or at most the `--fit-tempo` given, higher or lower (at most 1.5; `--fit-tempo 1` never; 1.12 is hardly heard). The note gives the tempo and, when
the lines are still too long, by how much to shorten them (above 1.12 the reading sounds hurried and the note says
by how much to shorten the lines for a natural pace: size the words to the time first, speed is the last resort;
a fill without `--speak` warns of a narration too long as a whole before anything is paid); a reading shorter than the reference makes a shorter video. A take already spoken in the same words, voice and speed is taken from this machine,
neither sent nor paid again; a changed line speaks its take again. Its `notes` say how many takes there were and
where one was cut. `--keep-length` keeps each beat at least as long as in the reference (the take is then cut
where the reference waits longer than the voice: in a pause the speaker really left, after a line that ends a
clause); leave it out unless the cuts must keep the reference's rhythm. A caption line that breaks a phrase carries
no punctuation at its end ("打开一个" / "新对话。"): the voice reads on over it without a pause and is never cut there.
Better, give the fill what the voice reads apart from what the captions draw: `"narration": ["先给你的 Codex 装上
Popost，打开一个新对话。", …]`, whole sentences with their own punctuation, the same words as the caption lines the
voice says (in their spoken form), in order. The voice then reads the sentences, pauses where their punctuation says
and is cut only where one ends; the caption lines only break the text for the picture. Other words than the captions'
are refused with the place.
A speaker of your own (`POPOST_TTS_CMD`) that writes no word times speaks each line on its own, and each beat is
re-flowed to its line. How a caption line comes on screen is measured (`text.json`, `captionLook.reveal`; REFERENCE.md and TEMPLATE.md say it): a source whose lines appear whole at once gets whole lines, and `template check` warns about a `"captionReveal": "words"` it did not have; a source whose lines build word by word gets that by default with a voice. Only where nothing was measured and the reading says the words appear one by one, add `"captionReveal": "words"` to the fill (`template check` warns when it is missing). From now on run `template fill` only with these options, or the voice is dropped.

Captions come from the fill, never from frames computed by hand. When the source's captions were not read (TEMPLATE.md lists no shown beat) or the user wants every line on screen, write `"captionShow": "all"` in the fill: each line is drawn where it is said, in the AI clip that says it (also a picture-in-picture) or in the voice-over, and it stays there when a shot is lengthened to hold a clip's speech. Without a voice-over the fill writes a clip's lines as `"during": { "beat": n }` and its shots' lengths as `"follow"`: the build places them on the words heard, so they stay right when the clip is measured or made again. `popost video check` holds every caption track against the words heard in the video (the voice's word times and the words `speech-check` measured in the clips): three cues in a row shown away from their words is an error, one alone a warning.
Without a speaker, or for a video without a voice (step 4: no narration in the reference), leave out `--speak --fit-tempo 1.12 --pace <budgets.pace> --confirm --max-credits <left>`; `template fill` refuses them there. The last command
looks at the files of the fill and at `project/video.json`: run it again after every hand edit of `video.json`; it
warns when the captions are much smaller or larger than the reference's, with both sizes in pixels (`video check` does
too). `scene check` also warns when a scene is far emptier than its reference shot (draw what the shot holds, as
densely) and when a scene or a caption shows the reference's own words or figures (say what your sources say instead).

`sfx place` lays the sound effects on what moves: the cues the scenes declare, the transitions no cue marks, and the
caption reveals the reference sounds. `template fill` writes `video.json` anew and places them again by itself (its `effects`),
so one run is enough. It follows the reading: where the reference has no effects it places nothing and
says why; where nobody listened it sounds the cues and transitions only (`--asked "<the user's words>"` only when the user asked for effects). Where the reading names effects and the
user wants the re-make to sound like the reference, cut its own effect sounds first (`popost video sfx extract project
--reference reference.mp4 --reading ref`) and place with `--prefer reference`: for the user's own re-make only. It
prints each effect (`effects`: where it meets its picture, its cue and sound) and what it left out (`skippedBy`). Busier than the reference: run
it with `--density low`. `video check` holds every effect to the voice: lower or drop the one a warning names. A single
effect you delete or change by hand in `video.json` stays only until the next fill.

Before the render, look at the composed video where a render most often needs another round, in one call: the first
frame of each caption line, the resolved state of each required event (what a cursor or a highlight points at, a
reveal at its end), the frames either side of each transition and the last frame:
`popost video frame project --frames <f1,f2,...> --out project/check-frames --format jpg` (frame numbers starting at 0; convert seconds using the target FPS).
Correct what they show, then render.

Done when: all five print `"ok": true`, with no warning about the size of the captions or about an effect.
