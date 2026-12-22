# @openartifactsai/media-providers

The command source the daemon's media gateway starts for the vendors Open Artifacts knows: speech from text (TTS),
transcripts of recordings (ASR), pictures, music, sound effects and video clips from a prompt, from OpenAI, ElevenLabs,
Google Gemini, Volcengine Ark, and a long tail of speech vendors through
[Speech SDK](https://github.com/Jellypod-Inc/speech-sdk). All vendor code lives here.

The daemon starts the command once a request, as it would start a person's own media program. It never runs through a
shell, its key is in the environment, and it writes only into the folder the request names.

## The command

The protocol is `MEDIA_COMMAND` in `@openartifactsai/protocol` (`packages/protocol/src/media.ts`), with
`MediaCommandRequest`, `MediaCommandLine`, `MediaCommandResult` and `MediaSourceDescription`.

```text
node src/bin.ts describe    stdin: {"v": 1, "config": {...}} (or nothing)
                            → one MediaSourceDescription line
node src/bin.ts run         stdin: one MediaCommandRequest
                            → {"progress": {"done": k, "total": n}} lines, then {"result": {...}} or {"error": {code, message}}
node src/bin.ts providers   → the catalog: a JSON array of MediaProviderInfo (no network)
```

- The source is chosen by `config.provider` (`openai`, `elevenlabs`, `gemini`, `ark`, `speech-sdk`). `describe`
  without a provider describes the package (its kinds). `describe` asks the vendor nothing for music, sound effects
  and video: what each can do comes from the settings alone (the model chosen sets its ranges).
- The key is read from `OPEN_ARTIFACTS_MEDIA_KEY` only: never an argument, never standard input. It is taken out of
  every line written (standard output and standard error), whole and any piece of 6 or more characters from its start
  or end. A vendor with a `baseUrl` on this computer (`localhost`, `127.x.x.x`, `[::1]`) needs no key; `describe` says
  `remote: false` for it.
- Exit code: 0 with a `result` line, 1 with an `error` line, 2 for an unknown subcommand (usage on standard error).
- Input files come as `inputs` (`{name, path, mime}`), and the request names them: `audio: "audio"`,
  `references: ["reference-1", …]`, a video's `firstFrame: "first-frame"`. A file without an extension is uploaded
  under one from its type.
- Files are written into `outDir` only, and the result gives their absolute paths: speech `line-<n>.wav` (or `.mp3`),
  pictures `image-<i>.png` (or the type the vendor made), music `music-<n>.mp3` and sound effects `sfx-<n>.mp3` (or
  `.wav`, by the bytes), a video `video-1.mp4`. The daemon measures every file itself.
- The request's `options` (its group for this source) go to the vendor as they are: merged into the JSON body (OpenAI,
  ElevenLabs, Gemini's video, Ark), added as form fields (transcripts), merged into `generationConfig` (Gemini's
  pictures and music), or passed as `providerOptions` (Speech SDK). One is the package's own and is not sent:
  `waitSeconds`, how long a video task is waited for (below).
- Nothing is followed through a redirect (the key would go along); a picture answered as a link is downloaded without
  the key.

### Speech

One file a line, `n` the line's number from 1; the voice is sent `say` when the line has one, else `text`. A line that
fails goes to `failed` (`{n, code, message}`) and the others go on, except a refused key (or a request the source
cannot do), which stops the rest ("not tried"). When no line was recorded, the answer is the first line's error. A
progress line follows each line. `format` is `wav` unless the request asks for `mp3`. Words (`files[].words`) are given
when the request's `timestamps` is `prefer` or `require`; `require` on a source without word times is `unsupported`
before anything is sent.

### Music and sound effects

One request a clip, `n` the clip's number from 1 (`count`, at most 4). A clip that fails goes to `failed`
(`{n, code, message}`) and the others go on, except a refused key, which stops the rest ("not tried"); when no clip
was made, the answer is the first one's error. A progress line follows each clip, and one every 20 seconds while a
clip is made (`{done, total, note}`). `seconds` is a wish: it is kept within the model's range.

