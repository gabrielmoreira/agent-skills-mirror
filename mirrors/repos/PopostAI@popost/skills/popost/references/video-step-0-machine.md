# Step 0. What the machine has

Step 0 of [making a video](video.md), whose rules for every step hold here; after it: [step 1, Read the reference](video-step-1-read.md).

```bash
popost --version
popost video doctor
```

Loading the Skill, finding its matching CLI, and running each required production capability are separate checks on
every host. If `popost` is outside the host PATH, use the executable or `node <package>/dist/cli.js` at its actual
installed path. Keep the same project if rendering needs a compatible Chromium executable (`POPOST_CHROME`) or
another authorized runtime. The generator replaces only production of requested assets. Keep all other steps in the
Popost project, including with a user-selected provider.

- `"ok": false`: inspect `missing`. Within the existing preparation authorization, install the missing FFmpeg or
  compatible browser, or select its existing executable, then rerun `doctor` and verify the needed operation.
  Follow [video-tools.md](video-tools.md#check-the-installation-before-testing-a-reference). If preparation cannot
  proceed, report the specific blocker and preserve work; stop dependent steps, not unrelated useful local work.
- `tools`: `"popost.ai"` is the connected account (`hosted` says what it does), an environment variable name is a
  tool of the user's own (it goes first), `null` means not set up. What each costs:
  - `readText` null: automatic caption reading is unavailable. Read the words from the actual pictures (step 1) and
    put them into the scenes (step 5), or prepare a selected reader if needed. Do not omit required caption beats.
  - `transcribe` `"popost.ai"`: what the reference says is transcribed on popost.ai, paid in credits (in the cost
    overview below). `"local"`: the local transcriber is prepared on this machine and hears at no charge. `null`,
    with `connect`: no account is connected, no local transcriber is prepared and there is no transcriber of the
    user's own, so what the reference says has not been read. If the reference has speech that the task needs, tell
    the user once that connecting an account (`popost auth login`, recommended) adds transcription and voice-over;
    `popost video transcriber prepare` (a download of about 1 GB, then free and offline) and a tool of their own in
    `POPOST_ASR_CMD` are the other ways (`video-tools.md`). Resolve that gap before claiming speech/timing analysis;
    a reference known to have no speech does not require paid transcription or a local speech-model installation.
  - `speak` `"popost.ai"`: voice-over with `popost:` voices (`popost:default-male`, `popost:default-female`,
    `popost:VOICE_ID`; `video-performers.md`): the defaults speak with a voice that is free for a limited time while the catalog shows one (accounts with a current plan); the other voices are paid in credits. `null`: no voice-over. Leave out `--voice`, `"voice"`,
    `--speak`, `--keep-length`, `--fit-tempo` and `--pace` below when voice-over is not required. If required narration
    cannot be made, resolve the chosen speaker service or obtain user audio/a decision before proceeding without it.
  - `music` `"popost.ai"` (with a connected account): popost.ai can generate a music bed, which is only for a user
    who asks for generated music themselves and says yes to its price (`video-sound.md`, "Generated music"); never
    propose it.
    `null`: no generated music; the video's sound is its voice-over, a sound file the user gave, or the sound its
    clips came with. A missing service does not authorize silently dropping sound required by the brief/reference.
  - `generate` null: use captured pages, user footage and scenes when sufficient. If clips are required, offer the
    integrated generator or preserve the user's chosen adapter, configure only that capability, and quote it before
    submission (`video-tools.md`, "The built-in generator"). Missing footage is not permission to replace it with an
    unrelated scene or leave an empty slot.
  - `generate` set: generated clips cost money; with the built-in generator (`popost video generate`) popost.ai
    credits (`video-tools.md`, "The built-in generator").

Put the actual source at `reference.mp4` (`cp` a supplied local file, or download a readable video file URL) before
quoting speech analysis. Before the first paid call, give the project its task title (free). Inspect the account only when using Popost services;
price the reading of the reference (the hosted transcription and sound analysis) when it needs them:

```bash
popost usage --dir project --title "<a few words naming this video for the user: the product and the platform>"
popost account                                         # selected Popost account and balance, when needed
popost video describe reference.mp4 --out ref --project project   # free: prints the price of the whole reading, exit code 3
```

The first line names the video's line on the account page, in the user's language (for example "Coffee grinder
for TikTok"); run it once, before the first paid command (it is free and creates `project/`). `describe` without
`--confirm` charges nothing and prints `confirm.credits` with one item per paid part (the transcription and the sound
analysis); that total is the `--max-credits` step 1 needs. (`transcript --quote` prices the transcription alone, so
it is less than what `describe` asks for.) Any paid transcription
must be covered before it runs: apply the existing analysis/commission authorization, or explain its quote and obtain
an initial analysis authorization. Do not require a separate yes when already covered. Propose no voice-over yet:
whether the video has one, and whether its people speak, is decided by
what the reference says and who says it (step 1). Refine the remaining production estimate after step 1, applying any
existing commission budget and obtaining a new decision only for missing coverage.

Done when: required local tools work, missing optional capabilities are understood, and any necessary paid analysis
is covered. If the user declines a capability essential to faithful production, agree a concrete alternative/input
instead of silently omitting it.
