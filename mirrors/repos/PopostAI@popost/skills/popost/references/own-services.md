# Bringing your own services

popost.ai's hosted services are the recommended way (nothing to install, one account), and every one of them can be replaced by a service the user runs or pays for
themselves. This page is the contract for that: what popost calls, with which input, and what it expects back. popost
ships no adapter: the user's Agent writes a small one for the service the user chose, following this page, and points
popost at it. For speech there is an example to copy, for a service that gives free keys.

## How an adapter is plugged in

- One environment variable per capability holds a command line: the program and its first arguments, split at spaces
  (no spaces inside a path). popost appends the arguments listed below, waits for the command to end and reads the file
  it wrote.
- Exit code 0 means the output file is complete. Any other exit code is a failure; popost reports the last lines of the
  adapter's stderr, so write the reason there in one sentence.
- All paths popost passes are absolute. The adapter writes only the output file it was given (and the optional file
  beside it where one is listed).
- Keys stay in the adapter's own environment or credential store. popost never reads, prints or stores them.
- An adapter that is set is used first; popost's hosted service is used only when none is set. popost never falls back
  from a failing adapter to a paid hosted call by itself.
- `POPOST_TOOL_THREADS` tells the adapter how many processor threads it may use.
- Check the set-up with `popost video doctor`, then run the smallest command of the table on a short file before a
  real production.

## Capabilities

| Capability | Variable | Used by | Called as |
|---|---|---|---|
| Speech to text (ASR) | `POPOST_ASR_CMD` | `video transcript`, `video describe`, `video readback`, `video speech-check` | `<cmd> <audio.wav> <out.json> [language]` |
| Text to speech (TTS) | `POPOST_TTS_CMD` | `video plan --voice`, `video template fill --speak`, `video retarget --speak` | `<cmd> <text.txt> <out.wav> [voice] [speed]` |
| One shared voice for a speaker | `POPOST_VOICE_CMD` | `video voice speak --speaker` | `<cmd> <request.json> <out.wav>` |
| On-screen text (OCR) | `POPOST_OCR_CMD` | `video text`, `video describe`, `video readback` | `<cmd> <list.json> <out.json>` |
| Clips and pictures for a video | `POPOST_GEN_CMD` | `video materials` | `<cmd> video\|image <request.json> <out-file>` |
| Lip synchronisation | `POPOST_LIPSYNC_CMD` | `video materials` (a request with `speech.mode: "lip-sync"`), `video speech` | `<cmd> <request.json> <out.mp4>` |
| Pictures for an image post | channel `custom` | `settings --channel custom`, `image prepare / quote / run` | a private JSON profile, see below |

### Speech to text

- Input: a mono 16 kHz PCM WAV; `language` (such as `zh`, `en`) only when the user gave one.
- Output `out.json`: `{ "language": "zh", "words": [{ "text": "...", "start": 1.02, "end": 1.16, "confidence": 0.99 }] }`.
- Times are seconds from the start of the file. One entry per word; for Chinese, Japanese and Korean one entry per
  character is best. A Latin word that begins a new word starts with a space when the service splits words into pieces.
- Word times are required: captions, cuts and the check of generated speech follow them. A service that returns only
  sentences is not enough.
- Without a service of the user's own, `popost video transcriber prepare` installs a transcriber that runs on this
  machine at no charge (video-tools.md); no adapter is needed for it.

### Text to speech

- Input: `text.txt` holds one line to speak, UTF-8. `voice` is passed through as the user wrote it (the adapter decides
  what names it accepts). `speed`: 1 is normal, 0.5 to 2.
- Output: a WAV at `out.wav` (PCM, mono or stereo).
- Optional, and worth having: `<out.wav>.words.json` with `{ "words": [{ "text", "start", "end" }] }` in seconds. With
  it, captions follow the spoken words exactly; without it popost spreads the line's words evenly or needs a
  transcriber.
- A service with no speed setting should change the speed itself after speaking, keeping the pitch.

#### A free key of the user's own

For a user who wants a voice-over on a key of their own and has none yet. Xiaomi MiMo speaks Chinese and English and
was free for a limited time in December 2026; its price page says whether it still is.

