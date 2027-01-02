# Writing a media command source

[中文](media.zh-CN.md)

An artifact can ask for media that Open Artifacts does not make itself: speech from text (`speech`), a transcript of a
recording (`transcript`), pictures from a prompt (`image`), music (`music`), sound effects (`sfx`) and video clips
(`video`). The person, never the agent, chooses who answers each
kind: a **media source** ([Settings](../settings.md#media-sound-pictures-and-video)). A source is a program the
daemon starts once per request. It reads the request on standard input and answers lines of JSON on standard output.
After reading this you can write one in any language: a wrapper around a model on this computer, your company's speech
service, or a vendor the built-in providers do not know.

Your program does one request and exits. The daemon keeps everything else: which source answers, the person's limits,
the files (it measures them and stores them in the artifact), and the usage record.

## How a call goes

1. An agent calls `Artifact {action: "call", url, name: "media", args: {kind: "speech", lines: [{text: "Hello"}]}}`.
   A session can check sources without `kind`. All six kinds, including transcription, require `modify`.
2. The daemon takes the source chosen for the artifact, else the agent app that owns it when that app makes the kind
   ([media from your app](media-adapter.md#who-answers)), else the source `models.json` names for the kind
   (`media.default.speech`); `media.prefer.speech: "source"` puts that source before the app. With none, the call
   answers `no_source`, and its `fix` says where the person sets one up.
3. It asks the source what it can do (`describe`; the answer is kept 10 minutes). A request that asks for something
   the source cannot do and must have is refused `unsupported` before anything runs; what the request only prefers is
   dropped.
4. It checks the input files before counting the call against the hourly limit. Each artifact gets 30 calls per
   kind per hour by default (10 for music, 4 for video). Up to 2 can run and 4 can wait per artifact and kind. A source
   with a key of the person's also has a daily limit over all artifacts, ten times the hourly one by default.
5. It runs `<program> [args] run` with the request on standard input and an empty folder for the files.
6. It reads the files from that folder, measures them (seconds of audio, pixels of pictures) and stores each one as an
   upload of the artifact through the type's own `upload` action (`/_blob/<id>`), with the call's `upload` object added
   to that action's arguments (a design system's `{group: "<Group>"}`). A type without an `upload` action gets them in
   its folder, under `media/`; so does a file the type's upload refused, and the answer's `note` says why.
7. It writes one usage record per call. For video, the agent receives `{task, pending: true}` as soon as checks
   pass or after 3 seconds, whichever comes first. Other kinds return a task after 20 seconds if still running.
   The result arrives in an `[Artifact task finished]` message.

Music and sound effects are counted in seconds made, a video in seconds and in its frame's pixels.

## The built-in source: the providers package

`@openartifactsai/media-providers` is a command source like yours, for the vendors Open Artifacts knows. A source with
`provider` (instead of `command`) runs it:

| `provider` | Kinds | Notes |
| --- | --- | --- |
| `openai` | speech, transcript, image | OpenAI's API, or any server that answers the same API at `baseUrl` |
| `elevenlabs` | speech, transcript, music, sfx | speech with each word's times; music (paid plans), sound effects with seamless loops |
| `gemini` | image, music, video | Google Gemini; music with Lyria, video with Gemini Omni Flash (follows one reference picture, always with sound) |
| `ark` | video | Seedance on Volcengine Ark (`ARK_API_KEY`): starts on a picture you give, with or without sound |
| `speech-sdk` | speech | many more speech vendors through the Speech SDK library (Cartesia, Deepgram, Hume, MiniMax and others): the model is `<vendor>/<model>`, such as `cartesia/sonic-2`. The library is installed with npm on first use into `~/.cache/open-artifacts/media/speech-sdk/<version>`; a copy Motion's former voice-over tool left in `~/.cache/open-artifacts/tts/<version>` is used as it is |

For Gemini video, the provider sends `Api-Revision: 2026-05-20` when creating, polling or cancelling an
[interaction](https://ai.google.dev/gemini-api/docs/background-execution). It reads the video from the
[REST response's `steps`](https://ai.google.dev/gemini-api/docs/omni#rest-response-schema).
The revision header stays off file downloads.

The daemon looks for the package in this order and uses the first it finds:

1. `OPEN_ARTIFACTS_MEDIA_PROVIDERS`: another copy (its folder, or its `media.mjs`), for a test or a developer;
2. beside the runtime: Open Artifacts Desktop's runtime carries it as `<runtime>/media-providers/media.mjs`;
3. this checkout (development): `dist/media-providers/` (`npm run build`, or `npm run build -- --only media`), else the
   package's sources;
4. the cache, `~/.cache/open-artifacts/media/<version>/` (`$XDG_CACHE_HOME` is respected). A command-line install
   downloads the package of the runtime's own version from the npm registry the first time a provider source runs,
   checked against the registry's sha512; `open-artifacts media install` downloads it now. A
   [runtime update](runtime.md#what-an-update-downloads) brings the new version's here for who has used it.

A computer that cannot reach the npm registry can still use sources of its own (`command`).

Besides `describe` and `run`, the package answers `providers`: the vendors it knows, with their kinds, key variables,
addresses, models and voices, which Settings uses to offer them. Your own program does not need it.

## The two commands

```text
<program> [args] describe   standard input: {"v": 1, "config": {...}}   → standard output: one description
<program> [args] run        standard input: one request                 → standard output: JSON lines
```

The daemon runs the source's `command` (a list: the program and its arguments) with the word `describe` or `run`
added at the end.

### `describe`

Standard input is `{"v": 1, "config": {...}}`. `config` is the source's settings from `models.json` without its key:
`provider?`, `baseUrl?`, `speech?`, `transcript?`, `image?`, `music?`, `sfx?`, `video?` (each `{model?, models?: {draft?, standard?, high?},
voice?, …}`) and `options?` (anything else your program reads). Answer one JSON object:

| Field | Means |
| --- | --- |
| `kinds` | the kinds it answers: `speech`, `transcript`, `image`, `music`, `sfx`, `video` (only those the person also gave the source are used) |
| `label` | what lists show, such as `Whisper on this computer` (up to 80 characters; the person's `label` wins) |
| `remote?` | `true` when it sends what it is given off this computer. A program of your own is taken to stay on this computer unless it says `true` |
| `speech?` | `{voices?: [{id, name?, languages?, traits?}], defaultVoice?, timestamps?, formats?: ["wav", "mp3"], instructions?, models?}` |
| `transcript?` | `{words?, segments?, languages?, models?}`: `words` when it gives each word's times; `segments: false` when it gives the text alone, with no times |
| `image?` | `{references?, transparent?, aspects?, maxCount?, models?}`: `maxCount` is 1 when left out |
| `music?` | `{instrumental?, seconds?: {min, max}, maxCount?, models?}`: `instrumental` when it can promise no singing |
| `sfx?` | `{loop?, seconds?: {min, max}, maxCount?, models?}`: `loop` when it makes seamless loops |
| `video?` | `{aspects?, resolutions?, seconds?: {min, max}, firstFrame?, references?, maxReferences?, audio?, silent?, models?}`: `resolutions` such as `["720p", "1080p"]`; `firstFrame` when it starts a clip on a given picture; `audio` when it makes sound, `silent` when it can leave the sound out |

`describe` runs with the key, so it can list the voices of the account. It has 30 seconds.

The description is what agents learn about your source. When the daemon gives an agent a type's instructions (it
creates an artifact, takes one over, or reads a type), it puts a short section in front of them, one line per kind:

```text
# What you can generate into this artifact
Artifact {action: "call", url, name: "media", args} with args one of {kind: "image", prompt, aspect?, count?, references?} · {kind: "speech", lines: [{text}], voice?}; the files come back as the artifact's uploads.
- image: <your label>. Up to 4 a call; 1:1, 16:9, 9:16; takes reference pictures; transparent background.
- speech: <your label>. Voice "Rachel" unless you name another (12 more); word timings.
- transcript: not set up. The person can add a source in Settings → Models.
```

The second line shows the call of each kind that is set up and available, in the section's order. The third, when
there is one, tells the agent to use a tool its own app has built in first; for an app whose profile says its agent
makes a kind itself (`agentMedia`), that kind's line names your source as the fallback for what the app's tool cannot
do, unless the person wants the kind always from your source. The same answer
carries a `media` field, and `media` without `kind` answers the same: for each kind, the source's
name, label and what it can do (the part of your description named for that kind), or `null`, and `setup`. So write a
`label` a person and an agent understand, and describe only what your program really does: an agent plans by it.
Nothing of `config` reaches the agent: no key, no address, no option.

- The line's words come from your description: `defaultVoice` and the count of `voices` (the voice used unless the
  agent names another), `timestamps` (word timings), `instructions` (takes a speaking style); `words`, `segments`
  and `languages` for transcripts (`segments: false` reads "text only, no timings"); `maxCount`, `aspects`, `references` and `transparent` for pictures;
  `maxCount`, `seconds`, `instrumental` and `loop` for music and sound effects; `seconds`, `aspects`, `resolutions`,
  `firstFrame`, `references`, `audio` and `silent` for video, whose line also says it takes minutes.
- When preparing instructions, the daemon asks each source once in parallel and waits up to 3 seconds in total.
  It lists a slow source by name and saves its description for the next answer. A source that leaves a configured
  kind out of `kinds` shows as unavailable for that kind. Answer `describe` without generating anything.
- A long list of voices is cut in `media`; a `note` says the source has more.

What the daemon does with the description:

- **Refused** (`unsupported`, nothing runs): `timestamps: "require"` when `speech.timestamps` is not `true`;
  `references` when `image.references` is not `true`; `background: "transparent"` when `image.transparent` is not
  `true`; a `count` over `image.maxCount`; `instrumental: true` when `music.instrumental` is not `true`; `loop: true`
  when `sfx.loop` is not `true`; a music or sound `count` over its `maxCount`; a video's `firstFrame` when
  `video.firstFrame` is not `true`, `references` when `video.references` is not `true` or over `video.maxReferences`
  (1 when left out), and `audio: true` when `video.audio` is not `true`.
- **Dropped**, and the rest is sent: `timestamps: "prefer"` without word times (it becomes `none`); a `format` that
  `speech.formats` does not list; `instructions` when `speech.instructions` is `false`; `granularity: "word"` without
  `transcript.words` (it becomes `segment`); an `aspect` that `image.aspects` does not list; a video's `audio: false`
  when `video.silent` is not `true`. A video `aspect` that `video.aspects` does not list becomes the nearest one it
  does. A length outside `seconds` is sent as it is: make the nearest you can.

### `run`

Standard input is one request:

```json
{"v": 1, "kind": "speech", "request": {"kind": "speech", "lines": [{"text": "Hello"}]}, "options": {}, "inputs": [], "outDir": "/tmp/open-artifacts-media-Ab12/", "config": {"speech": {"voice": "calm"}}}
```

| Field | Means |
| --- | --- |
| `v` | `1` |
| `kind` | `speech`, `transcript`, `image`, `music`, `sfx` or `video` |
| `request` | the request as the agent made it, without `options` and without what the daemon dropped; the files it names are replaced by their input names (`audio: "audio"`, `references: ["reference-1", …]`, a video's `firstFrame: "first-frame"`) |
| `options` | the request's group for this source: `options` is keyed by the source's name in `models.json` or by its provider's name, and each source gets only its own (`{}` when there is none) |
| `inputs` | `[{name, path, mime}]`: the recording to transcribe (`audio`), the reference pictures (`reference-1`, …), the picture a video starts on (`first-frame`), as absolute paths to read |
| `outDir` | an empty folder for the files you make; it is also the working folder |
| `config` | the source's settings, as in `describe` |

The requests:

| Kind | Fields | Limits of one call |
| --- | --- | --- |
| `speech` | `lines: [{text, say?}]` (`say`: what the voice is sent instead of `text`, such as a number written out), `voice?`, `instructions?` (the manner, never the words), `language?` (BCP 47), `format?` (`wav`, `mp3`), `timestamps?` (`require`, `prefer`, `none`) | 100 lines, 3,000 characters a line, 12,000 in all |
| `transcript` | `audio`, `language?`, `granularity?` (`segment`, `word`), `hints?` (names and terms, spelled as they should be written) | a recording of 25 MB, 100 hints |
| `image` | `prompt`, `aspect?` (`16:9`), `size?: {w, h}`, `count?`, `references?`, `background?` (`opaque`, `transparent`), `quality?` (`draft`, `standard`, `high`) | a prompt of 8,000 characters, 4 pictures, 4 references of 20 MB each |
| `music` | `prompt`, `seconds?`, `instrumental?`, `count?` | a prompt of 4,000 characters, 600 seconds, 4 clips |
| `sfx` | `prompt`, `seconds?`, `loop?`, `count?` | a prompt of 4,000 characters, 30 seconds, 4 clips |
| `video` | `prompt`, `seconds?`, `aspect?`, `size?: {w, h}`, `firstFrame?`, `references?`, `audio?`, `quality?` | a prompt of 4,000 characters, 60 seconds, 4 references of 20 MB each |

`quality` picks among the models the person set for the source: `config.image.models.draft`, `.standard` or `.high`,
with `standard` falling back to `config.image.model` (`config.video.models` likewise for a video). A `voice` left out means the person's choice
(`config.speech.voice`), else your default.

Answer with JSON lines on standard output:

```text
{"progress": {"done": 1, "total": 2}}
{"progress": {"done": 2, "total": 2}}
{"result": {"files": [{"path": "line-1.wav", "n": 1}, {"path": "line-2.wav", "n": 2}], "model": "my-voice-1", "voice": "calm"}}
```

or `{"error": {"code": "rate_limited", "message": "…"}}`. Progress lines (`{done, total?, note?}`) are optional. Lines
that are not JSON are skipped, and the first `result` or `error` line is the answer: what comes after it is not read.

The result:

| Field | Means |
| --- | --- |
| `files` | speech, image, music, sfx and video: `[{path, mime?, n?, words?, dur?, w?, h?}]`, each file you wrote in `outDir` (`path` relative to it). Speech: one file a line, `n` its line number from 1, `words: [{text, start, end}]` in seconds of that clip. Music and sound: one file a clip, `n` from 1. Video: one file, an MP4 (or WebM, MOV) |
| `model?` | the model that answered; the usage record shows it as it is |
| `voice?` | speech: the voice used |
| `failed?` | speech, music, sfx: `[{n, code, message}]`, the lines or clips that failed; the others are kept all the same |
| `text`, `language?`, `segments?` | transcript: `segments: [{start, end, text, words?}]`; without segments the daemon makes one of `text` |
| `revisedPrompt?` | image, video: the prompt as your model rewrote it |

- For MP3 files with a recognized encoder tag in the Xing or Info header, the duration excludes encoder delay
  and end padding. Durations are rounded up to the nearest hundredth of a second.
- The daemon measures every file itself: the seconds of a WAV or an MP3, the pixels of a PNG, JPEG, GIF or WebP, the
  size, seconds and sound track of an MP4 or a MOV (from its `moov` box, no decoder). The
  `dur`, `w` and `h` you give are used only when it cannot. Recognized file headers take priority over the extension
  and `mime`. A PNG returned in a `.jpg` file reaches the artifact as a `.png` with `image/png`.
- The call fails `upstream_error` when a file is outside `outDir`, was not written, is empty, or is not audio (speech,
  music, sfx), a picture (image) or a video (video); and when a speech, music or sound result has no clip, an image
  result no picture or a video result no video.
- A video takes minutes. Print a progress line now and then (`{"progress": {"done": 0, "note": "queued"}}`): the page
  waiting on a call re-arms its own wait on each one. Poll the vendor's task with a deadline of your own below the run
  limit, and on `SIGTERM` cancel the vendor's task if it can be cancelled, then exit.
- An error's `code` passes on when it is a media code (`rate_limited`, `session_expired` when the service refused the
  key, `invalid_request`, `unsupported`, `upstream_error`, …); any other becomes `upstream_error`. Its `message` (up to
  1,000 characters) and an optional `fix` reach the agent, with the key taken out.
- The exit code is not read: a program that ends without a `result` or `error` line fails `upstream_error`. The
  providers package exits 0 after a result and 1 after an error; do the same.

## Where it runs

- **No shell.** The program and its arguments run as `command` lists them. A command whose first word is `node` runs
  with the Node.js that runs Open Artifacts, so none is needed on `PATH`. `~`, or a program or an argument that
  starts with `~/`, is your home folder; nothing else is expanded (no `$VAR`, no `*`).
- **An empty folder** of its own, `outDir`, is its working folder. It is removed after the run, once the daemon has
  read the files.
- **A short environment**: the home, the user, `PATH`, the locale (`LANG`, `LC_*`), `TZ`, the temporary and `XDG_*`
  folders, Windows' system variables, proxies and certificates (`HTTPS_PROXY`, `NO_PROXY`, `NODE_EXTRA_CA_CERTS`,
  `SSL_CERT_FILE`, …), the npm registry, and `NO_COLOR=1`. Nothing else of the daemon's environment: settings your
  program needs go in the source's `options` in `models.json`, which reach it as `config.options`.
- **The key** is in `OPEN_ARTIFACTS_MEDIA_KEY` when the source has one, never in the arguments or on standard input.
  It is the source's `apiKey`: written as is, or `${ENV_VAR}`, read from the daemon's environment when the source
  runs. Never print it; the daemon takes it out of what it logs and passes on anyway.
- **A process group of its own.** The time limit (or a cancel) ends the whole group: `SIGTERM`, then `SIGKILL` 2 seconds
  later (on Windows, the process tree). When the program exits, anything it left running in its group is ended too.
- **The time limit** is the source's `timeoutMs` (1,000 to 1,800,000), 10 minutes when left out and never more for
  the kinds other than video; a video run has up to 30 minutes (a tool of a connector also has a limit for each of
  its calls: [How long](#a-tool-of-a-connector)). `describe` has 30 seconds and a test 2 minutes (a
  Settings test of a video source only runs `describe`).
- **Standard error** goes to the daemon's log, key taken out (the last 64 KB). The agent never sees it. Standard
  output may be 16 MB at most.

## A minimal example

A speech source in Node that "says" each line as silence, one WAV a line:

```js
#!/usr/bin/env node
// silent-voice.mjs: a speech source that "says" each line as half a second of silence and more, one WAV a line.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const verb = process.argv[2];
const say = (value) => process.stdout.write(`${JSON.stringify(value)}\n`);

let text = '';
for await (const chunk of process.stdin) text += chunk;
const input = text.trim() ? JSON.parse(text) : {};

/** `seconds` of silence: a 16 kHz, mono, 16-bit WAV. */
function silence(seconds) {
  const rate = 16000;
  const data = Math.round(seconds * rate) * 2;
  const wav = Buffer.alloc(44 + data);
  wav.write('RIFF', 0, 'ascii');
  wav.writeUInt32LE(36 + data, 4);
  wav.write('WAVEfmt ', 8, 'ascii');
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // one channel
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36, 'ascii');
  wav.writeUInt32LE(data, 40);
  return wav;
}

if (verb === 'describe') {
  say({
    kinds: ['speech'],
    label: 'Silent voice',
    remote: false,
    speech: { voices: [{ id: 'quiet', name: 'Quiet' }], defaultVoice: 'quiet', formats: ['wav'], timestamps: false },
  });
} else if (verb === 'run') {
  const { kind, request, outDir } = input;
  if (kind !== 'speech') {
    say({ error: { code: 'unsupported', message: `Silent voice makes speech only, not ${kind}.` } });
    process.exitCode = 1;
  } else {
    const files = request.lines.map((line, i) => {
      const name = `line-${i + 1}.wav`;
      writeFileSync(join(outDir, name), silence(0.5 + (line.say ?? line.text).length * 0.05));
      say({ progress: { done: i + 1, total: request.lines.length } });
      return { path: name, mime: 'audio/wav', n: i + 1 };
    });
    say({ result: { files, model: 'silence-1', voice: request.voice ?? 'quiet' } });
  }
} else {
  process.stderr.write('usage: silent-voice.mjs describe | run\n');
  process.exitCode = 2;
}
```

Try it by hand first, as the daemon would run it:

```bash
echo '{"v":1,"config":{}}' | node silent-voice.mjs describe
mkdir -p out
echo '{"v":1,"kind":"speech","request":{"kind":"speech","lines":[{"text":"Hello"}]},"options":{},"inputs":[],"outDir":"'"$PWD/out"'","config":{}}' | node silent-voice.mjs run
```

Use `process.exitCode` rather than `process.exit()`: on macOS a pipe is written asynchronously, and `process.exit()`
can cut off the last line.

## Add it

```bash
open-artifacts media add mine --kinds speech -- node /path/to/silent-voice.mjs
open-artifacts media test mine --out ~/silent.wav
```

Everything after `--` is the command. The first source of a kind becomes that kind's source; otherwise add
`--default`, or run `open-artifacts media use speech mine`. In `models.json` it is:

```json
{"media": {"sources": {"mine": {"command": ["node", "/path/to/silent-voice.mjs"], "kinds": ["speech"]}}, "default": {"speech": "mine"}}}
```

Give it a key with `--key-env NAME` (kept as `${NAME}`) or `--key-stdin`, never on the command line. In Settings →
Models on the home page, **Add a source** offers your own program too.

Then an agent's `Artifact {action: "call", url, name: "media", args: {kind: "speech", lines: [{text: "Hello"}]}}`
answers `{clips: [{n: 1, ref: "/_blob/<id>", mime: "audio/wav", dur: 0.75, bytes: 24044}], model: "silence-1",
voice: "quiet"}`, and the usage record counts 5 characters and 0.75 seconds.

Adding, changing and testing a source is the person's: inside an agent's session `open-artifacts media` (except
`list`) and the daemon's routes refuse it. `open-artifacts doctor` has a `media` item that says who answers each kind;
it reads the files only and runs nothing.

An agent app can be a source too, with its own models, through its adapter: see
[media from your app](media-adapter.md).

## A tool of a connector

A source can also be one tool of an MCP server you already have: a connector in `connectors.json`
([connectors](connectors.md)), or a server an agent app lends as `host:<name>`. No program of yours runs; a
**mapping** says how a request becomes the tool's arguments and where its files come back. It is data, never code.

```json
{"media": {"sources": {"studio": {
  "tool": {"server": "studio", "name": "say"},
  "kinds": ["speech"],
  "map": {"speech": {
    "args": {"text": "{text}", "voice_id": "{voice}", "model_id": "{model}", "output_directory": "{outDir}"},
    "result": {"from": ["content", "dir"]},
    "caps": {"formats": ["mp3"]},
    "voices": {"tool": "search_voices", "items": ["structuredContent.result[*]", "json[*]"], "id": "id", "name": "name"}
  }}
}}}}
```

Or, from the command line, `open-artifacts media add studio --server studio --tool say --kinds speech --map-file map.json`
with the `map` object in `map.json`; `open-artifacts media tools` lists the connectors' tools. In Settings → Models,
**Add a source** → **A tool of a connector** lists them too.

**Shipped mappings.** `preset` names one that ships, written from the official server's own source; `map` beside it
is laid over it, kind by kind (`args`, `result` and `caps` field by field; `voices`, `perCall` and `wait` whole). A
tool of the same name gets it when the command line or Settings adds the source.

| `preset` | Tool | Kinds | Checked against |
| --- | --- | --- | --- |
| `elevenlabs-speech` | `text_to_speech` (voices: `search_voices`) | speech | github.com/elevenlabs/elevenlabs-mcp, `elevenlabs_mcp/server.py` (0.12.2) |
| `minimax-speech` | `text_to_audio` | speech | github.com/MiniMax-AI/MiniMax-MCP, `minimax_mcp/server.py` |
| `minimax-image` | `text_to_image` | image | github.com/MiniMax-AI/MiniMax-MCP, `minimax_mcp/server.py` |
| `elevenlabs-sfx` | `text_to_sound_effects` (0.5–5 s, loops, one a call) | sfx | github.com/elevenlabs/elevenlabs-mcp, `elevenlabs_mcp/server.py` (0.12.2) |
| `elevenlabs-music` | `compose_music` (3–600 s, instrumental, one a call) | music | github.com/elevenlabs/elevenlabs-mcp, `elevenlabs_mcp/server.py` (0.12.2) |
| `minimax-video` | `generate_video` with `async_mode`, then `query_video_generation` (6 or 10 s, a first frame) | video | github.com/MiniMax-AI/MiniMax-MCP, `minimax_mcp/server.py` |

A shipped mapping must be for a tool of the bound name, and every kind the source makes must be mapped: otherwise the
source is refused when saved, and greyed out with the reason if `models.json` says so anyway.

**`args`** is a JSON object for each kind. For a tool with no parameters, give `"args": {}`. Without a shipped
mapping you must include this field. A string that is exactly `"{name}"` takes the request's value as it
is (a number stays a number); `"… {name} …"` puts it in text; a value the request does not have leaves the argument out,
so the tool's own default applies. `{"$from": "quality", "map": {"draft": "1K"}, "default": "2K"}` looks a value up;
`{"$from": "seconds", "nearest": [6, 10]}` takes the closest of the numbers a tool accepts (a tie takes the smaller).
The request's options are never put in. The names:

| Name | Is |
| --- | --- |
| `text`, `line`, `n` | Speech, once per line: the words to say (a line's `say`, else its `text`), the line's text, its number. |
| `voice`, `format`, `instructions`, `language` | The request's, or the source's saved `voice`. |
| `prompt`, `count`, `aspect`, `quality`, `size.w`, `size.h`, `background` | A picture's request. |
| `model` | The source's model for the kind (its `models` tier for the request's `quality`, else `model`). |
| `outDir` | A folder the daemon made for this call (for speech, one per line): the only folder files are read from. |
| `seconds`, `ms`, `instrumental`, `loop`, `audio` | Music: `prompt`, `seconds`, `instrumental`, `count`. Sound effects: `prompt`, `seconds`, `loop`, `count`. Video: `prompt`, `seconds`, `aspect`, `size.w`, `size.h`, `quality`, and `audio`, whether it wants sound (`true` or `false`); no `count`. `seconds` is brought into `caps.seconds` when the mapping gives that range; `ms` is the same length in milliseconds. With `perCall`, `count` is the clips this call is asked for and `n` the number of its first. |
| `task` | Only in `wait.args`: the id of the job the first answer gave. |
| `audio`, `references`, `reference`, `firstFrame` | A transcript's recording, a picture's or a video's references, a video's first frame: copies in the call's own folder, never the artifact's files. |
| any other | The kind's settings in the source (`speech: {"speed": 1.1}` is `{speed}`). |

**Where files come from** (`result.from`, tried in its order; `["content", "dir"]` when left out):

- `content`: the result's `audio` and `image` blocks, and `resource` blocks with a `blob`, of the kind's type;
- `dir`: files the tool wrote in `{outDir}`. With `result.paths` (places in the result, below), only the paths named
  there, each checked once links are followed: a path outside `{outDir}` is refused, and the call fails saying so.
  Without, every plain file in it (a link is passed over);
- `url`: `https` addresses, from `result.urls` or anywhere in the result's text, structured content and resource
  links. Each is fetched with no credential, refused when its name has any address of this computer or its network
  (loopback, private, link-local, shared, …), with each of at most 3 redirects checked the same way, up to 64 MB and
  60 seconds. Its type is checked from its bytes.

Nothing else is read. A transcript's text comes from `result.text` (default `structuredContent.text`, then the text
blocks), with `result.segments`, `result.language` and `result.model` if you give them. For music and sound effects,
`result.n` says each file's clip number (counted in the call, in the files' order) and `result.failed` the clips the
call could not make (numbers, or `{n, message}`); without them the files are the clips in order. `result.revisedPrompt`
is a picture's or a video's prompt as the service rewrote it. A clip's length, a video's size and whether it has sound
are always read from the file itself.

**Places** in a result: `structuredContent…`, `content…`, `json…` (the list of text blocks that read as JSON) or `text`
(the text blocks joined), then `.key` steps and `[*]` for every item of a list, such as `structuredContent.url` or
`json[*].text`.

**What it can do** is `caps`, the same fields a command source's `describe` answers, and the least where it says
nothing: no word times, `instructions` only when `args` uses `{instructions}`, no reference pictures or transparent
background unless `caps` says so and `args` uses them, one picture a call unless `maxCount`, no transcript segments
unless `result.segments`. Music, sound effects and video are mapped the same way: `instrumental`, `loop`, a video's
`firstFrame`, `references` and `silent` only when `caps` says so and `args` uses `{instrumental}`, `{loop}`,
`{firstFrame}`, `{references}` and `{audio}`; a video has no sound track unless `caps.audio` is `true` (a request
with `audio: true` is refused, and the kind's line says "no sound"); one clip a request unless `perCall` (below), or
`maxCount` with `{count}` in `args`. What a request must have and the source cannot do (no
singing, a loop, a first frame, pictures to follow, sound) is refused before any call; what it only wishes (a length,
an aspect, a size, silence) is made as near as the tool can. Voices: `caps.voices`, or `voices`, a tool listed by name
that the daemon calls to list them.

**Several calls.** `perCall` (music and sound effects, 1 to 4) is the most clips one call makes: a request for more is
made in as many calls as it needs, each with its own `{count}` and `{n}`, up to `caps.maxCount` (4 when unsaid). A
clip that fails (an error answer, `result.failed`, no file) is named in the answer's `failed`, as a vendor's is, and
the others are kept; a connector that stops answering ends the calls, the clips left failing with it. The request
counts once in the hourly limit, and its usage record counts every second made.

**A long job.** Some tools start a job and answer its id; another tool of the same server is asked until it is done.
`wait` says so, as data:

```json
"wait": {
  "tool": "query_video_generation",
  "args": {"task_id": "{task}", "output_directory": "{outDir}"},
  "task": {"after": "Task ID: "},
  "pending": {"text": ["still processing"]},
  "every": 20
}
```

`task` is where the first answer gives the id: `places`, or `after`, the word just after those words in its text.
`pending` is how an answer says the job still runs: words in its text (case ignored), or one of `values` at `places`.
The daemon asks only that tool, every `every` seconds (5 at least, 10 when unsaid), within the kind's time limit (a
video's 30 minutes), and stops when the call is cancelled or the daemon stops. The first answer that does not say
the job still runs ends it: its files are read as above, and none fails the call with its words. A server that does
not list the tool makes the source unavailable, saying so. A video is answered as a task in any case.

**How long.** The request keeps to its kind's limit (the source's `timeoutMs`; a video's 30 minutes), and each call
of a tool also has its own limit. A connector of `connectors.json` has up to 10 minutes, including time waiting for
HTTP headers or the next event. The client keeps waiting through a quiet spell without sending the request again.
For calls with a timeout above 5 minutes, the client follows only same-origin HTTP 307 and 308 redirects.
A server lent by an agent app has a 2-minute limit. For a single call that takes 2 to 10 minutes, configure the
server in `connectors.json`. For longer jobs use `wait` to poll with short calls within the kind's overall limit.
The error names the limit reached and warns that the service may already have made the file and charged for it.
Settings, `open-artifacts media add` and `open-artifacts doctor` warn about the 2-minute limit when a lent server
makes music or a video in one call.

**Calls.** Speech is one call per line; a line the tool fails is named in the answer's `failed`, and the rest are
kept. A result with `isError: true` fails the call with the tool's own words (cut to 300 characters). The daemon calls
only the bound tool, the voices tool its mapping names and the tool its `wait` names. Binding is the person's consent: no confirmation for each
call, and an agent's call does not ask; a page's first call of a kind still opens the media consent dialog. The calls
count as the artifact's connector calls do. Neither the arguments nor the tool's answers reach the log or the usage
record, which counts characters, seconds, pictures and a video's pixels as for any source. The limits, the queue, the stored uploads and
their provenance are the same.

**When it cannot answer.** A connector that is not in `connectors.json`, is turned off or fails to read, or a
`host:<name>` that no connected app lends, makes the source unavailable with the reason, in Settings, in
`open-artifacts media list`, and in what the agent is told; a call answers `upstream_error` saying it.
`open-artifacts doctor` reads `connectors.json` to say the same, without starting anything.
