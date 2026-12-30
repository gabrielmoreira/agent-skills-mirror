# Video tools and common failures

For AI-generated video clips, follow [the execution/audio contract](execution-contract.md): required speech (including offscreen narration) and background music come from the video model. Never schedule TTS for these clips, or the standalone music service unless the user asked for generated music themselves ([video-sound.md](video-sound.md#generated-music)), and never ask the user to upload or record a voice. A voice the user uploads or names (a catalog voice, registered with their words) is the clips' native voice reference; actual user-uploaded music replaces only the music. A narration request, a catalog voice you picked, `--voice-asked`, an old music plan, or model imperfections do not create an exception. Non-AI footage retains its existing audio workflow; in mixed projects apply this rule only to the AI spans, and a narration of the other spans speaks with the clips' voice ([one voice for clips and narration](video-sound.md#one-voice-for-clips-and-narration)).

`popost video` needs ffmpeg and a Chrome or Chromium; everything else is an optional tool that you or the user
plug in through an environment variable. `popost video doctor` says what is there:

```json
{ "ok": true, "ffmpeg": "7.0.2", "browser": true,
  "tools": { "readText": null, "transcribe": "popost.ai", "speak": "popost.ai", "generate": null, "music": "popost.ai" }, "hosted": { ... } }
```

`"popost.ai"`: the connected account does it (the default once `popost auth login` has run); a variable name: a tool
of the user's own, which goes first; `null`: neither. Without an account `doctor` says under `connect` to connect
first. `music` (generated background music) is `"popost.ai"` with an account; it is only for a user who asks for
generated music themselves ("Generated music", `video-sound.md`).

## Programs

### Check the installation before testing a reference

Use the CLI that came with the installed Skill, especially for a feature-branch test build; do not replace it with
the published npm release. Record its branch and commit as well as `popost --version`: a test branch may retain the
published version number. A source checkout needs `npm ci && npm run build:skill` from the repository root. Node
must satisfy the repository's engine requirements. Then run `popost video doctor`: ffmpeg and Chrome or Chromium
must both be available. If either is missing, install it or set its program path in the table below, then rerun
`doctor`. ffprobe is not required. A successful `doctor` checks program availability, not reference-reading quality.

Follow the shared [dependency policy](onboarding.md#prepare-dependencies-for-the-next-useful-result). Within existing
installation authorization, prepare only a missing tool needed now. For example, on macOS with Homebrew selected,
`brew install ffmpeg`; on Windows with winget selected, `winget install --id Gyan.FFmpeg.Shared -e`; on Linux use the
host's package manager. Verify `ffmpeg -version` in the CLI's environment. Reuse an installed compatible Chrome or
Chromium; otherwise use its official installer or the host's supported browser package, set `POPOST_CHROME` to its
actual executable if discovery needs it, and rerun `doctor`. Do not install every platform's tools or a new package
manager merely to run these examples. System changes outside the agreed preparation scope require a decision.

No mandatory Python, uv or WhisperX setup comes with video replication. Prepare a selected local model only when
that capability is needed and the user chose its preparation scope, including substantial downloads. A cloud quote
or login is not permission to run a paid capability test. For images used in videos, follow the
[Skill's image service selection and balance rule](../SKILL.md#image-service-selection-and-insufficient-balance).
When the user selects an Agent image tool, use its [prepare/complete workflow](providers.md#宿主) and import
the completed asset. Use the user's chosen video generator for video clips.

The text reader, transcriber, speaker and generator are optional and installed separately. A `null` entry means
that capability is unavailable, rather than a broken core installation. Verify only a capability this task needs on
a short input, under the existing preparation and fee authorization: the first run may need model downloads. Installing a tool without its model files is
not enough; verify a real output before using it in a reference test. Keep existing user-selected tools and billing
providers when diagnosing an unrelated failure.

Render-browser operations have a 30-second deadline and name the stage that stopped responding (for example,
preparing a scene or capturing a frame). Inspect that stage and its assets instead of changing providers. Each local
video job owns its temporary Chrome process and closes it on completion or failure; a stopped graceful shutdown is
terminated through that owned process handle. Screenshot capture waits for the browser to paint the requested frame.

| Variable | What it names | Default |
|---|---|---|
| `POPOST_FFMPEG` | the ffmpeg program (ffprobe is not needed) | `ffmpeg` on PATH |
| `POPOST_CHROME` | the Chrome or Chromium that draws frames and records pages | found in the usual places |
| `POPOST_RENDER_PAGES` | how many browser pages draw frames side by side | by the size of the job |
| `POPOST_VIDEO_WORK` | where caches and scratch files go (a voice's measured pace, test renders) | `.popost/video` under the working directory |
| `TMPDIR` | temporary files (frames, audio); point it at a disk when `/tmp` is small | the system's |
| `POPOST_VIDEO_CACHE_MAX_MB` | the size cap of one project's frame cache (`.cache/video`), in MB | `2048` |

## What a project keeps on disk, and what cleans it

A project keeps three things only to save work. Each is made again when a command needs it, so none of them is part
of the project: leave `.cache/` out when you copy, archive or hand over a project.

| Where | What | How it is bounded |
|---|---|---|
| `.cache/video/<key>/` | the frames of each video material the timeline shows, as pictures (a long clip at full size takes gigabytes) | every build removes the frames of clips the project no longer has (another file, size or date); a whole `render` removes what it extracted once the MP4 is written; above the cap the least recently used directories go; anything unused for a day goes |
| `.cache/render-chunks/<set>/` | the shots of the last render with each size and setting | each render keeps only the shots it used; a set no render used for a day goes |
| `.studio/drafts/<hash>/` | the media of a draft made for a desktop editor | removed by `popost video clean` |

Nothing is removed that an open Studio or a running render shows, and after a render the next `render`, `frame` or
Studio extracts what it needs again by itself (the kept shots are still reused). When the frames one timeline shows
are alone larger than the cap they stay, and the command says so once as a `warning` in `problems`: nothing is to
correct. `popost video doctor`, run in a project, prints what its caches take (`cache`).

```bash
popost video clean project                 # remove this project's caches now
popost video clean --all ~/videos --dry-run   # every project below a directory: what would go, and its size
popost video clean --all ~/videos             # the same, removed
```

`clean` prints one JSON document with the bytes freed per project. It removes only the three caches above (each
directory only when it holds nothing but what the engine wrote there): never a video, a material, `ref/`, a receipt
or `.studio/cloud.json`. `--all` looks up to six levels below the directory, passes over `node_modules` and `.git`
and follows no link. Projects made with a version before the automatic clean-up may hold many gigabytes of old
frames: run `clean --all` on the directory that holds them once.

## Paying for popost.ai under the shared authorization

[Onboarding.md](onboarding.md#plan-query-authorize-execute) owns account selection, cost explanation, authorization,
repair coverage, reservations and recovery for both image and video work. Reuse an existing commission or standing
authorization within scope. Login and an available balance establish access, not spending authority.

With a selected connected account, transcription/voice-over use Popost by default; the built-in generator supplies
supported clips/images and the music service makes a track only when the user asked for generated music. Explicit user-selected
adapters take precedence. `music make` and `music separate` are outside every budget and standing authorization: each
needs the user's own request and their yes to its price (`--agreed`). Read live account/model information for availability, plan access and prices rather than
promising a fixed tariff or a subscription entitlement.

- Cover needed paid reference analysis before running it. `popost video describe reference.mp4 --out ref --project
  project` without `--confirm` reads its exact price (transcription and sound analysis together) without running
  anything; `popost video transcript reference.mp4 --quote` prices the transcription alone. That analysis may already be included in the commission; otherwise agree an
  initial analysis stage. A known speech-free reference needs no paid transcript just to start.
- After reading the reference, show the remaining work and its estimate: narration only when needed (`video voice
  quote --voice <voice> --text "<script>"`), any necessary pace calibration, clip/image generation (`video generate
  --models` exposes current clip rates), music and any covered quality-repair allowance. Reuse accepted assets.
  Keep estimates distinct from measured usage; refine the plan without repeating consent for covered work.
- Every project request carries its task ID (`production/task.json` for video, `projectId` for image posts), title
  and Agent session. `popost usage --dir P --title "<title>"` names its account-page line, "Task: <title>".
  `popost usage --dir P --budget N` reads booked net credits/items and `budget.left`, including paid clips from an
  interrupted run and refunds. If usage is unavailable, retain receipts and uncertain reservations; missing usage
  or a timeout is not evidence of no charge. The clip record is not a server-wide budget.
- Every paid command (`transcript`, `describe`, `readback`, `plan --voice`, `template fill --speak`, `retarget --speak`,
  `voice speak`, `music make`, `upscale make`, `materials`, `generate`) keeps `--confirm --max-credits N`, with a finite allocation
  that fits the commission after actual charges and pending reservations. For parallel work, reserve the batch
  once and give each command a non-overlapping allowance; do not hand every process the same remaining budget.
  `transcript`, `describe` and `voice create` also need `--project P` for their task attribution.
- A price confirmation exits 3 without submitting that blocked operation. Apply existing scope/cost coverage and
  continue with the request cap if the account can cover the price. A clip outside its recorded plan remains
  blocked with `reason: "unplanned"` until an exact covered key is passed to `--approve-unplanned` (below).
- For new clips, follow the [Skill's video balance rule](../SKILL.md#insufficient-balance-for-new-video-clips)
  as soon as a live quote exceeds the current balance, or when submission returns `INSUFFICIENT_CREDITS`.
  For other operations and for authentication or permission errors, see [onboarding](onboarding.md#exceptions-and-delivery).
  Reconcile ambiguous requests under their original keys before any new paid submission.
- A paid video request whose answer is lost (dropped connection, timeout) is asked again under the same key a few
  times by the command itself. When its error still says the outcome is unknown, running the same command again is
  safe: it sends the same key, which is never charged twice.
- A paid track or line whose download fails is tried again too; when its error says it is paid for, run the same
  command again: it downloads it again (from a new link) without a new charge.

## Tools

With a connected account, `popost video voice list` shows the live voice catalog; use `popost:default-male`,
`popost:default-female` or `popost:VOICE_ID` (recommended over a speaker of your own) and follow
[people and shared voices](video-performers.md). Listing and quoting are free. The defaults speak with a voice that is
free for a limited time while the catalog shows one, which it does to accounts with a current plan (`paid-male` / `paid-female` name the paid defaults). A paid voice
comes with the time of every word, so a spoken fill needs no transcriber to time its captions; a free one is timed by
a transcriber on this machine, else by popost.ai's transcription at a price shown first (`--no-word-times` goes without). `popost video voice create` makes a personal
voice from the user's own recording (with their consent, on a paid plan; same page). `popost video voice design`
gives a speaker of several AI clips one voice before any clip is made, designed from a description of the character
(priced first; [video-sound.md](video-sound.md#one-voice-per-character-the-voice-sample)). `popost video voice narrator`
gives the narration of a mixed video the voice of its AI clips: cloned from them once they are made, or the voice the
user gave ([video-sound.md](video-sound.md#one-voice-for-clips-and-narration)). Provider credentials and clone ids
stay on the server.

Who transcribes, in this order: a transcriber of the user's own when `POPOST_ASR_CMD` names one; else the local
transcriber when it was prepared on this machine (below); else popost.ai's with a connected account, which is what a
new user gets and the recommended way (nothing to install, the most accurate text); else nobody, and speech is left
out. `popost video doctor` says which (`tools.transcribe`: the variable, `"local"`, `"popost.ai"` or `null`), and so
do `describe` and `transcript` (`transcribe`). With popost.ai's:

```bash
popost video describe reference.mp4 --out ref --project project                # free: the price of the whole reading, exit code 3
popost video describe reference.mp4 --out ref --project project --confirm --max-credits <left>   # within what is left
popost video transcript reference.mp4 --quote                                  # free: the transcription alone, its seconds and credits
```

`--quote` prints `seconds`, `credits` and `next`. A command that needs no speech can say so with `--no-speech`
(`describe`, `readback`): nothing is transcribed or paid. popost.ai transcribes at most 30 min of sound. A long one
writes a line on stderr every 30 s while the command waits (at most 30 min); when the command stops before it is done,
run it again: it waits for the same job instead of starting a new one. After a transcription that failed, running the
command again starts one new job.

**The local transcriber** hears on this machine, on the CPU, with no account and no charge, and sends nothing
anywhere. It is not part of the package; one command sets it up, and no other command downloads anything:

```bash
popost video transcriber prepare          # once, with the network: about 1 GB into ~/.popost/transcriber (POPOST_HOME moves it)
popost video transcriber prepare --light  # about 170 MB: one model only; weaker on English words and names
popost video transcriber status           # what is there, and which transcriber the commands use now
popost video transcriber remove           # deletes it; the commands use popost.ai's again
```

`prepare` installs the speech runtime `sherpa-onnx-node` (Apache-2.0) from the npm registry and downloads the models
from their release page, each checked against its SHA-256: Qwen3-ASR 0.6B (Alibaba Cloud, Apache-2.0) writes the
text, SenseVoice Small (FunAudioLLM, FunASR Model Open Source License 1.1) gives every character its time, Silero VAD
(MIT) finds the stretches of speech. A download that stops goes on where it stopped when the command is run again;
`POPOST_TRANSCRIBER_MODELS_URL` names a mirror that serves the same files. It needs `tar` (with bzip2) on the machine
and a system the runtime has a build for (Linux and macOS on x64 and arm64, Windows on x64). Run it when the user
wants transcription without an account or without credits, with their word: it is a large download. Expect a
20 to 50 s video to take 10 to 25 s on four CPUs. Its times are about as close as popost.ai's on clear speech
(within 0.1 s); its text has more wrong characters under music and on names, so check the lines against the captions.

**Without credits nothing stops.** When the account's balance does not cover what `describe` would ask popost.ai
for and no local transcriber is prepared, `describe` does not fail: it does everything that is free, leaves out
what it could not pay (the sound analysis first, then the transcription), charges nothing, and says so in `leftOut`
with the ways forward in this order: credits (the pricing page, recommended), `popost video transcriber prepare`,
or the lines taken from the captions or the user. Tell the user those, once. An account that can pay sees the price
first (exit code 3) as always. `--no-sound-analysis` (`describe`) says the same for the sound analysis alone: the
sound is still measured here (tempo, onsets, breaks), nobody listens to say what the music, ambience and effects
are, and nothing is paid for it.

The whole contract for services of the user's own, capability by capability, is in [own-services.md](own-services.md).

Each variable holds a command line: the program and its first arguments, split at spaces (so no spaces inside a
path). The engine adds the arguments below, waits for the command to end, and reads the file it wrote; a non-zero
exit is a failure, reported with the last lines of its stderr. Which model or service runs behind a tool is the
tool's business. Examples to start from (a text reader on RapidOCR, a speaker on sherpa-onnx with Kokoro), each with
its setup and its voices, are in the repository, not in the installed package:
https://github.com/PopostAI/popost/tree/main/skills/popost/tools/video . For transcription without an account use
`popost video transcriber prepare` (above) instead of a tool of your own.

| Variable | Called as | Must write |
|---|---|---|
| `POPOST_OCR_CMD` (text reader) | `<cmd> <list.json> <out.json>`; list.json is `[{ "frame": 120, "file": "/abs/000120.jpg" }]` | out.json: `[{ "frame": 120, "lines": [{ "text": "...", "confidence": 0.97, "box": [x, y, w, h] }] }]`, boxes as fractions of the frame |
| `POPOST_ASR_CMD` (transcriber) | `<cmd> <audio.wav> <out.json> [language]` | out.json: `{ "language": "zh", "words": [{ "text": "...", "start": 1.02, "end": 1.16, "confidence": 0.99 }] }`, times in seconds |
| `POPOST_TTS_CMD` (speaker) | `<cmd> <text.txt> <out.wav> [voice] [speed]` | a WAV at out.wav; optionally `<out.wav>.words.json`: `{ "words": [{ "text", "start", "end" }] }` in seconds |
| `POPOST_GEN_CMD` (generator) | `<cmd> video\|image <request.json> <out-file>`; request `{ "prompt", "seconds"?, "aspect"?, "images"?, "videos"?, "audios"?, "firstFrame"?, "lastFrame"? }`, references and frames as paths (frames only without references) | the clip or picture at out-file, and one JSON line on stdout: `{ "credits"?: number }`. To have a price agreed first: nothing made, `{ "confirm": { "credits": n, ... } }` and exit code 3; such a tool answers a request with `"priceOnly": true` that way whatever its budget. A failure may add `{ "error": { "code", "retryable"?, "reason"?, "refundedCredits"?, "sound"? } }` ("sound": true: a content refusal of the reference sound) (with its non-zero exit code): `materials` gives refunded credits back to its budget and does not send that request again in the same call |

- What they change: a text reader lets `describe` read the captions (the beats) and `readback` check the render; a
  transcriber reads what is said (spoken beats) and times a voice's words; a speaker makes the voice-over
  (`plan --voice`, `template fill --speak`); a generator makes clips and pictures from prompts with
  `popost video materials` (every call may cost money: the tool must price and limit it; the built-in one below
  asks before it charges).
- For a custom tool, the voice argument is passed to the speaker as it is: the README beside the tool that `POPOST_TTS_CMD` names says
  which voices exist (for a male voice, pick one it calls male). `POPOST_OCR_JOBS` runs several readers side by side (default 1).
- `POPOST_CPUS=2` keeps all video work to two processors (ffmpeg threads, Chrome pages, tool threads, parts run side
  by side); unset, it is what the process may use (its affinity and its container's CPU quota), and `popost video
  doctor` prints it. Tools get it as `POPOST_TOOL_THREADS` (at most 4) unless you set that yourself.
- `POPOST_LLM_URL`, `POPOST_LLM_MODEL`, `POPOST_LLM_KEY` configure a model for `plan` without `--dry`,
  `template see` and `scene write`. An agent that writes the fill and the scenes itself does not need them. A key
  is never written to a file or printed.

## Measuring one move

`describe` measures the curve of the main moving element of every shot that moves throughout (at most six shots,
four seconds each) and writes it into `ref/shots/NN.md` under "Motion events". For any other element, or to hold
your render against the reference, measure it yourself:

```bash
popost video measure curve reference.mp4 --from 2.1 --to 3.4 --roi 0.3,0.1,0.4,0.8   # a region as fractions of the frame (or pixels)
popost video measure curve reference.mp4 --track shot-03-event-1 --reference-dir ref  # a path of ref/tracks.json: its box and its frames
popost video measure curve final.mp4 --from 2.1 --to 3.4 --roi 0.3,0.1,0.4,0.8       # the same region of your render
```

- `--from` is a moment before the move starts, `--to` one after it has come to rest; `--roi` holds the thing's whole
  path and nothing else that moves. The ground is taken from the region's border (a flat ground) or, when that is
  not one colour, as what stays put over the span.
- `moves[]` (the largest first): `start`, `end`, `duration`, `frames`; `from` and `to` (the centre, fractions of the
  canvas); `distance` (canvas widths) and `peakSpeed` (canvas widths a second); `overshoot` and `anticipation` (percent
  of the move); `turns` (how often it turns back before it rests) and `bounces`; `settle` (seconds until it stays
  within 2% of rest); `squash` (`stretch` and `squash`: its height over its width against the same at rest, at its
  tallest and its flattest); `fit`: the closest easing by least squares, its `error` (0.02 is close, 0.1 loose) and
  the next two families. `pulses[]`: a stretch that returns to where it began.
- The eases: `linear`, `power1`-`power4` with `.in` `.out` `.inOut`, `sine`, `expo`, `circ`, `back.out(s)` with its
  overshoot amount, `elastic.out(1,p)`, `bounce.out`, and `spring(damping,stiffness)` (damping 1 never overshoots,
  0.5 overshoots by 16%, 0.2 rings). `fit.ease` is the name the Skill's motion helper takes; `fit.gsap` is GSAP's
  (`gsapExact: false` when GSAP has no such curve and the nearest built-in is given).
- `sentence` says the first move in words; `moves[].paste` has it ready to paste: `helper` for a scene drawn by
  `render(seconds)` with the motion helper, `gsap` for a GSAP timeline.
- What it cannot see: the last fifth of a long ease-out moves a thing by a pixel or two, so `power3.out` over 1 s can
  come back as `power2.out` over 0.8 s (the same curve to a pixel); two things in one region are followed as one box.

## Generated music

Only when the user asks for generated music in their own words; never proposed, quoted or made by default, whatever the
reference has (`video-sound.md`, "Generated music"). `music plan --music generated`, `music quote` and `music make`
refuse without those words (`--asked "<their words>"`; once the plan records them, the other two read them there). The
other rules of a video's sound are there too (R1 to R5): one music source at any moment, the user's own file first, else
the reference's own music kept as it is when nobody speaks over it, else none.

The track needs a connected account and is paid in credits by its length; the quote is the price. `music make` needs the
user's yes to that very price (`--confirm --max-credits <the price> --agreed "<their words>"`): the budget agreed for the
video does not cover it, and without the yes it stops with exit code 3. Record the request before any clip is made, and
put the `show` lines it prints, with the price, into the cost overview at the end of step 1 (video-step-1-read.md):

```bash
popost video music plan --project project --music generated --style "<the agreed style>" --asked "<their words>"
```

- Style, in plain words: genre, mood, tempo, instruments. The reading gives the reference's (`style` in
  `sound.json`, from the sound analysis); say where it comes from and let the user change it. Never the name of an
  artist, a band, a song, an album or a label, and no lyrics: such a description is refused.
- With a voice-over: instrumental, under the voice (18 dB lower). Without one: at its own level.
- When popost.ai's generator is not available (the quote answers HTTP 503 and charges nothing), `music plan` records
  no generated bed and says so in one line (`unavailable`), `music quote` prints `"available": false`, and
  `materials` repeats the line in its notes. Say it once to the user; their own file still works. Do not ask again
  and again: nothing waits for the generator.
- Music breaks: where the reference's music stops for a moment (a drop, a tape stop), the bed stops too. A plan with
  a bed records the reading's breaks (`breaks`, listed in `show`), and `template fill` writes them on the music track
  as `"gaps": [[from, to], ...]`, seconds of the video, silent with short fades. `--breaks none` plays the bed
  straight through, `--breaks follow` brings them back (`video-sound.md`, "Music breaks").

The user may say no to the music and still have the video. No music is generated that the user did not agree to
there, or later with a clear yes to its style and price. `materials` reads the plan: every clip is asked for without
music, except a clip under an exception the plan records (`video-sound.md`, "Exceptions"). Clips made before the
music was decided are not made again (that is a purchase): the bed is mixed under them as they are. Never take the
music out of the reference. In step 6, once `template fill` has given the video its length, run `make` (it takes the
length from the project), add `"sound": "assets/music.mp3"` to fill.json and run the same `template fill` again
(lines already spoken are not paid again). A refused description may be rewritten and run once more without asking,
at the same price; another style, or a new track because the length changed, is a new purchase to confirm, as for a
generated clip. In the delivery notes say which music was made (the prompt's words, its length, under the voice or
alone), what it cost, and that the user can swap or remove `assets/music.mp3` in the Studio or their editor.

```bash
popost video music quote --project project                      # or --video FILE / --seconds N with --asked "<their words>"; free
popost video music make --project project --prompt "<genre, mood, tempo, instruments>" --out project/assets/music.mp3   # the price: exit code 3
# only once the user said yes to it: the same command with --confirm --max-credits <the price> --agreed "<their words>"
# --no-wait: send it and go on; the same command again picks the track up ("pending" until it is there), not charged twice
```

- `quote` prints `{ "ok": true, "available": true, "seconds", "credits", "model"?, "maxTrackSeconds"? }`: the tier
  that will make the track and the longest track it makes. The length is the video's, rounded up to a whole second,
  at least 3: `--seconds`, or the length of `--video` (a video file), or of `--project` (its `video.json`). A length
  over the longest track popost.ai makes (180 s when it last said) is refused with exit code 2 and `maxSeconds`, the
  platform's own number: ask for that much or less (music for that part, faded out at its end; say so), or leave the
  music to the user's file. `make` without `--seconds` and `--video` takes the project's (`--project`, else the
  project around `--out`).
- `make` prices first: without `--confirm`, or with a price above `--max-credits`, it ends with exit code 3 and
  `confirm` (`items[0]`: `"kind": "music"`, `what` with the tier, `credits`, `seconds`) and charges nothing. Otherwise
  it asks for the track under the project's task, waits (a line on stderr every 30 s, at most 15 min; stopped before
  it is done, the same command waits for the same job), writes the MP3 to `--out` and prints `{ "ok": true, "file",
  "seconds", "chargedCredits", "instrumental", "track"?, "short"?, "next" }`. Instrumental unless `--vocals`; under a
  voice-over always instrumental.
- popost.ai returns a whole track, asked for instrumental music and a length in words, so it can be longer or shorter
  than asked. When 4 s more cost the same credits, `make` asks for them; a track longer than the video is cut to the
  video's length with a 1 s fade-out, and `track` (also in the receipt) gives the length it came with. `seconds` is
  always the length of the file as measured, never the length asked for.
- `short: { "seconds", "missing" }` (and a line on stderr): the file is still `missing` seconds shorter than the
  video, so that much of its end would have no music. Tell the user, then order a longer track (`--seconds` with the
  number the line gives: a new order, priced and agreed anew) or end the video with the music (shorten its last scene
  by `missing`). `check` and `render` warn too while the music ends more than 1 s before the video; when the video
  ends without music on purpose, record it: `music plan --project project --silent-end "<the reading's or the user's
  words>"`.
- The prompt says what the music is like, in at most 2000 characters: genre, mood, tempo, instruments. A prompt that
  names an artist, a band, a song, an album or a label, quotes lyrics or asks for something harmful is refused
  (`problems` at `--prompt`, with `fix` and, when popost.ai has one, `suggestion`) and not charged: run `make` again
  with the rewritten prompt, at the same price.
- The same command again does not pay twice: the receipt beside the track (`music.mp3.music.json`) names the paid
  job, so the file that is there is kept (`"kept": true`, `"chargedCredits": 0`) and a deleted one is downloaded
  again. Another prompt, length or `--vocals` is another track, priced and agreed as a new one. A track that failed
  (`popost.ai could not make the music`) was refunded; the same command again asks for a new one.
- In the video: `"sound": "assets/music.mp3"` in the fill (video-templates.md). It lies under everything: 18 dB
  lower while a line of the voice-over or a person of a clip speaks, at its own level in the pauses and without
  speech, and away altogether under a clip with music of its own. A video that became a little longer or shorter
  after the track was made keeps it.
- `popost usage` lists the track under the video's task as an item of kind `music`, with its `seconds`.

## A higher delivery resolution

With a connected account, a finished video can be raised to 720p, 1080p or 2k on popost.ai: the picture is rebuilt
with more detail, not only made larger. It is the way to deliver at 1080p a video whose clips were generated at 480p
or 720p, which costs far less than generating the clips at the higher resolution. It is one more paid command of the
money rule, priced by the video's length (in units of 10 s, rounded up) and the target; the quote is the price.

- Offer it with its quote when the user asks for a higher resolution than the project renders at, or when the cost
  overview of step 1 names a delivery resolution above that of the clips. Never run it unasked: it is a purchase.
- It is the last step: run it on the video the user has accepted (or on the final render when they agreed to it
  beforehand). A change to the video after it means a new render and a new purchase.
- The target must be above the video's own resolution (`--to` is refused otherwise, nothing charged). The source is
  an MP4 of at most 5 minutes and 500 MB.
- The result has the same length and sound and at most 30 frames a second. Its short side is the target (720, 1080
  or 1440 pixels); the answer gives `width` and `height`. A `note` says when its shape is a little off the video's:
  look at it then. Look at a few frames of the result in any case (faces, small text, the product) before the
  delivery, and deliver the video as rendered beside it.
- It takes several minutes for a minute of video. `--no-wait` returns at once; the same command again picks the
  result up, never charged twice. A job that fails is refunded.
- When the service is not available (`"available": false` on the quote), say so once and deliver the video as it is.

```bash
popost video upscale quote --video project/out/video.mp4 --to 1080p      # free
popost video upscale make --video project/out/video.mp4 --to 1080p --out project/out/video-1080p.mp4 --confirm --max-credits <left>
```

## Sound effects

Free sound effects (CC0) come from the Skill's catalogue, not from the reference: `popost video sfx list` finds them by
cue name, `popost video sfx get <id> <project>` brings one in with its record, and a material that names an effect
by id is fetched at render. Nothing is paid. How to choose, place and level them: `video-sfx.md`.

## Generated clips

### Bring a video provider

Once the user selects their video provider, check that its model supports the required reference inputs, clip
lengths and aspect ratios. For a paid adapter, verify its billing terms, quote, billing unit, available budget and
resumable task contract before submission. Set `POPOST_GEN_CMD` to the adapter command. Configure the API key in
the adapter's credential store or environment. The user can identify the service by name in chat and enter the
key in their credential settings.

Use `popost video materials ... --check` first, then let `materials` invoke the adapter per clip. Popost owns the
reference analysis, requests, product and cast constraints, timeline, render, final review and editable Studio.
The adapter makes one requested asset at the output path. Import previously made clips as existing footage
and record their original source.

Set `POPOST_GEN_FRAMES=true` only if the external adapter sends `firstFrame` and `lastFrame` as exact frame constraints
and the model it uses supports them. Set it to `false` for a references-only route. The CLI rejects exact-frame
requests when support is disabled and warns when undeclared. A picture added to an ordinary reference list does
not lock the first or last frame. Use a single generation for continuous action within the model's limit, or split
at a reference cut that motivates the new framing.

`materials` reports the selected route, returns a provider task when supplied, and writes
`<clip>.material.json` when it generates footage, binding the provider route and request to the produced media hash.
Keep these records with the project and match the clips actually used by `replication timeline` at delivery.
Preexisting footage without a receipt has unknown generation provenance. Popost usage records Popost charges;
verify external charges with the external provider's receipts.

`popost video materials requests.json --out project --template template --confirm --max-credits <left>` makes the clips and
pictures of a list through the selected generator (`POPOST_GEN_CMD`). The `--check` flag only reads the list.
Independent clips and pictures run concurrently, and a clip that needs another clip waits for that input.
By default the command waits for the files. Use `--no-wait` to return while they are being made.

**Do not wait for generation.** A clip takes minutes, a picture or the music about one. Right after the user agreed to
the plan and its price, send the clips and pictures with `--no-wait` and the music with `music make ... --no-wait`, then do the steps that
do not need them (scenes, captions, the voice-over, the timeline with the clips' places). `--no-wait` returns at once
with `pending` (the files being made, paid for when sent) and `queued` (the files sent once what they start from is
there). Run the same command again (with the same options) before the clips are placed or rendered: it picks up what is
ready, sends what was queued, and says what is still being made; nothing is paid twice. `pending` lists the pictures
with the clips. Leave out `--no-wait` only when the list is one picture the next step needs and there is nothing else to
do meanwhile.
`--template` gives the lines people say their times (below) and holds the list to the template's on-camera beats. A file
that exists is never made again, so running it twice costs once, and what each file shows goes to
`project/materials.json`. Paid generation follows the money rule ("Paying for popost.ai") and the agreed clips ("The
built-in generator").

**The user sees the inputs first.** A paid run starts only once the user confirmed what is sent (video.md, "Inputs
first"); until then `materials` (and `generate` for a file of a project, and the paid voice commands) print
`{ "ok": false, "confirm": { "reason": "inputs", "pending": [...], "sheets": [...], "summary": "..." }, "next": "..." }`
and exit with 3, nothing charged:

```bash
popost video inputs voice project --speaker narrator --voice popost:default-female --fill fill.json   # the voice plan, when the video has a voice
popost video inputs show project --requests requests.json [--template template] [--lang zh]          # free: sheet, summary, voice sample
popost video inputs confirm project --quote "<the user's words>"                                      # after they answered the one message
```

`show` takes the anchor options of `materials` (`--anchor-image`, `--character`, `--no-anchor`) and composes every
request with the code `materials` sends it with; it writes `production/inputs/input-sheet.jpg` (needs the local
browser; without one it names the pictures to show one by one), `summary.md` to paste and `summary.json`. Prices are
the platform's free quotes (the reference pictures of a clip are uploaded for its quote, as `materials` without
`--confirm` does); a generator of your own has no price here. Keys name the items: `clip:<file>`, `picture:<file>`,
`product:<id>`, `cast:<id>`, `voice:<speaker>`, `anchor`. A file that exists is not asked about.

```json
[{ "file": "assets/walk.mp4", "prompt": "a woman walks briskly through a market, handheld, the camera follows",
   "seconds": 5, "aspect": "9:16", "images": ["assets/market.png"], "note": "the walk through the market" }]
```

- `products`: in a project with a product sheet (`production/product.json`), the ids of the user's products the file
  shows, or `[]` for none; required on every request. Each product's pictures (all the user gave) are added to the
  reference pictures and its product block to the prompt, and `--check` refuses a list that names the product
  without it, a model that cannot take the pictures, or a first frame that is not the real product
  ([video-product.md](video-product.md)).
- `file`: where it goes in the project; `.mp4` is a clip, `.png`, `.jpg` or `.webp` a picture. `seconds`: whole
  seconds of a clip. `aspect`: the canvas's ratio. `images`, `videos`, `audios`: reference files of the project, which
  the prompt names in order as `@image1`, `@video1`, `@audio1`. `note`: what it shows, for `materials.json`
  (default: the prompt).
- `sitting`: the clips that would have been filmed in one sitting, what they share and the picture that carries it
  (below, "Sittings"), or `{ "apart": "<why>" }`.
- It prints, per file, `made`, `credits`, a clip's `seconds` and its `motionAmount`: how much its picture changes
  between frames 1/15 s apart, the measure `describe` gives every reference shot (`shots/NN.md`, `Motion amount`).
  A clip far under its shot's amount moves too little for it: ask again with the action and the pace of the shot in
  the prompt before building on it. `popost video compare` gives the same pair for every shot of the finished video.

**Lines a person says.** A clip in which a person speaks names the lines, not their times:

```json
{ "file": "assets/host-01.mp4", "prompt": "a presenter at a desk talks to the camera, medium shot", "seconds": 6, "aspect": "9:16", "cast": ["host"],
  "speech": { "mode": "native", "language": "en-US",
              "lines": [{ "speaker": "host", "text": "The exact words of beat 3.", "beat": 3 },
                        { "speaker": "host", "text": "The exact words of beat 4.", "beat": 4 }] } }
```

- One request per run of shots in which the person talks on, every line in order: `popost video takes` writes them from any list and says what each shot plays (`video-performers.md`, "One take per run"). `"start": "line"` in `speech` starts a clip with its first line where that line begins in the middle of a shot; `"ownTake": "<why>"` on a request keeps it a call of its own.
- Several people the reference cuts between: `"shots": [{ "shot": 3, "shows": "close-up of the guest" }]`, one entry per
  template shot the clip plays over; the program writes their seconds (`video-performers.md`, "A conversation the
  reference cuts through").
- An off-camera participant in the conversation uses `"offscreen": true` on each of their lines. Keep that role out of the visible cast when the role never appears. The model hears the off-camera speaker and only lip-syncs the visible speaker on their own lines.
- `language`: a tag such as `en-US`, `zh-CN`, `ja`; the lines are written in it. `speaker`: a role of the clip's
  `cast`; several speakers are several roles. `beat`: the template's beat the line re-makes (TEMPLATE.md marks them
  "on camera").
- The program takes each line's time from its beat. The clip starts where a shot of the template starts: `"shot": N`
  (from 1) in `speech`, else the shot in which the first named beat begins; a line's slot is its beat's time counted
  from there. Fill that shot with the clip from `"in": 0`, and each next shot its lines run over with the same clip
  and `"in": "continue"` (never a frame number of your own: `"in"` counts the clip's frames, often 24 a second, not
  the video's). Never write seconds: `"at"` and `"to"` are only for a project without a template's beats.
- The program writes the dialogue into the prompt: the language in plain words, native lip-synced speech, each line
  with its slot (`0.5-2.8 s host says "..."`), nobody speaking outside the slots, no captions, no dubbing. Write the
  picture into `prompt` and leave the speech to `speech`.
- Refused before anything is paid: no language, a line not in its language's script, a speaker outside the cast, a
  beat that is not said on camera, lines out of order or past the clip's `seconds`, a line too long to say in its
  slot (more than 1.25 times the reference speaker's pace, or 1.25 times 5 full-width or 15 Latin characters a
  second), a beat two clips say, and an on-camera beat no clip says.
- `"seconds"` follows the lines. A video model fills the seconds it is given: a clip ordered longer than its lines
  take comes back with pauses between the words and silence before and after them, and the video grows by them.
  `materials --check` lists every speaking clip as `speechBudget`: `{ file, seconds, needs, most, charactersPerSecond,
  from }`. Write `needs` as `"seconds"`: a short lead, the lines at the speaking rate, a short gap between two and a
  short tail, in whole seconds, and never less than to the end of the last beat. The rate is the first of: a delivery
  the user asked for, what this project's clips of the same speaker were heard to say (after `speech-check`, so the
  second batch of a project is sized by the first), the reference speaker's pace, an ordinary pace for the language
  (`from`: `asked`, `measured`, `reference`, `default`). A clip still to pay for that is ordered for more than `most`
  (a second or 15% over `needs`; 5 s or less always passes; in a video made from a template, as long as the
  reference's own shots last to the end of the shot the last line begins in) is refused with the number to write. What
  the person does without speaking is a clip of its own without `speech`. Only when the user asked for a slow
  delivery: `"pace": "slow"` (or the characters a second) with `"paceAsked": "<the user's words>"` in `speech`.
  Clips nobody speaks in, and footage under lines that are all `"offscreen": true`, are not held to this.
- The reference cuts in the middle of a sentence as often as between two. A beat said across a cut belongs to the
  clip of the shot most of it is said in: give that clip the beat (and `"shot"`); a first line may begin before its
  clip's shot by less than half of its beat, and the clip then starts with it. Do not let a clip run on into the
  next clip's time to finish a line.
- The clips together are held to the reference before anything is paid: each speaking clip has the reference's time
  from where it starts to where the next speaking clip starts (or to the end of the shot its last line ends in), and a
  list ordered for over 10% more than that in all is refused, with the clips that take most and the seconds to take
  off each. Fewer, longer clips played across their shots (`"in": "continue"`) lose fewer seconds to rounding, leads
  and tails than one clip a shot. A list without beats in a project made from a reference is held to the reference's
  whole length. Only when the user asked for a video of another length: `--length-seconds N --length-asked "<the
  user's words>"` (on `materials` or `template fill`; kept in `production/length-asked.json`).
- The clip's receipt (`<file>.speech.json`) keeps the lines, the language and the times; the mix keeps such a clip at
  full level. A project with a registered voice still speaks natively: the voice is passed as the timbre reference
  when it is registered `--mode native-reference` and the clip is made from references, else the clip has the
  model's voice and `notes` says so.
- `{"mode", "speaker", "text"}` without times still works for one speaker's words over a whole clip.

**One anchor picture keeps the clips alike.** Words do not: "the same woman" gives another woman in every clip. A
clip with a cast keeps its people through their identity pictures and its look and place through its sitting, and
takes no anchor. With two or more clips in the list that have neither, one of them is made first (the first that is not a close-up), a frame of it is saved
as `anchor.jpg` beside it and goes to every other clip as a reference picture, with a sentence asking that whatever
the clip shares with it (a person and their clothes, a product, a place) looks the same. It never asks for a person,
so it holds for clips of a product alone. No clip is made that was not asked for, and on popost.ai a reference
picture does not change the price.

| Option | What it does |
|---|---|
| `--anchor-image <file>` | a picture of the user's (the person, the place) is the anchor of every clip; no clip is made first. The user's product goes through the product sheet and `"products"`, not through the anchor: an anchor is one picture among the references of clips without a cast, with a sentence that asks for likeness; it does not carry the product's facts and is the first picture left out when a model takes few |
| `--character <id>` | a character of the user's popost.ai character library is the anchor: its picture is downloaded to `assets/character-<id>.png` and every clip that shows a person shows that one. Needs the account (`popost auth login`) |
| `"anchor": false` in a request | this clip neither gives nor takes the picture. For a clip that shares nothing with the others (another place and subject, a cutaway, an abstract ground): a reference picture pulls a clip towards what it shows |
| `--no-anchor` | no anchor at all: unrelated clips, or a generator that takes no reference pictures |
| `--anchor` | the anchor also for a list of one clip, so that a later list finds `anchor.jpg` |

**Sittings.** Clips that would have been filmed in one sitting keep the look of their people and their place
through one picture ([video-performers.md](video-performers.md), "Look and place: one sitting"):

```json
[{ "file": "assets/talk-1.mp4", "prompt": "...", "seconds": 8, "cast": ["host"],
   "sitting": { "id": "studio", "shares": "<what the clips share: the look of each person, the place>", "picture": "assets/looks/studio.png" } },
 { "file": "assets/talk-2.mp4", "prompt": "...", "seconds": 8, "cast": ["host"], "sitting": { "id": "studio" } }]
```

- `id` names the sitting on each of its requests; `shares` and the picture are written once per sitting (or
  repeated as they are). The picture is `"picture"`, a look picture of the project, or `"frame": { "clip": "<a clip
  of the sitting>", "at": <seconds> }`, a frame of that clip (default its middle), saved beside it as
  `<clip>.sitting-<id>.png`.
- Every clip of the sitting gets the picture after its own and the product's pictures and before the cast's, with a
  sentence built from `shares`; the clip a frame comes from takes none. A clip made from frames takes no sitting.
- The first clip of each sitting (the frame's clip, else the first listed) is made first. The command in which it
  comes in sends no other clip of the sitting and prints them in `held` (`file`, `sitting`, `after`, `look`: the
  frame they would get) with a `next` that says what to look at; the next run of the same command sends them.
- Refused before anything is paid: a role in two or more clips with no `sitting` on any of them and no
  `"apart": "<why>"`, a sitting without `shares` or a picture, two of either, a frame from another sitting's clip, a
  look picture that is not in the project. A sitting never changes a request's hash or a made clip's signature:
  declared later, it neither disowns a clip nor makes an agreed clip unplanned. Its look picture and `shares` are
  shown and confirmed with each clip (`inputs show`).
- `materials` records the sittings in `production/sittings.json`. Once a sitting's clips are made,
  `popost video sitting sheet project --sitting <id>` draws one row per file (the sitting's picture in a blue frame,
  then the file's opening, middle and end; `review/sitting/<id>.jpg`, more sheets for more than four files), and
  `popost video sitting review project --sitting <id> --passed|--failed|--unseen --note "<what you compared and
  found>"` records the verdict for those very files (`production/sitting-review.json`). `sitting check` lists how
  each stands; `preflight` refuses a used sitting without a verdict, and warns for a failed or unseen one, which goes
  into the delivery notes unless the clip is made again.

For shared-scene clips, follow [video-continuity.md](video-continuity.md) before selecting calls and references.

**How many calls.** A call's sound is continuous only inside it: shots generated one by one each bring a sound of
their own, and the film sounds cut up. So group by the continuity of the scene, not by shot:

- Consecutive short shots of one look or world (a wordless brand film, a b-roll montage) are ONE request, up to the
  model's longest clip (`popost video generate --models`): the prompt gives the look once, asks for "one continuous
  soundtrack over all shots", and lists the shots in order, each with its length and what it shows, with "hard cuts"
  between them. Longer runs are split at a change of place or look, into few long calls rather than many short ones.
- Never a call for one shot shorter than the model's shortest clip when it can join its neighbours: the rest of the
  clip is paid for and thrown away.
- A shot gets a call of its own only when it needs lip-synced speech, an exact first picture or label
  (`"firstFrame"`), or other reference pictures than its neighbours.
- What it costs: the cuts fall only about where they were asked for, a shot may come out shorter than asked, and one
  bad shot means making the whole group again. `materials` and `materials --check` warn when a list asks for three or
  more clips of 5 s or less one by one.

Putting such a clip on the template: `popost video shots project/assets/film.mp4 --out look/film` finds the cuts
inside it with the detector `describe` uses and keeps a frame of each shot (`look/film/shot-NN.jpg`: open them, a soft
cut can be missed and a fast move read as one). With `--onto template --first 3` it also prints `fill`: for each shot
of the clip the entry of the template shot it goes on, `{ "footage", "in", "speed" }`, where `speed` makes the clip's
shot as long as the template's shot needs (a note names a shot that would have to play slower than 0.9: ask for it
longer next time, never slow it down), and `bed`, to copy into the fill's `"beds"`: the clip's sound then runs on in
one piece under those shots instead of being cut and re-timed with each (`video-templates.md`).

**Reference pictures or frames.** A clip is steered in one of two ways, never both in one request:

- Reference pictures (`"images"`, the anchor, the cast's identity pictures, the product's pictures): who or what is
  in the clip. The model composes the shot itself and keeps the person or the product of the pictures. This is the
  default, and the way to keep identity across clips. Their order when a model takes few (`maxReferenceImages` in
  `--models`): the product's, the cast's, the request's own, the anchor.
- Frames: `"firstFrame"` is the exact picture the clip starts from, `"lastFrame"` (only with it) the one it ends on.
  Use them for an exact composition (the clip must begin on this still: the user's product picture or a still
  composed from it, the last picture of the scene before it), and for a shot longer than one clip: `"continues": "assets/part-1.mp4"` makes a clip start from
  the last frame of that clip (of the list, or already in the project), made after it. Optional `"continueAt": 347` selects a reviewed source frame instead. Select it after inspecting the actual clip and its surrounding motion. `template save --max-shot
  <seconds>` cuts such a shot into parts, and each later part takes the clip that continues the part before it. A
  clip with frames takes no `"images"`, `"videos"` or `"audios"` and no anchor: what it shows is
  in its first frame.

While a clip another one needs is not there (the anchor clip, the clip it continues, the
first clip of its sitting), the one that needs it is not made. When the needed clip's price waits for the user it is only priced, so `confirm.credits` is the total of the whole
list; when the needed clip failed it is listed with `"waiting": true` and costs nothing. Run the command again once
the needed clip exists.

## The built-in generator

`popost video generate` makes clips and pictures on popost.ai, in the user's own popost.ai account. Every clip and
every picture costs popost.ai credits. Select it only when required and not already supplied by a user-selected
adapter. Reuse the current account connection; login is needed only if it is missing. Preserve the installed
Agent's `--profile` prefix in every command and in `POPOST_GEN_CMD`; do not switch accounts by omitting it.
For a settled host/custom image route, prepare those image assets through [providers.md](providers.md), independently
of this clip-generator choice. Set up the selected built-in generator once:

```bash
popost auth login                         # only if a selected account connection is missing
export POPOST_GEN_CMD="popost video generate"
popost video generate --models            # the video models: ids, resolutions, seconds, aspect ratios, reference limits, credits; the default marked
```

In a shell without `export`, set the same environment value using its native syntax. Connection and a model listing
are read-only access/preparation; paid submissions still follow the shared authorization and finite command caps.

| Variable | What it sets | Unset |
|---|---|---|
| `POPOST_VIDEO_MODEL` | the model of a clip: an `id` from `--models`; set it only to a model the user names | the platform's default model (`"default": true` in `--models`) |
| `POPOST_VIDEO_RESOLUTION` | the resolution of a clip, one its model lists | the model's default |
| `POPOST_IMAGE_MODEL` | the model of a picture (`popost provider cli models` lists them) | the platform's default |
| `POPOST_GEN_MAX_CREDITS` | older form of a ceiling for one call; `--confirm --max-credits N` is the one to use | every call asks first |
| `POPOST_GEN_WAIT_MIN` | the minutes a clip is waited for | 30 |
| `POPOST_GEN_NO_WAIT` | `1`: a clip or picture that is not done once it is sent is answered `{"pending": {...}}` with exit code 4 (as `--no-wait`; `materials` sets it); the same call later downloads it, not paid twice | the call waits for the file |

The request never chooses the model, the resolution or the budget, and neither does the agent's own judgment: clips
are made with the platform's default model unless the user names another, whatever another model offers (native
speech, price, length, reference limits). Name the model in the plan; when the default cannot do what a clip needs
(frames, reference sounds, more reference pictures), say so and let the user choose. The plan recommends the
default first, at its default resolution (`--models` marks both: Seedance 2 Mini at 480p as shipped): the cheapest way
to see whether the plan works, and a higher resolution or another model can follow once it does. A request that names
a higher resolution or another model is quoted as asked, with the default and its price beside it as the recommended
first pass, and the user picks. A request's `"aspect"` goes to
the model as it is (some models take `"adaptive"`; `--models` lists each model's ratios), and a clip without
`"seconds"` is 5 seconds long.
References are uploaded to the account first: `"images"` JPEG, PNG or WebP, `"videos"` MP4 or MOV, `"audios"` MP3 or
WAV (clips and sounds for a clip only). `"firstFrame"` and `"lastFrame"` (pictures) go the same way, for a model that
`--models` lists with `"frames": true`; another model refuses them and says so, and nothing is charged.
A picture (a frame or a reference) whose shape or size the model does not take is fitted first, with ffmpeg: the
model's picture limits where `--models` lists them, else width/height from 0.4 to 2.5 and sides of 300 to 6000 px. It
is never cropped: it is placed whole on a canvas of the nearest allowed ratio (scaled up when a side is too short, down
when one is too long), the room around it filled with a blurred, darker copy of the picture. The copy is made in a
scratch directory; the user's file is not changed. The clip's result (and `pending`) lists each one in `fitted`
(`file`, `was`, `now`, `how`); `materials` copies it to the file's entry. Tell the user when a picture of theirs was
padded, and look at a clip made from a padded first frame: it opens on that canvas.

**The price must be covered before anything is charged.** Every request is priced first. Without `--confirm` nothing is
charged: `generate` prints one line,
`{"confirm": {"credits": 25, "model": "<id>", "resolution": "480p", "seconds": 5, "aspectRatio": "9:16", "balance": 900}}`,
and exits with 3; `popost video materials` puts that price on the file (`confirm`), the total of the list in
`confirm.credits` and `items`, makes nothing that waits for it, and exits with 3. Within the agreed budget (the money
rule above), run `materials` again with `--confirm --max-credits <left>`: it submits independent clips concurrently within
that command's allocation (it hands what is left to the generator as `POPOST_GEN_MAX_CREDITS`) and prints `chargedCredits`. A price
above the remaining authorized budget needs a new authorization. When the quote exceeds the account balance
or submission refuses the charge, follow the [Skill's video balance rule](../SKILL.md#insufficient-balance-for-new-video-clips).
A clip paid when it was sent that then fails is refunded, and what this command paid for it goes back to its
allocation: the clips it sends later (queued after the anchor or another clip) are still made within the same N.
`chargedCredits` is then net and `refundedCredits` says what came back; a failed clip is not sent again in the same
command (its `failure` says why), so read the reason before running it again. A clip paid by an earlier command that
fails now gives nothing back to this one: `popost usage --dir P --budget N` counts that refund.
`POPOST_GEN_MAX_CREDITS` and `--yes` (`POPOST_GEN_CMD="popost video generate --yes"`) still work as before.

**Generated video is the expensive item: only the agreed clips are made.** The first `materials --confirm
--max-credits N` of a project makes its list the agreed clips and records each clip it pays for (its request key, its
file, what it shows, the agreed price) in `production/approved-clips.json` of the project. Any other paid clip after
that is unplanned: a new clip, a regeneration or variant (a new request key), or a changed request (another prompt,
length, resolution, model or reference). `materials` and `generate` (also when it is called on its own with an output
file inside the project) stop it whatever the budget, charge nothing, and exit with 3:
`{"confirm": {"credits": 25, "reason": "unplanned", "clip": {"key": "video-...", "file": "assets/b.mp4", "what": "...", "seconds": 5}}}`.
Inspect the specific clip, why it is needed, its account/model and price against the shared commission record,
actual charges and pending reservations. If its work and any required quality repair are already authorized,
record that coverage and run the same command with `--approve-unplanned <key>` for each covered clip and a finite
remaining `--max-credits` allocation. If not, show the work and cost and obtain authorization first. Budget remaining
alone does not authorize new variants or every quality repair. The guard does not infer scope from
`fee-authorization.json`; the Agent applies the user's actual authorization to explicit keys. Existing plan/key and
price/cap checks remain in place. Running an already submitted key retrieves that task, not a fresh paid variant.
Pictures and speech are outside this clip record but still need the same account/scope/cost authorization.

Then the clip is made on popost.ai, which takes minutes: the command checks every 10 seconds, downloads the clip to
out-file and prints `{"credits": n, "chargedCredits": n, "key": "video-..."}`: what the clip cost, what this call
charged (0 when it was paid before) and its request key.

- **Kept 7 days.** popost.ai keeps a generated clip, and the reference files uploaded for it, for 7 days and then
  deletes them. Once downloaded, the clip is a file of the project.
- **A retry never pays twice.** A request goes out with an idempotency key derived from it (model, resolution,
  prompt, seconds, aspect ratio and the contents of its references), and what was sent is kept in
  `~/.cache/popost/tasks/videos/` (`POPOST_TASK_DIR` moves it). After a crash or a timeout, run the same command again:
  it finds the clip, waits for it or downloads it, and pays nothing more. Only a clip that failed (its credits were
  refunded) or expired is made again, as a new attempt that is priced again.
- **Failures** print one line on stderr and exit with 1 (2: the setup or the request needs fixing); a clip that failed
  on popost.ai also prints `{"error": {"code", "retryable"?, "reason"?, "refundedCredits"?, "sound"?}}` on stdout. The
  line says what failed, the reason as the model gave it, what was charged and what to do next: no account connected,
  video generation not available for the account (`VIDEO_GENERATION_DISABLED`), not enough credits, a request the
  model does not take as it is (`VIDEO_OPTION_UNSUPPORTED` when it is priced, nothing charged; `VIDEO_REQUEST_REJECTED`
  when the model refuses it, refunded; `retryable: false`: running it again unchanged fails again, so first change
  what `reason` names; frames together with references are refused before anything is sent), content rejected
  (`CONTENT_REJECTED`, refunded; `"sound": true` when it was the voice sample), a failure of the service
  (`UPSTREAM_ERROR`, `retryable: true`, refunded; the same request may pass later), or still being made after
  `POPOST_GEN_WAIT_MIN` (run the same command again later). Only a failure of the service is run again as it is; what
  to do for each is in "Common failures".

## Collecting a source

`popost video source <https address or file> --out project/source [--max-pictures 40]` collects one source of the new
video: a web page, a raw README, or a local `.md`, `.txt` or `.html` file. Only that page is fetched. It writes the
text (`<name>.md` for Markdown, `<name>.txt` for a page without its tags), the pictures
(`pictures/<name>/NN-<file>.<ext>`, at most 10 MB each and 80 MB in all) and `pictures.inventory.json`, which the
checks read; a second source joins the same inventory, and running a source again replaces its entry.

- Order: pictures that call themselves the logo, then the others as the source has them, then a page's own icon and
  preview picture. Left out: status badges and counters (by their address), pictures of 3 px or less (tracking
  pixels), anything over the limits; `skipped` counts them and lists what could not be fetched.
- An SVG stays an SVG (it is not turned into pixels): an `<img>` of a scene shows it at any size. A GIF stays a GIF:
  a scene shows its first picture only.
- `site.hosts` is a guess from the addresses (the page's own site, the site its pictures come from, a host that
  carries the repository's name); `otherHosts` are the rest. Nothing there is fetched.
- A picture beside a local file is copied only from inside that file's directory.

## Capture plans

`popost video capture <url> --plan plan.json --out page.mp4` records a page by a JSON list of steps, played one after
the other at `--fps` frames a second (30). A `"to"`, `"into"`, `hover` or `click` takes a selector: one that
`--outline` printed, any CSS selector, or `text=Buy now`. Options: `--size WxH` (the window, 1280x720), `--zoom F`
(the page laid out F times larger, 1 to 4, for readable text), `--scale F` (more pixels), `--hide 'css,css'`, `--dark`,
`--caption-band Y` (the top of the video's caption band: the `y` of `slots.captions.box`, or pixels of the video; a
`zoom` then ends with its element in the room above the band, and `notes` say when it cannot or when a highlight lies
under the band). Pointer, boxes and zoom are drawn into the recording, the same at any size.

| Step | What it records |
|---|---|
| `{ "hold": 30 }` | the page as it is for 30 frames; its animations play |
| `{ "scroll": { "to": "#plans", "frames": 45 } }` | scrolls until the element is a little below the top; `"to"` also takes px from the top, `"top"`, `"bottom"` |
| `{ "zoom": { "to": "div.card", "frames": 20, "fill": 0.7 } }` | moves and enlarges the view until the element is in the middle and fills `fill` (0.7) of the width or height, at most 3 times; `"to": "page"` goes back; `"to": [x, y, width, height]` in page px. A scroll keeps the zoom |
| `{ "highlight": { "to": "div.price", "frames": 12, "color": "#e5342b", "pad": 6, "style": "box" } }` | draws a box around the element over the frames; `"underline"` a line under it, `"spot"` dims everything else. It stays on the element until `clear` or the next highlight |
| `{ "clear": 10 }` | the highlight fades out over 10 frames |
| `{ "point": { "to": "button.buy", "frames": 18 } }` | shows the pointer (the first time from the lower right) and moves it to the middle of the element |
| `{ "click": "button.buy" }` | with a pointer shown: it moves there (12 frames), presses (8 frames), the page is clicked. Without one: the click and one frame. A page that loads is waited for, unrecorded |
| `{ "hover": "a.menu" }` | the pointer moves there (12 frames) and the page reacts; without one, one frame |
| `{ "type": { "into": "input.search", "text": "running shoes", "frames": 30 } }` | empties the field and types the text, a few characters a frame, the caret shown |
| `{ "pointer": "hide" }` | removes the pointer (no frame) |
| `{ "wait": 800 }` | 800 ms of real time for the page to load (no frame) |

- `frames` may be left out: zoom 20, highlight 12, point 18, type 30. `"ease"` (scroll, zoom, point): `in-out`
  (default), `in`, `out`, `linear`.
- A click that opens another page: the pointer stays where it was, a highlight follows its selector if the new page
  has it, the zoom goes back to the whole page (a note says so).
- The JSON printed: `text` (`smallestPx`, `medianPx`: font sizes of the text seen, in pixels of the video) and
  `notes`. `--outline` prints `text`, `sections`, `targets` and `overlays` instead, each element with a `selector` and
  a `box`, `[x, y, width, height]` in page pixels.
- `--still page.png` writes one picture instead of a video, for a scene (`--at <selector or px>` places the window,
  `--full-page` takes all of the page). It prints `y`, where the picture starts on the page, and `stillScale`: an
  element's place in the still is its box with `y` taken from its y, times `stillScale` (same `--size` and `--zoom`).
- A picture of the window's size (such a still, a screenshot) is recorded the same way, so that one picture gives
  several shots views of their own: `popost video capture file:///<absolute path>/page.png --size <its width>x<its height>
  --plan zooms.json --out page-zooms.mp4`, with a `zoom` step to `[x, y, width, height]` (its pixels) for each shot.
  `template check` asks for this when one picture fills more than two shots or a third of the video.

## Common failures

| What you see | What to do |
|---|---|
| `doctor`: `ffmpeg was not found` | Install ffmpeg or set `POPOST_FFMPEG` to its path. |
| `doctor`: a browser message | Install Chrome or Chromium, or set `POPOST_CHROME` to it. |
| `describe`: `leftOut` lists on-screen text or speech | The reader or transcriber is not set up (no account connected and no tool of the user's own), `--no-speech` was given, or the transcription failed (`because` says which): the template has no caption or spoken beats, and the speech kind is `unknown`, so the video gets no voice-over. A failed transcription: run the same command again. Otherwise go on; look at the pictures. `toAdd` says how to add it (`popost auth login` first). |
| `template save`: the speech kind is unconfirmed | `popost video speech-kind show ref`, open the pictures, then `popost video speech-kind confirm ref` with a kind for every phrase (video-step-1-read.md). |
| `template check` or `template fill`: the reference has no narration | Leave the voice out, as the fix says. `--voice-asked "<the user's words>"` only when the user asked for a narration. |
| `"sound"` or an audio track has no record of where it came from | A sound is a file the user gave (`popost video music own`) or generated music the user agreed to; an effect comes from `sfx get` or `sfx place`. Remove anything else; never mix a narration by hand or take sound from the reference. |
| `sfx place`: `Nothing placed: the reading of the reference says it has no sound effects` | That is the rule (R5): deliver without effects and say so in the notes. `--asked "<the user's words>"` only when the user asked for effects. `no reading of its sound was found`: add `--reading ref`. |
| `check`: an effect is heard over a spoken line, jumps out of the video, or `effects start between` | Write the `"gain"` the fix names, or delete the effect; `sfx place --density low` thins them all. After a fill, `sfx place` again (video-step-6-voice.md). |
| `render`: `The effect "..." could not be downloaded` | No network and the sound was never fetched on this machine: connect and render again, or delete its `sfx` tracks and say so in the notes. |
| `materials`: `N speaking clips are ordered apart` | The same person talks on through those shots: `popost video takes <list> --template T --out P --write <new list>`, then use the new list and name each take's file in every shot of its run. Only for another outfit or place per shot: `"ownTake": "<the reason>"` on each. |
| `materials`: `The reference cuts N times in this conversation` | Add `"shots"` with what each named shot shows, or `"shots": "continuous"` for one shot on purpose (`video-performers.md`, "A conversation the reference cuts through") |
| `materials`: `A raw reference video can copy its creator’s face` | `popost video motion-guide <reference> --from S --to S --out assets/<name>.guide.mp4`, then name that file in `"videos"` (`video-performers.md`, "A movement words cannot carry") |
| `template fill` ends with exit code 3 and `confirm.reason` `routes` | A shot shows something photographed or rendered on a designed page: `popost video routes show`, decide each shot, `popost video routes confirm --judged` (video-step-3-content.md, "First, how each mixed shot is made"). |
| `ground clip`: `The ground of this clip is not flat` | The model built a studio. Make the clip again with `"firstFrame"` from `popost video ground picture` (`video-motion.md`, "A living thing on a designed page"). |
| An on-camera beat is said by no clip | Make the clip of that shot with `speech.lines` naming the beat ("Lines a person says"). When it costs more than is left, stop and tell the user the price. |
| A paid command ends with exit code 3 and `confirm` | Nothing was made or charged for the blocked operation. For a new-clip quote above the account balance, follow the [Skill's video balance rule](../SKILL.md#insufficient-balance-for-new-video-clips). With sufficient balance and within the agreed budget: run it again with `--confirm --max-credits <left>` (never `music make` and `music separate`: show the user their price and wait for a yes, `--agreed`). Above it, or the scope changed: show the user `confirm` and ask. `"reason": "unplanned"`: "The built-in generator". |
| `materials` / `generate`: a clip failed with `VIDEO_REQUEST_REJECTED` or `VIDEO_OPTION_UNSUPPORTED` | The model will not take the request as it is; nothing was charged (a paid clip was refunded). Read `failure.reason` (`error.reason` of `generate`): it names the part, for example a picture's aspect ratio or a setting. Running it again unchanged fails again: change that part (a setting the model lists in `--models`; a picture of the user's only after asking them), then run again. Do not change the model on your own. |
| `materials` / `generate`: `This clip is ordered without a sound and has a reference sound` | Nothing was sent. A person speaks in it: leave `"sound": "silent"` (`"audio": false`) out and write the lines into `speech` (into `prompt` for `generate`). Nobody speaks: take the sound out of `"audios"`. |
| `preflight` / `render`: `The video plays no sound at all (but its effects), and its reference has lines or music` | Placed effects do not count as its sound. The clips were made without sound or are muted in the fill: order the speaking ones with `speech`, take `"audio": false` out of the fill, or add the narrator's `"voice"` or the reference's music. Silent on purpose only in the user's words: `music plan --silent-end "<their words>"`. |
| `materials`: `This reference picture has words on it`, or `nobody has checked these reference pictures` | Open the pictures ("A clean clip" in `video-performers.md`): take a frame without the caption or crop it away before the clip is paid for. |
| `materials` / `generate`: `CONTENT_REJECTED` with `"refused": "picture"` or `"clip"` | Refunded. A reference picture or clip was refused, not the voice and not the words: `failure.files` lists what it was sent with. Open it, then send another frame or a closer crop of the same person or thing; ask the user before changing a picture of theirs. |
| `materials` / `generate`: `CONTENT_REJECTED` with `"refused": "unnamed"` | Refunded. The model named no part. Do not change the voice first: find the reference that is in every refused request and in none that was made (`failure.files`), open the pictures, and change that one only. |
| `materials` / `generate`: `CONTENT_REJECTED` with `"sound": true` (the voice sample was refused) | Stop and ask the user: another voice sample (`popost video voice sample` with another stretch or another recording) or another model they name. Never drop the voice reference or switch voices on your own: the clips would speak with different voices. Refunded. |
| `materials` / `generate`: `CONTENT_REJECTED` (other content) | Refunded. Change the wording of the prompt (no names of brands, characters or well-known works); ask the user before changing or leaving out a picture of theirs. The same request is refused again. |
| `materials` / `generate`: `UPSTREAM_ERROR` (`retryable: true`) | A failure of the service, refunded. The same request may pass later: run the same command again (a new attempt, priced again). `materials` does not send it again within the same call. |
| `describe`: `while decoding frames for the sheets`, `Error initializing filters`, `Cannot allocate memory` on a longer reference | Earlier video test builds made a deeply nested FFmpeg selection expression. Update to a build with balanced frame selection, rebuild the matching CLI, and retry the same reference. This error alone does not prove missing dependencies or insufficient physical memory. |
| `music make`: `problems` at `--prompt` (the description was refused) | Not charged. Describe the music by genre, mood, tempo and instruments, without names or lyrics, or take `suggestion`; run it again. |
| `music make`: `popost.ai could not make the music` | Not charged (refunded). Run the same command again later; when it keeps failing, deliver without music and say so. |
| `music separate`: `refused the sound of this clip`, or `could not take the music out` | Not charged (refunded). Keep the clip with its own music and say so; when the service failed, the same command may pass later. |
| `upscale make`: `problems` at `--to` (the target is not above the video) | Not charged. Ask for a higher target, or deliver the video as it is when it is already at the highest. |
| `upscale make`: `popost.ai could not raise the resolution of this video` | Not charged (refunded). Run the same command again later; when it keeps failing, deliver the video as rendered and say so. |
| `template check`: `The fill has N shots; the template has M` | One entry per shot, in order; `template show` lists them. |
| `template check` / `fill`: a line over its limit or budget | Shorten the line; `fix` gives a shorter version. Do not raise `--pace`. |
| `template fill`: `Speaking the captions needs a speaker` | No speaker: run it without `--speak --keep-length --fit-tempo`. |
| `template fill`: a file is missing | Paths are relative to the project; the file must be in `project/` (`ls project/assets`). A picture in a scene's `slots` is relative to the scene file: `"../assets/x.png"`. |
| `scene check` or `check --layout`: `The picture "..." of the scene ... could not be loaded` | A path in a scene or a picture slot is wrong: it is relative to the scene file (`../assets/x.png`). The message says where the path led; do what `fix` says. |
| `scene check`: `does not fit its box: its glyphs run N px past ...` | Make the element larger (no fixed height), the text shorter, or the `line-height` larger: 1.2 for Chinese, 1.4 for Latin letters that reach below the line. |
| `scene check`: `is cut off ... X around it hides what lies outside it` | Make the element X larger or remove its fixed height, or shorten the text. |
| `scene check`: `shows the same flat picture` | Its elements are invisible (opacity, colour on the ground, outside the canvas) or its motion starts after the shot. |
| `scene check`: `loads N pictures numbered one after another ... it plays the frames of a clip itself` | Make the clip the segment's footage base (or a `video` item) and move what the scene drew over it into the base's `overlay` ([video-overlays.md](video-overlays.md)); delete the frame pictures. |
| `check`: `plays a 24 fps clip on a 30 fps canvas: N frames a second show the frame before again ... its motion stutters` (`compare`: `repeatedFrames`) | Add `"resample": "interpolate"` to that base or video track, build and look at its frames (`popost video frame`); where fast hands or things passing in front of each other smear, remove it again. Never change `canvas.fps` or `speed` for it. A clip in which a person speaks is left as it is. |
| `check`: `the box keeps N% of its width, and cuts ...` | Run the command of its fix (`popost video frame <project> --item <id> --out window.jpg`) and open the picture: the strip is the window as drawn, under it the whole picture with the kept part outlined. When the shot's focus (the person, the product, the hand at work, the screen, the words in the picture) is cut, set `"focus": [x, y]` on that item or base to the point of the picture to centre the crop on (a face at `[0.65, 0.4]`), or use `"fit": "contain"`. |
| `check`: `... cuts its subject ...` (error), `... whole but far ...`, `... tiny ...` (warnings) | The window or opening does not keep the use's `subject` as written. The fix names the `focus` that centres the crop on it, or for an opening the opening (or the `video` item with its `focus`) that holds it; when none can, show it whole or cut the window where it moves. Open `popost video frame <project> --item <id> --out window.jpg` afterwards: the subject is drawn in cyan. |
| `render` / `look` / `readback`: `review.unseen` lists a `window`, or `review.unplaced` | A window that shows a person was never looked at close up: run `popost video look <render> --unseen --out <dir>` and open `window-<id>.jpg` (the window cut out at its moments). `unplaced`: a window of a cast person without a `subject`; `check` asks for it, then render again (`video-step-7-deliver.md`). |
| `check`: `... no record says whether it shows a person ...` (error) | A clip with no record of its people (footage the user gave) has sound or speech, or plays where the reference speaks on camera, in a window or under an opening. Run the `look` command of the fix and write `"subject"` with `"person": true` and the person's box, or `"person": false` and what it shows instead. |
| `check`: `... which shows "<role>" of the cast, ... and says nothing of where that person is` (error) | A clip or picture of a cast person is shown in a window or under an opening without a `subject`. Run the `look` command of the fix at the window's moments, find the person, and write `"subject"` on that item or base (in a filled project in `fill.json`, then fill again). |
| `check`: `The overlay ... covers its clip ... but for an opening` | Run `popost video frame <project> --item <segment id> --out window.jpg` and open it: the strip is the opening as drawn, under it the whole clip with the part it shows outlined. When what the shot is about is hidden, move the opening over it in the overlay, or play the clip in a `video` item whose box is the opening, with `"focus"` on it. |
| `check`: `declares its opening at ..., but it leaves ...` | The overlay does not draw the opening you meant: correct the overlay, or `"opening"` to what it draws. |
| `plan --voice`: `needs a speaker` | No speaker: run `plan` without `--voice`. |
| `materials`: `the user has not agreed to that price` | Nothing was charged. Within what is left of the agreed budget, run `materials` again with `--confirm --max-credits <left>`; above it, show the user `confirm` and ask first. |
| `materials` / `generate`: `"reason": "unplanned"` | The blocked clip is outside the recorded plan and was not charged. Check its exact key, purpose, account, price, repair coverage and reservations against existing authorization. Covered: record the reason and rerun with `--approve-unplanned <confirm.clip.key>` and a finite remaining cap. Uncovered: explain and obtain authorization first. |
| `capture`: `The page answered HTTP 429` (or 503) | Wait a minute and run it again, or record another page. |
| `capture` notes: `the scroll does not move` | The page is shorter than the plan: scroll to a heading from `--outline` or to `"bottom"`. |
| `capture` notes: `a fixed element ... covers` | Add the selector it names to `--hide`; keep the site's header if you want it. |
| `capture` notes: `text is small` | Record again with the `--zoom` it names, or zoom to what the line is about. |
| `capture` notes: `does not enlarge` or `the zoom stops at 3` | Zoom to a smaller element (a card, not its section) or a larger one (a card, not one word). |
| `capture`: `nothing on ... matches` | Copy the selector from `--outline` exactly, or record the page that has the element. |
| `render` is slow or runs out of memory | `--scale 0.5` for a draft, or `POPOST_RENDER_PAGES=1`. |
| `No space left on device` | `popost video clean --all <the directory with your video projects> --dry-run` says what the caches take; without `--dry-run` it removes them. For temporary files, set `TMPDIR` to a directory on a disk with room. |
