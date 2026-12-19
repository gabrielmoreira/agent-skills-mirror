# Sound effects: the catalogue, and effects in a project

The Skill has a catalogue of free sound effects (CC0, no attribution needed): whooshes, pops, clicks, typing, impacts,
risers, dings, shimmers, glitches, shutters, paper, ticks and stings, served from popost.ai's public storage. A project
names an effect by its id; the file is fetched once into a cache every project shares, and from there into the project
with the record of where it came from. Whether a video has effects at all follows the reading of the reference
(`video-sound.md`, R5): where the reading says the reference has none, place none unless the user asks.

```bash
popost video sfx list --cue pop                 # the sounds that serve a cue name (a scene's cues: popost video scene cues <project>)
popost video sfx list --category whoosh --full  # every field: address, sha256, peak, loudness, gain under a voice, lengths it fits
popost video sfx get pop-medium-in project      # into project/assets/sfx/, with its record and a material in video.json
popost video check project                      # holds every effect to the speech (below)
```

## Naming an effect

`sfx get` adds the material for you. Written by hand, a material names the sound by `effect`; its file is
`assets/sfx/<id>.<wav|m4a>` unless you give `file`:

```json
{ "id": "sfx-pop-medium-in", "kind": "audio", "effect": "pop-medium-in" }
{ "id": "sfx-1", "type": "audio", "material": "sfx-pop-medium-in", "role": "sfx", "at": 47, "cue": "pop" }
```

- `check` says when an effect is not in the project yet; `render`, the preview and the editor's draft export fetch it.
  Offline, a sound fetched before (by any project) is used from the cache; one never fetched stops the render with what
  to do. A download that is not the catalogue's file (its sha256 differs) is refused and nothing is kept.
- The cache is `~/.cache/popost/sfx` (`POPOST_SFX_DIR` moves it).
- In a project made from a reference, an effect plays only a file with its record (`<file>.sfx.json`, written by
  `sfx get` and by the fetch at render). A sound cut out of the reference or mixed by hand is refused.

## Choosing and placing

- Take the sound by the cue the scene declares (`popost video scene cues <project>` lists them with their frames):
  `sfx list --cue <name>`. Prefer the sound whose `fitsSeconds` (where it has one) holds the length of the move; a soft
  `tier` for small moves, the larger ones for the moment that carries the shot.
- `at` is the frame the file starts on. A sound meets its event `sync` seconds after its start (a whoosh at its
  middle, a pop at its hit): `at` = the event's frame minus `round(sync × fps)`. `sfx get` prints it as
  `syncFrames`.
- `gain` is its level in dB. Under a voice-over the mix lowers it 6 dB by itself; `underVoiceDb` of the sound is the
  gain it suits there. `lead: true` keeps its level over speech: only for an impact that is the moment itself.
- One sound for a row of small moves, not one each.

## Placing them by rule: `sfx place`

```bash
popost video sfx place project --dry-run           # what it would place and skip, and why; writes nothing
popost video sfx place project                     # writes the items (density normal)
popost video sfx place project --density low       # thinner: each shot's main move and the transitions
```

- **When**: after the scenes and the timeline are final (scene cues, transitions, captions) and before the last
  render; once is enough: a later `template fill`, which writes `video.json` anew, places them again by itself with the same options, on the new timing (its `effects` says how many). It reads the cues the scenes declare (`popost video scene cues`), the transitions no cue marks (a slide,
  wipe, whip, zoom or spin takes a whoosh, a glitch a glitch, a flash or shake an impact; a fade, dissolve or blur
  none) and, when the reading says the reference sounds them, captions that type (`type`) or pop in (`pop`);
  `--captions` sounds them when the user asks.
- **The reading decides** (R5): where it says the reference has no effects, `place` writes
  nothing unless the user asked: `--asked "<their words>"`. Where nobody listened (no sound analysis), `place` still
  sounds the project's own events, its cues and transitions, and leaves the caption reveals silent. A project made without a reference has nothing to
  follow and is placed by its events.
- **What it keeps out**: a cue under the density's level (`low` keeps cues of 0.5 and up, `normal` 0.4, `high`
  all), a weaker event within the density's gap of a stronger one (0.8, 0.4 or 0.2 s), more than 5, 8 or 10 effects
  in ten seconds, and any effect but an impact on a spoken line. The summary counts each reason (`skippedBy`) and
  lists the first skips with their times.
- **What it writes**: audio tracks `sfx-placed-<n>` with the note "placed by popost video sfx place", and a material
  for each sound it uses. Running it again replaces exactly those; an item without that note (yours, or one of its
  items whose note you removed) is kept. The sound of a cue is the same for the project on every run; a repeated cue
  rotates through a few takes.
- **How to thin**: `--density low` first; then delete what does not belong to what is seen (a whoosh on a cut
  the eye does not follow, a pop on a small badge). A row of small moves takes one sound, not one each.
- **How to listen**: render, then run the `look` command it printed on the render: the frames where each effect meets
  its picture (`meets`). At each the picture should move or land (a sound early is worse than a frame late); with sound
  on, the words should stay clear over it. Where
  `check` warns (level, clutter), lower or drop the effect it names.

## Sounds from the reference: `sfx extract` and `sfx keep`

Where the user wants the re-make to sound like the reference, its own effect sounds can be used instead of the
catalogue's: for the user's own re-make only. They stay on this machine and are never uploaded anywhere (cloud save
refuses a project that plays one). Only one-shot effects are cut: never words and never music.

```bash
popost video sfx extract project --reference reference.mp4 --reading ref    # ref: what popost video describe wrote
popost video sfx place project --prefer reference                          # a candidate of the cue's kind before the catalogue
popost video sfx keep ref-03 --project project --name "air swoosh"          # into the user's library, for later re-makes
popost video sfx get mine-air-swoosh other-project
```

- `extract` cuts up to `--max` candidates (12) into `project/assets/sfx/reference/`, each with a receipt (the
  reference's sha256, start and end, method, score) and the list in `candidates.json`. A candidate is an onset that
  stands at least 9 dB above the bed around it, in the whole band or above 1.5 kHz, cut from just before it to where
  the level stays back at the bed. Give `--reading`: the transcript's words are never cut (without one, listen to
  every candidate: one may hold a word), the beat is left out where a listener heard music, and a candidate near an
  effect the sound analysis named gets its kind (`cue`).
- `place --prefer reference` uses only candidates with a kind; `keep --cue <name>` names one by ear.
- `keep` copies a candidate and its receipt into `~/.local/share/popost/sfx` (`POPOST_SFX_LIBRARY` moves it);
  `sfx list` shows the kept sounds under `mine`, and `sfx get mine-<name> <project>` brings one into a project.
- Listen to every candidate before using it: a cut is a guess from levels, not a judgement of what the sound is.

## What check holds effects to

- Over a spoken line an effect, after its 6 dB duck, is heard at least 10 dB under the voice-over: closer is a warning
  (it competes with the words), within 3 dB or above is an error (it covers them). The fix names the gain to write.
- Away from speech, an effect more than 3 dB above the voice-over's level is a warning: it jumps out of the video.
- A lead effect over a line whose level is not known (a person speaking in a clip) is a warning unless it is an impact.
- More than ten effects starting within ten seconds is a warning: keep the ones of the main moments.

Levels: a sound of the catalogue by its loudness there, any other by its loudest 0.4 s; the voice-over by its
integrated loudness. Listen to the render where the check warns: the numbers are a guide, the ear decides.