### Video

One clip (`video-1.mp4`). `seconds` becomes the nearest whole second the model makes; `aspect` or `size` the nearest
aspect it makes (none asked, none sent); the resolution is the tier nearest the shorter side of `size`, else by
`quality`: `draft` the model's lowest, `standard` 720p, `high` 1080p. The model is `video.models[quality]`, else
`video.model`, else the provider's default. `audio: false` leaves the sound out where the vendor can; elsewhere it is
only a wish. A first frame, references and a sound track the source cannot make are `unsupported` before anything is
sent.

A clip takes minutes. While a request is open or a vendor's task is asked after, a progress line goes out at least
every 20 seconds (`{done: <seconds since the start>, note}`, the note the vendor's status, `queued` or `running`). A
task is asked after every 5 seconds until it ends, for at most `options.waitSeconds` (at most 25 minutes, the default);
past it the task is cancelled and the run fails with `upstream_error`, saying how long it waited.

SIGTERM or SIGINT (the daemon's cancel or its time limit; it sends SIGKILL 2 s later) stops a run: a vendor's task it
waits for is cancelled (Ark `DELETE`, Gemini `POST …/cancel`, at most 1.5 s), and it answers `cancelled`, within 1.5 s
whatever is still going.

### Errors

| What happened                                   | `code`             |
| ----------------------------------------------- | ------------------ |
| HTTP 401 / 403 (in fixed words: "refused the key") | `session_expired` |
| HTTP 401 / 403 whose message is about the account's plan (a feature for paid plans) | `session_expired`, in the vendor's words |
| No key set for a vendor that needs one          | `session_expired`  |
| HTTP 429                                        | `rate_limited`     |
| HTTP 400 / 413 / 422, a request of the wrong shape | `invalid_request` |
| A prompt the vendor declines (moderation, safety, sensitive content; Gemini's `prohibited_content`, `recitation`, `blocklist`; ElevenLabs' `bad_prompt`), in the vendor's words, also a video task that failed for it | `refused` |
| A video task that failed for a quota or rate limit | `rate_limited` |
| The run was stopped (SIGTERM, SIGINT)           | `cancelled`        |
| HTTP 404, 5xx, a redirect, an unreachable vendor | `upstream_error`  |
| A kind or a need the source lacks (word times, a transparent background, references) | `unsupported` |

## Providers

Settings are the source's entry in `models.json` (`config`): `baseUrl`, and per kind `model`, `models` (by quality:
`draft`, `standard`, `high`) and `voice`.

| Provider | Speech | Transcript | Image | Music | Sound effects | Video |
| -------- | ------ | ---------- | ----- | ----- | ------------- | ----- |
| `openai` | yes | yes | yes | | | |
| `elevenlabs` | yes | yes | | yes | yes | |
| `gemini` | | | yes | yes | | yes |
| `ark` | | | | | | yes |
| `speech-sdk` | yes | | | | | |

### `openai`: speech, transcript, image

OpenAI and servers that answer its API. `Authorization: Bearer <key>`. Key variable: `OPENAI_API_KEY`
([get one](https://platform.openai.com/api-keys)). `baseUrl` default `https://api.openai.com/v1`.

- Speech on OpenAI itself: the Realtime API, since OpenAI's Speech API models (`gpt-4o-mini-tts`, `tts-1`, `tts-1-hd`)
  shut down on 2027-01-06. `speech.model` (default `gpt-realtime-2.1-mini`; also `gpt-realtime-2.1`). One WebSocket a
  call, `wss://{base host}/v1/realtime?model=…` with `Authorization: Bearer <key>`; the session is set to answer audio
  (`audio/pcm`, 24 kHz) in the voice, with the request's `instructions` as the speaking style; each line is one
  out-of-band response (`conversation: "none"`) told to say the line as written, its audio made into WAV (no MP3). A
  line whose audio transcript does not read as the line (the model answered it instead) fails with `upstream_error`.
  Voice from the request, else `speech.voice`, else `marin` (marin, cedar, alloy, ash, ballad, coral, echo, sage,
  shimmer, verse, or a custom voice's `voice_…` id; fable, nova and onyx are refused as `unsupported`). The request's
  `options` are fields of the session (`{audio: {output: {speed: 1.1}}}`). No word times. A refused connection is
  explained by `GET {base}/models/{model}` (a refused key, a model the account lacks).
- Speech on another server (`baseUrl` not OpenAI's), or an older model named on OpenAI: `POST {base}/audio/speech`, the
  API many services and local servers copy. `speech.model` (default `gpt-4o-mini-tts`; also `tts-1`, `tts-1-hd`, which
  take no `instructions`), voice from the request, else `speech.voice`, else `alloy` (alloy, ash, ballad, cedar,
  coral, echo, fable, marin, nova, onyx, sage, shimmer, verse). WAV or MP3; no word times.
- Transcript: `POST {base}/audio/transcriptions`. `transcript.model`: on OpenAI itself `gpt-transcribe` by default,
  which answers the text alone (`segments: []`, described as `words: false, segments: false`) and the languages it
  heard; `whisper-1` answers segments and, with `granularity: "word"`, words, until OpenAI shuts it down on
  2027-02-26. On another server the default is `whisper-1`. `hints` are sent as the prompt.
- Image: `POST {base}/images/generations`, or `POST {base}/images/edits` with reference pictures. Model: `image.models`
  for the quality, else `image.model`, else `gpt-image-2.6-flare` (also `gpt-image-2.6-sunburst`, finer detail, and
  the 2.5 pair). The size is the nearest of `1024x1024`, `1536x1024`, `1024x1536`, `1536x864` (16:9) and `864x1536`
  (9:16) to the request's aspect. Doubao Seedream 5.0 Flash, 5.0 Pro and 5.5 on a compatible server also get these
  five sizes. Other models get the first three. Quality draft → `low`, standard → `medium`, high →
  `high`; transparent backgrounds. A `dall-e-*` model, where a server still has one, gets one picture a request, no
  references and no transparency.
- No music, sound effects or video: OpenAI has no music or sound-effect API, and its Videos API and every Sora model
  shut down on 2026-09-24 with no replacement.

### `elevenlabs`: speech, transcript, music, sound effects

Header `xi-api-key`. Key variable: `ELEVENLABS_API_KEY` ([get one](https://elevenlabs.io/app/settings/api-keys)).
`baseUrl` default `https://api.elevenlabs.io`.

- Speech: `POST {base}/v1/text-to-speech/{voice}/with-timestamps`, word times from its character alignment (white space
  splits words; each Chinese or Japanese character is a word). `speech.model` (default `eleven_multilingual_v2`). Voice
  from the request, else `speech.voice`, else `JBFqnCBsd6RMkjVDRZzb` ("George", a premade voice every account has).
  WAV is raw 16-bit mono PCM wrapped in a WAV header, at `speech.sampleRate` (16000, 22050, 24000 or 44100; default
  24000, since 44.1 kHz PCM needs a Pro plan); MP3 is `mp3_44100_128`. The request's `language` is sent only to the
  v2.5 models (the others refuse one). `describe` lists the account's voices (`GET {base}/v1/voices`) when a key is set.
- Transcript: `POST {base}/v1/speech-to-text` (`transcript.model`, default `scribe_v3`; also `scribe_v2`). Segments end at a sentence's
  end or where more than a second of silence lies between two words; their words are given with
  `granularity: "word"`. `hints` are not sent.
- Music: `POST {base}/v1/music?output_format=mp3_44100_128`, `{prompt, model_id, music_length_ms?,
  force_instrumental?}`, one request a clip. `music.model` (default `music_v2_5`; also `music_v2`), always sent:
  `music_v1`, the API's own default, is removed on 2027-01-31 and is left out. `seconds` is sent as `music_length_ms`
  within 3 s to 10 minutes (none asked, the model chooses); `instrumental: true` as `force_instrumental: true`. The
  Music API is for paid plans: a refusal that says so keeps the vendor's words.
- Sound effects: `POST {base}/v1/sound-generation?output_format=mp3_44100_128`, `{text, model_id, duration_seconds?,
  loop?}`, one request a clip. `sfx.model` (default `eleven_text_to_sound_v3`; `eleven_text_to_sound_v2` is removed on
  2027-03-01 and is left out). `seconds` within 0.5 to 30 s (none asked, the model chooses); `loop: true` for a seamless
  loop. `prompt_influence` and `seed` go through `options`.

### `gemini`: image, music, video

Google Gemini. Header `x-goog-api-key`. Key variables: `GEMINI_API_KEY`, `GOOGLE_API_KEY`
([get one](https://aistudio.google.com/apikey)). `baseUrl` default `https://generativelanguage.googleapis.com`.
Veo is not offered: it is shut down on the Gemini API (Veo 3.1's preview on 2026-10-22, Veo 3.0 and 2.0 on
2026-06-30); nor is Lyria RealTime (shut down on 2026-12-15). Gemini has no sound-effect model.

Image: `POST {base}/v1beta/models/{model}:generateContent`, one picture a request (a request for 4 is 4 requests). Model:
`image.models` for the quality, else `image.model`, else `gemini-nano-banana-3`, Google's choice for new work (also
`gemini-3.1-flash-image`, `gemini-3.1-flash-lite-image`, the cheapest, and `gemini-3-pro-image`;
`gemini-2.5-flash-image` shuts down on 2027-03-15).
Reference pictures go inline; the aspect ratio is the request's, or the nearest of 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4,
9:16, 16:9, 21:9. No transparent backgrounds.

Music (Lyria): `POST {base}/v1beta/models/{model}:generateContent` with the prompt, one request a clip (at most 4).
`music.model` (default `lyria-4`, about 45 s to 5 minutes; also `lyria-3.5`, 10 s to about 3 minutes, and
`lyria-3-clip-preview`, a fixed 30 s clip). Lyria takes no length or "instrumental" field: the length is said in the
prompt (`About 120 seconds long.`, within the model's range; none for the fixed clip), and `instrumental: true` as
`Instrumental only, no vocals.` The audio comes as inline data, its type read from its bytes (MP3 or WAV); lyrics that
come with it are left out. A clip may take minutes (the request waits up to 5 minutes).

Video (Gemini Omni Flash, the Interactions API) uses `Api-Revision: 2026-05-20` on [interaction requests](https://ai.google.dev/gemini-api/docs/background-execution)
to read the [REST `steps` schema](https://ai.google.dev/gemini-api/docs/omni#rest-response-schema). File downloads omit the revision.
`POST {base}/v1beta/interactions` takes `{model, input, response_format:
{type: "video", duration: "<N>s", aspect_ratio, resolution}}`. `video.model` (default `gemini-omni-1.2-flash`;
`gemini-omni-1.1-flash` is deprecated and left out). 3 to 15 s (default 10), 16:9 or 9:16, 360p, 720p, 1080p or 4k.
One reference picture goes inline with the prompt (the model decides how to use it); it cannot start on a given first
frame. Every clip has a sound track: `audio: false` is not kept. The answer is the finished interaction, its video in
the `model_output` step (inline, or a `uri`, fetched with the key only at the `baseUrl`'s own address); one still
`in_progress` is asked after at `GET {base}/v1beta/interactions/{id}` and cancelled with `POST …/{id}/cancel`. A
failed interaction keeps its errors' words (a safety, `prohibited_content`, `recitation` or `blocklist` error is
`refused`). It is for the paid tier.

### `ark`: video

Volcengine Ark (Seedance). `Authorization: Bearer <key>`. Key variable: `ARK_API_KEY`. `baseUrl` default
`https://ark.cn-beijing.volces.com/api/v3`.

A clip is a task: `POST {base}/contents/generations/tasks` (`{model, content, resolution, ratio, duration,
generate_audio, watermark: false}`), asked after at `GET {base}/contents/generations/tasks/{id}` (`queued`, `running`,
then `succeeded`, `failed`, `expired` or `cancelled`), and its `content.video_url` downloaded without the key (the
link is another host's and lasts 24 hours). A stopped run or one past its wait sends `DELETE …/tasks/{id}` (a queued
task is cancelled; a running one cannot be). `video.model` (default `doubao-seedance-2-0-260128`, 480p to 1080p, 4 to
15 s; also `doubao-seedance-2-5-260628`, 4 to 30 s, and `doubao-seedance-2-6-261215`, 720p and 1080p, 4 to 30 s), or an
endpoint id (`ep-…`), for which it promises what every model makes (720p and 1080p, 4 to 15 s). Ratios 16:9, 4:3, 1:1,
3:4, 9:16, 21:9. The first frame (`role: "first_frame"`) and one picture to follow (`role: "reference_image"`) go as
data URLs (PNG, JPEG or WebP). A sound track unless `audio: false` (`generate_audio: false`). A failed task keeps the
vendor's words: sensitive content is `refused`, a quota `rate_limited`. Ark has no music or sound-effect API here.

### `speech-sdk`: speech

Many more speech vendors through `@speech-sdk/core@0.38.0` (`generateSpeech`). `speech.model` is `provider/model`
(`cartesia/sonic-2`) or a bare provider for its default model: `openai`, `elevenlabs`, `google`, `cartesia`, `deepgram`,
`heygen`, `hume`, `inworld`, `fish-audio`, `gradium`, `murf`, `resemble`, `fal-ai`, `mistral`, `xai`, `minimax`,
`speechify`, `smallest-ai`. A voice id is needed (the request's, or `speech.voice`). The key goes to the vendor's factory
as `apiKey`, and `baseUrl` as `baseURL`. Key variables: `TTS_API_KEY`, or the vendor's own (`CARTESIA_API_KEY`,
`DEEPGRAM_API_KEY`, …). Word times come from ElevenLabs, Cartesia, Hume, Inworld, Murf and Resemble models; with
`timestamps: "prefer"`, a model without them records without. Its `openai` models (`gpt-4o-mini-tts`, `tts-1`) are
OpenAI's Speech API, which shuts down on 2027-01-06: for OpenAI, use the `openai` provider.

The SDK is not bundled. It is looked for in:

1. `OPEN_ARTIFACTS_MEDIA_SPEECH_SDK`, a folder that has it installed (only there, when it is set);
2. `${XDG_CACHE_HOME:-~/.cache}/open-artifacts/media/speech-sdk/0.38.0`;
3. `${XDG_CACHE_HOME:-~/.cache}/open-artifacts/tts/0.38.0`, where the motion type's voiceover tool installed it.

Else the first run installs it into the second folder with npm (`--ignore-scripts`, without the key in npm's
environment), and says so in a progress line.

## Tests

```bash
node --import ./scripts/test-env.mjs --test packages/media-providers/test/*.test.ts
```

The tests run the real command as a child process with a minimal environment and a made-up key, against a fake vendor
on `127.0.0.1` and a fake Speech SDK in a temporary folder: no request leaves the computer and nothing is installed.
They make long runs quick with `OPEN_ARTIFACTS_MEDIA_POLL_MS` (how often a task is asked after) and
`OPEN_ARTIFACTS_MEDIA_HEARTBEAT_MS` (how often a progress line is sent while waiting), each at most the default; the
daemon never hands a command these.
