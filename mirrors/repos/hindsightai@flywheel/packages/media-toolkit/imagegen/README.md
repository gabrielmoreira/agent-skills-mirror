# imagegen

Generates a raster image with GPT Luna (gpt-6-luna, through the Codex CLI) or
Gemini, for agents of any model. The command is `imagegen` (on PATH from the
media toolkit's `bin/`).

```bash
imagegen luna --aspect 1:1 --out draft.png "A flat green leaf on off-white, no text"
imagegen luna --ref sketch.png --out redraw.png "Redraw the sketch as ..."   # reference images (repeatable)
imagegen luna --verbatim --out sprite.png < prompt.txt                      # prompt passed to the image tool unchanged
imagegen gemini --aspect 16:9 --out frame.png < prompt.txt
imagegen gemini --model gemini-3-pro-image --size 2K --out poster.png "..."
imagegen status                                                             # which backends are ready
```

Every image gets a record: `<out>.json` next to it (backend, model, prompt,
aspect, reference files with their SHA-256, size, seconds, Codex thread or
Gemini model version and token use) and the same record in a PNG `iTXt`
chunk named `imagegen`. Exit codes: 0 ok, 1 generation failed (the message
says what the backend answered), 2 the backend is not set up.

## Backends

| | luna | gemini |
|---|---|---|
| Model | `gpt-6-luna` image tool | `gemini-3.1-flash-image` (default), `gemini-3-pro-image` |
| Runs through | `codex exec`, one turn that only calls the image tool | Gemini API `generateContent` |
| Cost | the ChatGPT plan's usage | billed per image to the Google AI Studio account |
| Time | about 20 to 30 s | depends on the model |
| Sizes | `--aspect`; output about 1254 px square, 1672x940 at 16:9 | `--aspect`, `--size 1K/2K/4K` |

### luna

`codex exec` runs with `--ephemeral --ignore-user-config --disable hooks
--sandbox read-only` and `HINDSIGHT_DISABLED=true`, so the call saves no
memory and runs no commands. `--verbatim` tells the Codex agent to pass the prompt to its image tool
word for word, for tools that build their prompt from a template (the toolkit's `pixel-art`): when
the agent rewrote a pixel-art prompt in its own words, the result drifted into a detailed illustration
about half the time. Codex writes the image to
`$CODEX_HOME/generated_images/<thread>/`; imagegen copies it to `--out` and
deletes the folder.

luna needs two things on this machine: the Codex CLI (`codex` on PATH) and a
Codex sign-in. The sign-in it uses: `IMAGEGEN_CODEX_HOME` if set, else the
run's `CODEX_HOME` when it holds `auth.json` (an agent that runs on Codex),
else `~/.codex`. Codex signs in once with:

```bash
codex login --device-auth
```

Open the URL it prints, enter the code, and sign in to the ChatGPT account.
Without the CLI, `imagegen luna` exits 2 and says Codex is not installed.
Without the sign-in, it exits 2 and says Codex is not signed in. Both messages
name the other choices: `imagegen gemini`, or an SVG drawing.

### gemini

The key comes from `GEMINI_API_KEY`. Where a KeePass `vault` command and
`KEEPASS_DB` are set, it can also come from the entry `Google AI Studio - Gemini
API` (`IMAGEGEN_GEMINI_VAULT_ENTRY` to change the name), read with `vault
get-password` at call time. Without a key, `imagegen gemini` exits 2 and says
`GEMINI_API_KEY is not set`. A Google account without billing has no image
quota: the call then exits 2 and says so.

Prompts and reference images are sent to OpenAI or Google. Never pass a
document, screenshot, or photo that holds account details or personal data.

Tests: `python3 -m unittest discover -s imagegen -p 'test_*.py'`.