1. The user signs in at https://mimo.mi.com/ , opens the API platform's console and creates an API key
   (https://mimo.mi.com/platform/console/api-keys ).
2. The user puts the key in the environment the Agent runs in, as `MIMO_API_KEY`. It is not pasted into the chat, and
   not written into the project.
3. The Agent saves this adapter outside the project, in a path without spaces, such as `~/.popost/mimo-tts.mjs`:

```js
// <text.txt> <out.wav> [voice] [speed]
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const [textFile, out, voice, speed] = process.argv.slice(2);
const fail = (why) => { console.error(why); process.exit(1); };
if (!process.env.MIMO_API_KEY) fail('MIMO_API_KEY is not set.');
const ask = () => fetch('https://api.xiaomimimo.com/v1/chat/completions', {
  method: 'POST',
  headers: { 'api-key': process.env.MIMO_API_KEY, 'content-type': 'application/json' },
  body: JSON.stringify({
    model: 'mimo-v2.5-tts',
    messages: [{ role: 'assistant', content: readFileSync(textFile, 'utf8').trim() }],
    audio: { format: 'wav', voice: voice || '冰糖' },
  }),
});
let answer = await ask();
for (let i = 1; answer.status === 429 && i <= 4; i++) { await new Promise((r) => setTimeout(r, i * 5000)); answer = await ask(); }
if (!answer.ok) fail('Speech service: HTTP ' + answer.status + ' ' + (await answer.text()).slice(0, 300));
const data = (await answer.json()).choices?.[0]?.message?.audio?.data;
if (!data) fail('Speech service: no recording in the answer.');
const wav = Buffer.from(data, 'base64');
if (!speed || Number(speed) === 1) writeFileSync(out, wav);
else if (spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', '-', '-af', 'atempo=' + Number(speed), out], { input: wav }).status !== 0) fail('ffmpeg could not change the speed.');
```

4. Set `POPOST_TTS_CMD="node /absolute/path/mimo-tts.mjs"` and name one of the service's voices wherever popost takes a
   voice (`--voice`, `"voice"` in a fill): 冰糖, 茉莉 (female), 苏打, 白桦 (male) in Chinese; Mia, Chloe (female), Milo,
   Dean (male) in English. A name that starts with `popost:` is still spoken by popost.ai.
5. Speak one line and let the user hear it before the whole script. The service gives no word times: a transcriber
   measures them (above), or popost spreads each line's words evenly.

Another service works the same way: change the address, the header and the body.

### One shared voice

- `request.json`: `{ "text", "speaker", "referenceAudio", "voice"? }`. `referenceAudio` is the recording the speaker was
  registered with; `voice` is the service's own voice name when the user fixed one.
- Output: a WAV of exactly that text in that voice. The same voice must come out for every line of the speaker; an
  adapter that cannot reproduce the voice must fail and never substitute another one.

### On-screen text

- `list.json`: `[{ "frame": 120, "file": "/abs/000120.jpg" }]`.
- `out.json`: `[{ "frame": 120, "lines": [{ "text": "...", "confidence": 0.97, "box": [x, y, w, h] }] }]`, the box as
  fractions of the frame (0 to 1), `x, y` its top left corner.
- `POPOST_OCR_JOBS` runs several adapters side by side (default 1).

### Clips and pictures for a video

- First argument: `video` or `image`.
- `request.json`: `{ "prompt", "seconds"?, "aspect"?, "images"?, "videos"?, "audios"?, "firstFrame"?, "lastFrame"? }`.
  References and frames are local paths; frames are sent only without references.
- Output: the clip (MP4) or picture at `out-file`, and one JSON line on stdout: `{ "credits"?: number }` (what it cost,
  in the adapter's own unit, when known).
- Price before work: for a request with `"priceOnly": true` the adapter makes nothing, prints
  `{ "confirm": { "credits": n } }` and exits with code 3. An adapter that wants the user's agreement before any paid
  call answers every request that way until it is called with the agreement its own options define.
- Failure: a non-zero exit code, and when it can say more, `{ "error": { "code", "retryable"?, "reason"?,
  "refundedCredits"? } }` on stdout. `CONTENT_REJECTED` is the code for a content refusal; popost does not send that
  request again by itself.
- Every call may cost the user money at their service: the adapter must price and limit it. popost cannot.

### Lip synchronisation

- `request.json`: `{ "video", "audio", "text", "speaker" }`: the generated clip, the final voice, its words and who
  speaks.
- Output: an MP4 whose mouth follows that audio, at least as long as the audio. popost then puts the audio on it.
- Passing the audio to a general video model as a reference is not lip synchronisation. Without a real tool, a person
  on camera speaks with the model's own voice.

### Pictures for an image post

- `popost settings --channel custom`, and `--config` pointing at a private JSON profile (the template is
  `assets/provider-profiles.example.json` in the Skill).
- The profile states the address, the model, the name of the environment variable that holds the key, what the service
  can do (`capabilities`: reference pictures, aspect ratios), how reference pictures are sent, the size for each aspect
  ratio and the billing unit.
- Only what the profile declares is used: a service that returns pictures is not assumed to edit, to take references
  or to give transparent output.
- A price popost cannot learn is shown as unknown, never as free; the user accepts it explicitly
  (`--accept-unknown-cost`).
- A service whose protocol the profile cannot describe needs a host tool instead: channel `host`, where the Agent
  makes the picture with its own tool and registers the file with `image complete`.

## What an adapter must never do

- Report success without the output file, or write a placeholder (silence, a blank picture, text spread without
  speech).
- Fall back to another voice, model or service without saying so in its output.
- Print a key, or write one into the project.
- Spend without a limit: paid adapters take their ceiling from their own options or environment.
