# Media toolkit

The tools a team uses to make videos on this machine. The video engine renders a narrated, captioned video from a
script and HTML scenes. The other tools check it, cut Shorts from long videos, lay a video out for each platform,
make pixel art and images, and back up a published project. Narration costs nothing by default: a voice on this
machine reads it.

`flywheel media install` installs what the tools need (ffmpeg, Python packages, Playwright and its Chromium, the
faster-whisper model, the Kokoro voice and the sound-effect library) under the instance folder. It puts `bin/` on the
PATH of every agent run.

## The tools

| Folder | Command | What it does |
|---|---|---|
| `video-engine/` | `video-engine/build.sh <project>` | Renders a video project end to end: narration, music, picture, captions, mix and checks. Output is in `<project>/out/`. See `video-engine/README.md` and `video-engine/AGENT_GUIDE.md` |
| `video-engine/engine/ad_breaks.py` | `ad-breaks` | Natural ad-break points for a long video, from a build or a finished MP4 |
| `qc/` | `qc` | Close inspection and measured checks: layout, loudness, captions, pace, narration joins, picture holds, cuts, real media, contact sheets, SVG checks, contrast, and a cold viewer (Gemini) |
| `review/checklist.md` | | The judgment checks a maker and a reviewer go through before a video is handed off |
| `clip/` | `clip` | Turns moments of a long video into finished vertical Shorts with captions, a title and checked loudness |
| `export/` | `export` | Lays a finished video out for Spotify, Facebook, YouTube, Instagram and TikTok in one pass: checked copies, titles, descriptions, chapters, thumbnail and ad breaks. It never uploads |
| `pixel-art/` | `pixel-art` | HD pixel art for a video: Codex draws each shot, and the tool traces it onto an exact grid |
| `imagegen/` | `imagegen` | A raster image from GPT Luna (through the Codex CLI) or Gemini, with a record of the prompt |
| `project-backup/` | `project-backup` | Backs up a published video's project to a GitHub repo, reads it back, then deletes the folder |
| `bin/` | | The commands above, and `tools-test` |
| `test.sh` | `./test.sh [tool ...]` | Runs every tool's own tests and prints each skip with its reason |

Each tool's folder has a README with its commands and options.

## Making a video

```bash
mkdir -p ~/videos && cp -RL video-engine/examples/hello ~/videos/first-video   # a project: script.py and scenes.js
video-engine/build.sh ~/videos/first-video --no-voice                          # a silent draft, estimated timing
video-engine/build.sh ~/videos/first-video                                     # narrated, captioned, mixed
qc layout ~/videos/first-video/build/layout.json --aspect 9:16
qc loudness ~/videos/first-video/out/how-a-rainbow-forms-vertical.mp4
qc captions ~/videos/first-video/out/how-a-rainbow-forms-vertical.mp4 --srt ~/videos/first-video/out/how-a-rainbow-forms-vertical.srt
```

Copy an example with `cp -RL`: two examples link a shared file into their `scenes/` folder, and `-L` copies the file.

## The channel

The team writes its channel once, in `channel.json` in the folder that holds its projects (here `~/videos/channel.json`).
It holds the channel's name and @handle, its narration voice, and the music moods that fit it:

```json
{"name": "The channel's name", "handle": "@TheHandle",
 "narration": {"local": {"voice": "af_heart", "speed": 1.0}}}
```

`flywheel-say --list-voices` lists the local voices. `video-engine/README.md` (Channel) has every field. Without the file
a video has no channel name and uses the local voice `af_heart`. The two channels in
`video-engine/examples/channels.json` are examples for the example projects and the tests. They are never a default.

## Narration

- With no key, the local voice reads the narration: `flywheel-say` (Kokoro, on this machine, no account, no cost). The
  faster-whisper model gives each word its time.
- With `GEMINI_API_KEY` set, Gemini TTS reads it. When Gemini cannot (quota, billing, outage), the local voice reads
  the whole narration instead, and the build facts say why.
- `build/short-facts.txt` names the engine and voice that read the narration (`narration_engine`, `voice`,
  `narrated_by`).

## Environment variables

The media install sets the first group. A run needs none of the others.

| Variable | Read by | Use |
|---|---|---|
| `PATH` | all | Holds `bin/` and the media bin (`flywheel-say`, `flywheel-transcribe`, `python3`, `uv`) |
| `QC_VENV` | qc, pixel-art, the engine's recognizer, `tools-test` | The venv with numpy, Pillow, svgelements and faster-whisper |
| `QC_ASR_MODEL`, `ASR_MODEL` | qc, the engine's recognizer | The faster-whisper `small.en` model folder |
| `NODE_PATH`, `PLAYWRIGHT_BROWSERS_PATH` | the engine | Where Playwright and its Chromium are |
| `SFX_LIBRARY`, `MUSIC_SOUNDFONT` | the engine | The sound-effect library and the SoundFont for written scores |
| `CHANNEL_FILE` | the engine | The team's channel file, in place of `channel.json` next to the projects |
| `GEMINI_API_KEY` | the engine, qc coldview, imagegen | Gemini narration (and the default engine when set), the cold viewer, Gemini images |
| `VERTEX_API_KEY`, `VERTEX_PROJECT`, `VERTEX_LOCATION` | the engine | Gemini narration through Vertex AI when the free tier runs out |
| `NARRATION_BACKEND` | the engine | `local` or `gemini` for every project; `tts` or `elevenlabs` for a project that names no engine |
| `FLYWHEEL_SAY` | the engine | The local voice's command, in place of `flywheel-say` on PATH |
| `TTS_URL`, `NARRATION_TTS_*` | the engine | A TTS service, for a project that names the `qwen` or `kokoro` engine |
| `ELEVENLABS_API_KEY`, `NARRATION_VOICE_ID`, `NARRATION_MODEL`, `NARRATION_STABILITY` | the engine | The ElevenLabs engine, and the build's speech-to-text check (the local recognizer without the key) |
| `IMAGEGEN_CODEX_HOME`, `CODEX_HOME` | imagegen, pixel-art | The Codex sign-in for `imagegen luna` (default `~/.codex`) |
| `PROJECT_BACKUP_REPO`, `PROJECT_BACKUP_TOKEN`, `PROJECT_BACKUP_BRANCH` | project-backup | The backup repo and its token |
| `MUSIC_HISTORY` | the engine | The score history file for the music diversity check |
| `WORKERS` | the engine | Parallel Chromium renderers, like `--workers` |
| `GOOGLE_USAGE_LOG` | the engine | Where Vertex AI usage is logged |

## Tests

```bash
./test.sh                 # every tool
./test.sh qc clip         # some tools
```

A test skips, and says why, when what it needs is not on this machine: node with Playwright and its Chromium,
numpy, Pillow or svgelements. With the media install set up, nothing skips except the node memory test off Linux.
CI runs `test.sh` in the `media-toolkit` job of `.github/workflows/ci.yml`.

## Where the tools came from

The tools come from the media tools of an earlier agent business (agent-business-starter, `media-network-tools` and
`tools/imagegen`). These were left out:

- `media-db`, the video experiment database: the product's deliverables, readings and progress medians hold that data.
- `plan-day` and `video-dispatch`: they read a task API the product does not have. The product's schedule and the
  Producer's assignment do this work.
- `tools/tts`: the local voice (`flywheel-say`) replaces the TTS service.
- `tools/heavy`: the engine and clip run directly when `heavy` is not on PATH.
- `ledger`, `recap`, the task-upload command, `sms`, `upload-worker`, `plan-usage`, `usage-report`, `tools-update` and
  `tools-edit`: they served the earlier platform and server.
