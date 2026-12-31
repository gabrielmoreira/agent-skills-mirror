# Video sound: voice, music, clip sound and effects

Read this before you plan the sound of a video: the voice-over, the music, what each generated clip sounds like, and
the effects. The programs hold a project to these rules (`popost video check`, `materials`, `render`); this page says
why and what to do.

## Audio ownership

For any clip produced by an AI video model, that model makes all required speech, off-camera narration, music, ambience and effects together with the pictures. Follow the actual reference and brief in its prompt; do not ask the user to choose voice/music services, and never ask them to upload or record a voice: without one the clips keep the model's own voice. The only exceptions are the user's own choices: a voice they upload or name (a catalog voice, in their words) goes to the video model as the voice reference, music they upload is used directly, and music they ask to have generated is made as a separate track ([below](#generated-music)). A text-only request for narration, or a catalog voice you picked, is neither. A dedicated speech API field is not required for prompt-driven native dialogue.

Across clips preserve one speaker, language, timbre and delivery; use a supported reference from the accepted take when possible. Complete words and synchronized cuts matter. Background music/effect continuity is best effort, not a delivery gate or a reason to ask for separate music. For a strict replication where the user asks to keep the reference music and effects under new speech, follow
[the separated reference stem workflow](video-replication.md#preserve-music-under-replaced-speech). Its single
verified music track can continue under isolated native dialogue, with the clip's picture and speech still aligned.
Missing audio, omissions and imperfect speech are model-output limitations to describe honestly. Preserve the generated file; do not automatically regenerate, replace the native voice, or mark the provider generation failed. Actual editing mistakes still need fixing. A review must report what was heard, never infer success from requested lines.

Only one lead voice should be heard at a time. Native picture and audio use identical source trims and speed. Never overlay duplicate TTS on native speech. Separate synthesis tools below are for non-AI-video production; they are not additional setup steps for AI-generated clips. `clipMusic: "model-native"` is the standard generated soundtrack route and requires no exception confirmation.

Record this route locally without any audio interview or separate paid music call:

```sh
popost video music plan --project project --native-clips
```

## Routing by actual source

| Video source | Speech / narration | Background music |
|---|---|---|
| AI video model | Native video-model speech | Native video-model music |
| AI video with uploaded timbre | Native speech conditioned by that upload | Native music |
| AI video with a catalog voice the user named | Native speech conditioned by that voice's preview | Native music |
| AI video with uploaded music | Native speech | Uploaded music file |
| AI video whose user asked for generated music | Native speech | The generated track, on their recorded request |
| AI video with both uploads | Native speech conditioned by uploaded timbre | Uploaded music file |
| The other spans of a video whose AI clips speak | Narration in the clips' voice ([below](#one-voice-for-clips-and-narration)) | Existing music workflow |
| Non-AI footage / other video | Existing audio workflow | Existing music workflow |

In mixed projects keep independent narration outside AI spans, and generated music too unless the user asked for it. An old generated music plan without the user's words (`asked`), or a reference music plan, selects no exception. Keep its paid files and receipts, but use model-native music for new AI clips. `music plan --native-clips` reconciles the plan without deleting prior assets. If a required voice reference cannot be carried by the selected model/mode, report that capability gap and preserve the checkpoint; never switch to a preset or synthesis service.

## Native narration over product shots

For generated selling videos, put the exact final script in every relevant material request before generation. Use the same `speaker` for the host and product inserts, with `offscreen: true` for narration:

```json
{"file":"assets/detail.mp4","seconds":5,"prompt":"Product detail demonstration. The same host narrates offscreen in Mandarin; match the accepted first take. Generate the requested upbeat instrumental background quietly under the voice, with fabric and zipper sounds.","speech":{"mode":"native","language":"zh-CN","lines":[{"speaker":"host","text":"里面是抓绒内胆，保暖又舒服。","offscreen":true}]}}
```

Add the actual template `beat` to lines when using `materials --template`. Do not set `sound: "silent"` or buy TTS because a product shot has no visible face. Record `music plan --native-clips` before materials; fill without `--speak`. A missing standalone music service says nothing about the video model's native soundtrack.

Generate the first clear speaking take before dependent takes. Reuse its registered `native-reference` voice sample in later native requests with the same speaker id. Check the actual reference-audio receipt and listen across each boundary: matching face images or repeating a voice description alone does not establish matching timbre. If the selected mode cannot carry that sample, disclose the gap; never silently claim consistency or substitute TTS.

## Sound modes of a clip

A material request names its clip's sound mode in `"sound"`; a use of the clip on the timeline may name another in
`"soundMode"` (on a segment base or a video item).

| Mode | What the clip is | Prompt | Mix |
|---|---|---|---|
| `speech` | native on-camera speech or offscreen narration | the requested voice leads; the video model makes the prompt’s soundtrack | full level; no voice-over over it (R1) |
| `exhibit` | the thing shown (a song, a demo, a performance): all its sound belongs to it | left free | lowered 18 dB under narration or presenter speech, full level in its pauses; the bed gives way |
| `ambience` | a place or an action: its sound, nobody speaks | the model makes the sound requested by the prompt | lowered 18 dB under every voice |
| `silent` | B-roll under a narrator, never heard | nobody speaks to the camera | not heard |

Left out, the mode is inferred: a request with `"speech"` lines is `speech`; a clip without lines is `ambience`, including a reference classified as `narration`. That classification describes where the voice is heard, not which service generates it. Never infer silence or TTS from it. `"sound": "speech"` without lines, and `"silent"` or `"ambience"` with
lines, are refused before anything is paid.

A `silent` clip is asked for without a sound track (`generateAudio: false`) only on a model whose
`audioOptional` is true (`popost video generate --models`); any other model makes its track as usual and
`materials` takes it out of the file. The mode is kept beside the clip, `<clip>.mode.json`, and the mix reads it; a
clip made before it was named keeps its file and gets the receipt. For a side-by-side demo, use the soundtrack of
the primary example as the `exhibit` and mute the comparison copy unless the reference switches between them.
Check the rendered mix at the hand-off: exhibit alone during the demo, reduced exhibit level at an actual
narration entrance, and the reference’s caption visibility in both intervals. Where the user requests no separate
music bed, remove that track from the timeline, including a bed generated by a previous attempt.

Before rendering, check both edges of every speaking clip against the words of that exact file. In every project,
`video check` and `video preflight` (and so `render`) refuse, as an error, a heard use of a speaking clip that starts
or ends inside its speech, and two uses of one clip back to back whose source jumps forward over speech (words
skipped: "it skips 0.50 s of its speech, 4.00-4.50 s in the source") or back over it (words heard twice). The problem
says the basis of the times: measured (`speech-check`, or a strict observation), or the slots the lines were asked for,
not measured, which is an error too: run `speech-check` and the check follows the real times. With no time known (a
receipt without lines, an unobserved strict draft) the whole clip counts as speech: one warning names those clips and
their cuts and says to run `speech-check`. Each problem gives the output and source times and the fix: the `"in"`
that continues the take (`"in"` counts frames of the clip at its own rate, never frames of the video: a 24 fps clip on
a 30 fps timeline continues at `round(seconds × 24)`), or how many frames longer or shorter the shot must be. A use
that ends inside a line also says the length its segment or window must have to finish the words and to hold all the
clip says after them; `"follow"` lets that length come from the clip (`video-project.md`). Place a change of speaking source after the last word and before the next source speaks. If the reference cut
falls inside the performance, move the cut into a pause, leave the same speech running across the picture cut,
or fit the full take to its window with pitch preserved and retime its captions. When adjacent shots change
the framing of the same take, continue at the next source frame and keep one audible copy. A short gain
ramp can soften a join in the quiet margin. Apply a picture dissolve only where the reference calls for one.

A clip made without sound has no audio stream at
all: everything that reads a clip's sound (the mix, the render, the Studio, the draft export, the checks) takes it as
silence. A speaking clip that comes back that way has a model-output limitation: retain it and disclose the missing sound without an automatic remake.

## Separate music for non-AI-video work

Skip this section for AI-generated clips using their native soundtrack. Do not run music planning, music generation or voice selection as mandatory onboarding for those clips.

Name the music in the cost overview at the end of step 1 (`video-step-1-read.md`), before any clip is made: say which
music the video will have and that a file of their own replaces it. The reference's own music (`reference`) is the
default where it has music and nobody speaks over it: it is free, needs no agreement, and is used when the user says
nothing about music or cannot be asked; the delivery says once that it is the original's music. Only generated music
needs the user's request and their yes to its price. Then record it:

```bash
popost video music plan --project project --reading ref                 # prints what the reading proposes, free
popost video music plan --project project --music own                   # the user's file (popost video music own)
popost video music plan --project project --music reference             # the reference's own music, kept as it is
popost video music plan --project project --music none
# only when the user asked for generated music ("Generated music" below):
popost video music plan --project project --music generated --style "<genre, mood, tempo, instruments>" --asked "<their words>"
```

- `--reading` is what describe wrote (its `sound.json`) or the template; without it the plan reads the template the
  project was filled from. Without `--music` the command prints the plan on record, or the proposal: `own` when a
  file of the user's is in `assets/`; `reference` when the reference has music and nobody speaks over it (free; also when nobody listened but the measurement finds a steady pulse and the transcript finds no spoken words);
  `none` when it has none, or has it under spoken words (ask the user for a file of their own); `ask` when the reading cannot tell (ask the user, or run describe with
  the sound analysis).
- `reference` keeps the reference's soundtrack whole: its music, effects and ambience, at the reference's timing (its
  breaks are its own). It is never possible where the reference has narration or on-camera lines: its old words must
  not come into the new video, so the plan refuses whole-track extraction. Where the user asks to preserve the music and effects under replacement
speech, use the [separated reference stem workflow](video-replication.md#preserve-music-under-replaced-speech). After the first
  fill, `popost video replication sound <project> --reference <the reference video> --out <project>/assets/reference.wav
  [--given "<the user's words, when they said some>"]` takes it out and verifies it; write `"sound": "assets/reference.wav"`
  into the fill and fill again (`video-replication.md`). It is the original's music: say so once with the plan (the
  `show` line), so the user posts where that music may be used or gives a file of their own.
- `none` where the reference's own music could be kept needs the user's own words: `--asked "<their words>"`.
  `generated` always does, whatever the reference has. `own` is always allowed; `reference` only where there is music
  to keep and no spoken words.
- Generated music the user asked for needs a connected account. When popost.ai's music generator is not available (its quote answers
  HTTP 503, nothing is charged), the plan has no generated bed and says so in one line (`unavailable`); the user's
  own file still works. Say it once to the user; nothing waits for the generator or asks it again.
- `music plan` prints `show`: the lines to put in front of the user with the other items and the price.

### Music breaks: where the reference's music stops

A reference's music often stops for a moment on purpose: a drop before the last hook, a tape stop between sections.
`describe` finds these breaks in what it measured (`sound.json`, `facts.musicBreaks`: `from`, `to` in seconds,
`kind`, `depthDb`), only when the sound analysis heard music:

- a **silence**: the sound stops altogether for 0.3 s or more (`measured.silences`);
- a **dip**: one to three half-second level steps (0.5 to 1.5 s) that each lie 12 dB or more under the median level
  of the 3 s before and after them.

Not a break: the first and last 0.5 s (intro, outro), anything outside the music sections the analysis heard, a quiet
stretch longer than 1.5 s, and a kind of break that comes more often than once every 3 s (the gaps between the notes
of a sparse music, the pauses of a voice over a quiet bed). In a reference with speech (the sound analysis heard
some, or `speech-kind confirm` gave any kind other than none) only silences count: a pause of the voice over a quiet
bed is a dip too, so dips are left out (`facts.dipsUnderSpeech` counts them) and the plan says so. REFERENCE.md and
the default plan list them.

By default the bed follows them. `music plan --music generated|own` records the reading's breaks with the plan
(`breaks`) and `show` lists them; `template fill` then writes them on the music track as `"gaps"`, seconds of the
video, on which the mix makes the bed silent, with a fade of about 80 ms before each gap and 40 ms after it, so it
sounds like a deliberate stop and not a click. When `template fill` re-times the video to its spoken lines, each gap
keeps its length and ends where the reference's music comes back, moved with the shots; otherwise it keeps the
reference's times. In a `video.json` written another way, add them to the music track yourself:
`{ "id": "music", "type": "audio", "material": "music", "role": "music", "gaps": [[39.32, 40.02]] }`.

```bash
popost video music plan --project project --breaks none      # the bed plays straight through the reference's breaks
popost video music plan --project project --breaks follow    # back to the default: the bed stops where the reference's music does
```

`--breaks` goes with `--music` or alone on the plan on record; `template fill` again writes or drops the gaps. While
the plan follows breaks and the music track has fewer `"gaps"` than there are breaks, `check` and `preview` warn.

### Exceptions: music made by a clip (R4)

```bash
popost video music plan --project project --clip-music assets/band.mp4 --basis c --why "<what the reading says, or the user's words>"
popost video music plan --project project --clip-music all --basis a --why "the reference is one continuous take"
popost video music plan --project project --drop-clip-music assets/band.mp4
```

`--basis` takes the letter (a to g) or its name: `single-clip`, `per-segment`, `in-scene`, `sung`, `brand-sting`,
`own-footage`, `user-wish`. `--clip-music all` records an exception for the whole video; (a) is always for the
whole video. The record goes into `music-plan.json` with its words, `show` lists it, and `materials` lists the
exceptions its clips use in its price (`confirm.clipMusic`). A clip under a recorded exception is asked for without
the sentence about music; a request may also name it, `"clipMusic": "in-scene"`, which is refused while no such
exception is on record.

In the mix the bed gives way altogether (60 dB, ramps of 0.5 s) while a clip with music of its own is heard (an
`exhibit`, or a clip made under an exception), and comes back after it. With (a), or (b) for the whole video, the
video has no bed: a music track is refused. `check` also refuses two music tracks at once, a bed whose `"gain"`
keeps it up under such a clip, two clips with music heard together, and a transition over words a person says on
camera (cut speaking clips hard).

## Generated music

Off by default. A re-make follows the routes above, and generated music is not one of them: do not propose it, quote it
or mention it as an option, also when the reference has music that cannot be kept. It is made only when the user asks for
it themselves ("generate the background music", "use an AI music model"). "Add music" alone is not that: ask for their
file, or what they mean. Then, for AI clips as for any other video:

1. Record the request before any clip is made: `popost video music plan --project project --music generated --style
   "<genre, mood, tempo, instruments>" --asked "<their words>"`. It prints the price; put its `show` lines into the cost
   overview. From then on clips are asked for without music, and their speech and other sound stay their own.
2. Once `template fill` has given the video its length, run `popost video music make` without `--confirm`: it prints the
   price. Show the user that price and wait. Only when they say yes, run it again with `--confirm --max-credits <the
   price> --agreed "<their words>"` and use its file as `"sound"`.
3. A clip already made with music of its own keeps it, and the track is not heard under it. Say so. Such a clip without
   speech can be muted in the fill (`"audio": false`); when the user wants its speech without its music, see "Taking
   the music out of a clip"; making a clip again is a purchase to agree.

The commands refuse without those words, and without the yes nothing is ordered (exit code 3): the request itself is
not the yes, and neither is the budget agreed for the video or a standing authorization. `--music none` takes the
request back.

With a connected account, `popost video music quote` prices a track and `popost video music make` makes it, paid
in credits. The quote names the tier that will make
it (`model`) and the longest track it makes (`maxTrackSeconds`); a video longer than the longest track popost.ai
makes is refused with that maximum (`maxSeconds`): give the length of the part that has music, or leave the music to
the user. popost.ai returns a whole track and is asked for instrumental music and a length in words, so the track
can be longer or shorter than asked: `make` asks for 4 s more when they cost the same credits, cuts a longer track to
the video's length with a fade-out of 1 s and records both lengths in its receipt. Its `seconds` is the measured
length of the file; `short` says the file is still shorter than the video, whose end would then have no music.
Details of the commands: `video-tools.md`, "Generated music".

## Taking the music out of a clip

A clip that is already made has its speech, effects and music in one sound track. `popost video music separate` has
popost.ai take the music out and writes the clip again without it: same picture, speech and effects. Off by default, as
generated music: do not propose, price or run it on your own initiative. It is for a user who asks for it ("take the
music out of the clips", "replace the clips' music with my song"). Then:

1. Run it without `--confirm` for each clip they mean. It prints the price (exit code 3) and charges nothing.
2. Show the user the clips and the total, and wait. Only when they say yes, run each again with the price and their words.
3. Listen to each new clip from start to end: words whole, no music left, lips in time.
4. Name the new file in the fill instead of the old one and run the same `template fill` again. The clip's records come
   with it (a `speech-check` already paid stays valid), and the music track is heard under it.

```bash
popost video music separate --project project --clip assets/talk.mp4 --asked "<their words>"          # the price: exit code 3
popost video music separate --project project --clip assets/talk.mp4 --asked "<their words>" --confirm --max-credits <the price> --agreed "<their yes>"
```

The result is `assets/talk-no-music.mp4` (`--out` names another); the original is kept. The same command again never
pays twice. It takes the generated clips of this project, 2 s to 6 minutes long; never the reference or another video.
`musicFound: false`: the clip had no music. When the result is not clean enough, go back to the original and say so.
When popost.ai has the service off, say so once and leave the clip as it is.

## One voice per character: the voice sample

Every speaking clip of a character gets one reference sound of that character's voice, and the voice-over of the
same character is spoken with the same registered voice, so the person sounds alike on camera and off. The sample
(`assets/voices/<id>.sample.wav`, 2 to 10 s) is cut from the registered voice by default; cut it from a recording
the user gave or from an approved clip in which the person speaks with:

```bash
popost video voice sample project --speaker host --from <recording or clip> [--start 3.2 --end 9.0]
```

Without `--start`/`--end` it takes the cleanest run of speech. Listen to the user's recording when registering it with `popost video voice add project --speaker <id> --file <slice.wav> --mode native-reference --accent "<observed accent/dialect/vocal texture>"` (for example `--accent "地道川渝四川话口音"`): direct local slicing is free, and placing both the `@imageN ↔ @audioM` link and the observed accent at the very start of the clip prompt locks both voice timbre and dialect without paid audio separation.

**A speaker of more than one clip has a voice before any clip is made.** A video model gives a speaker another voice
in every clip unless each clip is told whose voice to use, and it returns one sound track with no voice apart, so a
voice is not taken out of a made clip. The speakers are known as soon as the lines are written (the lines name them),
a dialogue included. For each speaker who speaks in two clips or more, set one voice first:

- the user gave a recording of the voice, or named a catalog voice: register it
  ([below](#one-voice-for-clips-and-narration));
- otherwise design it from the character:

```bash
popost video voice design project --speaker customer \
  --describe "A man in his thirties, low and a little hoarse, slow and dry, unimpressed, standard Mandarin" \
  --line "行吧，那就给我来一杯，不过我可先说好，不好喝我是不会付钱的。"
```

- `--describe` is the voice in words: gender, age, pitch, timbre, pace, manner, accent. When a reference video is
  re-made, describe what is heard there for that role. It is a kind of voice, never "the voice of" a named real
  person, and no recording of the reference is sent anywhere for it (the default; for a user who asks for the
  reference's own voice see [below](#the-voice-heard-in-the-reference)). Speakers of one video get clearly different
  descriptions (pitch, pace, manner), so that the model tells them apart.
- `--line` is what the sample says: about 8 s of speech (30 Chinese characters or more, or 20 English words; at most
  150 characters) in the language the speaker speaks, in the mood they mostly speak in. Write one or two full
  sentences, their own lines joined or words in their manner; a string of short exclamations gives a sample of two or
  three seconds, and a shorter line is refused before anything is charged. The clips never say the sample's words; it
  only sets the voice.
- It prints its price first (exit code 3) and is paid within the agreed budget like speech; the same words are never
  charged twice. Put the voices and their price in what you show the user with the clips.
- Listen to the sample (`assets/voices/<id>.sample.wav`). When it does not fit the character, run the command again
  with other words in `--describe`, or with `--take 2` for another voice from the same words: the new voice replaces
  the old one. Settle the voice before the clips: a voice changed later is not the one heard in clips already made.

`materials` (also with `--check`) refuses a list in which such a speaker has no voice, before anything is made or
paid, and names the speakers. With the voices set, every clip in which a speaker speaks takes their own sample, the
first clip included, and the prompt names it ("The voice of customer is @audio2"); the people of a dialogue each have
their own, and no clip waits for another for a voice. A speaker who speaks in one clip only needs no voice. When a
voice cannot be designed (no connected account, the service is not available), stop and tell the user: the clips are
not made without it, and nothing stands in for it.

A project whose clips were partly made before a speaker had a voice goes on as it was, and the run says so in its
notes: for one voice the made clips would have to be made again, which is the user's decision. After the clips are
made, listen across the cuts for each speaker; a model can still raise a voice with the emotion of a line. A first-frame mode that cannot carry the registered voice reports a capability gap before generation. For recurring speakers, use a supported reference-conditioned mode; never discard the voice sample. A clip of several speakers gets each one's sample,
shorter so that they fit the model's reference sounds together; a model that takes fewer reference sounds than a
clip needs is refused before anything is uploaded or paid. Ask the user then: another model only when they name one,
and the voice sample is not left out without them.

### The voice heard in the reference

By default the voice of a person in the reference video is described and designed, never copied. It is taken from
the reference only when the user asks for that very voice in their own words ("use the voice from this video"); a
wish for "a voice like that" or a re-make as such is not this request. Then cut the role's speech from the reference
(`popost video voice sample project --speaker <id> --from <the reference video>`, with `--start`/`--end` where others
speak too) and register it as a recording the user gave (`voice add`): the clips and the narration follow the table
below. A platform voice made from it needs the user's statement (`--consent`) like every recording: ask for it, never
add it yourself. Say in what you show with the inputs and in the delivery notes that this voice was taken from the
reference video at the user's request, in their words.

## One voice for clips and narration

A person has one voice through the whole video: in the AI clips and in a narration over the video's other spans (a
screen recording, a designed scene, footage that was not generated). Nobody is asked for a voice for this.

| The user | The AI clips speak with | The narration of the other spans speaks with |
|---|---|---|
| gave no voice (the default) | a voice designed for the character (`voice design`), set before any clip and sent to every clip the speaker speaks in; a speaker of one clip only speaks with the voice the model gives them | a personal voice cloned from that speaker's speech in the clips |
| named a catalog voice | that voice: its preview is the reference sound of every speaking clip of the speaker | a personal voice cloned from that speaker's speech in the clips (matching the model's rendered timbre and room tone; falls back to that catalog voice if cloning is not possible; used directly only when the speaker is in no AI clip) |
| uploaded a voice | that voice: the upload is the reference sound | a personal voice cloned from the upload, with the user's statement (`--consent`) |

Register the user's choice before any clip of the speaker is made:

```bash
popost video voice use project --speaker host --voice <id> --asked "<the user's words>"   # a catalog voice the user named
popost video voice add project --speaker host --file <the user's recording>              # a voice the user uploaded
```

A catalog voice registered without `--asked` (one you picked) never speaks in an AI clip: `materials` refuses it.

In a mixed video whose AI clips speak, the order is fixed: the narration's voice comes from the clips.

1. Make the clips (`materials`).
2. `popost video voice narrator project --speaker host --fallback default-female` makes the narration voice and
   records it (`production/narration-voice.json`). Whether the AI clips use a designed voice, the model's own or a catalog voice the
   user named as reference, the narration voice is cloned from the speaker's actual speech in the generated clips: the
   first clip's, joined with the spoken stretches of their next clips while it is under the 10 s a good voice needs (a
   voice is made from as little as 3 s, with a note that 10 to 20 s gives a closer one). Video models introduce timbre
   and acoustic drift relative to studio catalog TTS, so cloning from the clips keeps AI and non-AI spans in one voice.
   That speech was generated by a video model and is no real person's: the command makes the consent statement itself,
   for speech of the project's own generated clips only. An upload needs the user's statement (`--consent`, as `voice
   create`); a catalog voice for a speaker in no AI clip is used as it is. Before the clips are made it makes nothing
   (exit code 4: run it again once they are). From a clip in which others speak too it takes only the speaker's own
   lines, at the times `popost video speech-check` measured them: run the speech check first (exit code 4 says so
   when it is missing). When the voice cannot be cloned (no account, under 3 s of the speaker
   speaking alone, the platform refuses, no statement for an upload), it records the `--fallback` catalog voice (or the
   user's named catalog voice automatically when there is one) with the reason: choose the one that fits the speaker.
   Making a voice charges nothing; the new personal voice is listed by `voice list --scope mine`.
3. Write `"voice": "speaker:host"` in the fill, and in the voice plan with the other inputs
   (`popost video inputs voice project --speaker host --voice speaker:host --fill fill.json`). Shown before the clips,
   it is the voice of host's clips, priced with the default voice; making it later asks nothing again.
4. `popost video template fill ... --speak`: only the lines of the spans that are not AI clips are spoken, in that
   voice. A clip whose speech lines each name their `beat` owns those beats only, so a line beside them (before a
   picture-in-picture speaks, after it has finished) is spoken too; any other AI clip keeps the lines that lie mostly
   in its shots, and a line that only touches it at a cut is spoken. A warning names a line that falls on an AI clip
   made without speech: nobody says it. Its notes say which voice spoke, and a fallback with its reason: put them in the delivery notes.

`template fill --speak` (and `retarget --speak`) refuse a narration voice that belongs to no speaker while people speak
in the clips: the video would have two unrelated voices. A narrator who is another person than everyone in the clips
gets a voice of their own (`voice use project --speaker narrator --voice <voice>`, then `"voice": "speaker:narrator"`).
A wholly AI video has no narration of this kind: `--speak` stays refused there.

## Does the finished video say the script once: the sound track check

Every clip can say its line and every cut can lie in a pause, and the video still says a phrase twice: one use of a
take ends with the words the next begins with. After the render:

```bash
popost video speech-check project --final final.mp4                    # prices the transcription: exit code 3
popost video speech-check project --final final.mp4 --confirm --max-credits <left>
```

It hears the render once (the same sound is never paid twice; `readback` does this check too when it hears the
render) and holds the words, in order, against the lines the timeline plays: the lines of every speaking clip a use
sounds, and the voice-over. Each finding has the second of the video, the segments playing then, the clip files and a
fix:

- `repeat`: words heard twice in a row where the script says them once, or a line heard again later;
- `missing`, `cut`: a line of the script not heard, or heard without its start or end;
- `extra`: words no line has.

An error is the edit's: exit code 2, fix the project (never the receipt) and render again. A warning is the clip's own
(it was measured saying the same: a model-output limit for the delivery notes) or words where no line plays (sung
words, a sound effect). A recogniser's slips are tolerated: homophones, a dropped particle, numbers written another
way. `replication check --artifact` refuses a speaking video without this check of that very file.

The repair is in the project, not in the files. **Never cut a speaking clip with another tool**: keep the whole take
and let each use play its lines, `"follow": { "from": a, "until": b }` (`video-project.md`); `template fill` writes
these when several shots play one take.

## Did the clip say its lines: the speech check

A model speaks the lines of its prompt, but not always all of them, and not exactly in their slots. After speaking
clips are made, and before the fill or the build:

```bash
popost video speech-check project                                     # prices popost.ai's transcription: exit code 3
popost video speech-check project --confirm --max-credits <left>
```

Never skip it. Each clip with a script is transcribed once (the user's own transcriber, the local one, or
popost.ai's, priced first), and its measurement is written into its receipt as soon as it is made. A dropped connection, a timeout, a
5xx or a failed upload is tried again by itself (three tries, 5 s and 20 s apart; the same sound finds its job again
and is never paid twice). When a clip still fails, the command stops with exit code 2 and says which clips are
`measured` and which are `left`: run the same command again; it prices and hears only the clips left. The captions,
the mix and the checks of the cuts then follow the measured times. `popost video render` refuses a project that
plays a speaking clip without a measurement of the clip as it is now (exit code 2, naming the clips and this
command). When nothing can measure speech here (no account connected or a balance that does not cover it, no
local transcriber, no transcriber of your own) it is a warning instead, with the ways to measure it in its `fix`: the render, `readback` (`clipSpeech`) and the delivery notes say the captions and the cuts follow the
asked slots. `render --draft` renders a project whose clips are not measured yet, as a draft to look at: it is never
delivered (`compare` and `readback` say `deliverable: false`); render again without it once they are measured.

The words are held against the script: a clip that says less than 80% of its words is reported
(`speech-not-as-written`) with what is missing, and a clip that says words its script does not have, at its start or
end too, or a run twice, is reported with their seconds (`words-not-the-script`). Each clip's `words` in the output is
that computed finding (`passed` or `failed`); a review cannot declare it. Every check of a clip says apart a word heard twice ("said twice") and a
word said as another ("said differently: A → B") from words missing or added: the first two are in the clip, so
disclose them as a model-output limitation and let the caption say what the clip says when the meaning changes.
`speech-check` also records each clip's speech observation from the words it heard, which the build, the cut checks and
the lengths that follow speech read. Explain the required repair and apply the shared [authorization policy](onboarding.md):
continue with the exact `materials --approve-unplanned <key>` only when that repair and price are already covered;
otherwise obtain authorization first. Keep the failed result and receipt. The measured word times go into the clip's receipt: the mix lowers other
sound on what was really said, and `template fill` puts the caption of each spoken line on the time it was said and
makes the shots that sound the clip last until its last word (`video-templates.md`, "A fill").

## Sound effects: the `sfx` item

An effect is an audio track of role `sfx`, placed by the frame its file starts on:

```json
{ "id": "sfx-1", "type": "audio", "material": "audio-whoosh", "role": "sfx", "at": 48, "gain": -6, "cue": "title slam" }
```

- `material`: an audio material (`{ "id": "audio-whoosh", "kind": "audio", "file": "assets/sfx/whoosh.wav" }`).
- `at`: the frame of the video the effect starts on (an integer, inside the video). It plays to the end of its file;
  `during` instead of `at` places it on a span as any audio track, and with both, `at` is its start and the span its end.
- `gain`: its level in the mix, in dB (default 0). It sits above the music and below speech: while the voice-over or
  a person of a clip speaks it comes down 6 dB, ramps of 0.2 s.
- `lead: true`: the effect is the lead of its moment and keeps its level under speech.
- `cue`: the event it was placed for, for the record; `fadeOut` as on any audio track.
- In a project made from a reference, an effect's file has a record of where it came from like any other sound
  (`<file>.sfx.json`, written by the command that brought the effect in).
- The effects catalogue lists free effects (CC0) by name and use, served from popost.ai's public storage:
  `popost video sfx list`, `sfx get`, `sfx place` (effects placed by rule on the scenes' cues, transitions and
  caption reveals, following the reading) and `sfx extract` (effect sounds taken from the reference, for the user's own
  re-make only). Read [video-sfx.md](video-sfx.md) before placing effects.
