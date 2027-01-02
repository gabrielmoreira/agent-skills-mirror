# Video engine

Headless video renderer for agents, one engine for Shorts and long-form videos. A video project is a narration script
plus HTML scenes, with real photos and footage placed in them. The engine turns it into a captioned mp4, a clean mp4
and an `.srt` file, with no GUI or GPU.

The format (`FORMAT = 'short'` or `'long'`) sets only the values in `engine/formats.json`, the few that really differ:

| Value | What it sets |
|---|---|
| `aspects` | The frame shapes, the first one the main upload |
| `length_s` | The length band; a video outside it builds with a warning |
| `captions` | The caption layout: `words` (1 to 3 words, the spoken word lit) or `sentences` (a sentence pill) |
| `loudness` | The loudness target and true-peak limit of the mix and the encode |
| `loop` | Whether the music and the last caption run into the start |
| `pauses` | The least silence between beats and after the hook line |
| `pace` | The beat-break limits `qc pace` holds the timeline to |
| `hold_max_s` | The longest one picture may stay on screen (`qc holds`) |
| `real_media` | Real photos and footage: items a chapter, the longest stretch without, claim-risk limits (`qc realmedia`) |
| `coldview_prompt` | How the cold viewer met the video (`qc coldview`) |
| `chapters` | Whether the video is told in chapters (the calm bed's default) |
| `ad_breaks` | Whether the build records natural ad-break points in `timeline.json` (`ad-breaks`, below) |
| `arc_final_encode` | Whether `finish.py` may encode the final on an Intel Arc GPU when the machine has one (long form; Shorts stay on x264) |

Everything else is one default for both formats. An improvement goes into that default; a value goes into
`formats.json` only when the two formats need it different, and `engine/formats.py` is the only code that reads it
(`tests/test_one_engine.py` fails on a format branch anywhere else). Without `FORMAT` (or `build.sh --format`) the
format is inferred once from the caption style, the frame and the length, with a warning, and written to
`build/timeline.json` and `build/short-facts.txt`, where every later step and every `qc` check reads it.

How it works:

1. `engine/voice.py` reads `script.py`, requests narration from Gemini TTS (one request per take, cached on disk by a
   hash of text and voice; see Narration), and uses the word timestamps to cut the take into
   lines and lay them on a timeline with word times, cues and captions (`build/timeline.json`). The layout keeps the
   format's least silence between beats and after the hook line (`BEAT_PAUSE`, `HOOK_PAUSE`), brings every take to
   one speech level, and fills the time between lines with the take's room tone.
2. `engine/music.py` renders the score the editor wrote for this video (`SCORE`, see Written scores) with sampled
   and synthesized instruments, locked to the timeline's scenes and cues, and writes the beat and bar times. Without
   a `SCORE` it falls back to one of the library styles (see Library music styles) and warns.
3. `engine/render.js` loads `scenes.js` in headless Chromium, calls `renderAt(t)` for every frame, and pipes
   screenshots to ffmpeg. Frames depend only on `t`, so chunks render in parallel. Captions render as a separate alpha
   layer. The text boxes of each frame go to `build/layout.json` for the layout check.
4. `engine/finish.py` mixes the audio (voice, ducked music, sound effects and any footage's natural sound, at the format's loudness target with
   the true peak held on the encode) and writes the videos. `qc layout`, `engine/stt_check.py`, `engine/check_flicker.py` and
   `engine/check_motion.py` then check the result.

`engine/schema.py` holds the typed shapes of the files these steps pass to each other (`timeline.json` and the
others) and checks them where they are read.

## Project format

A project is a folder with two files (see `examples/hello/`).

`script.py` defines:

| Name | Meaning |
|---|---|
| `NAME` | Output file name (required) |
| `FORMAT` | `'short'` or `'long'`: the values in `engine/formats.json`. Without it the format is inferred, with a warning |
| `CHANNEL` | Only to build for an example channel (`examples/channels.json`). Without it (and without a `SCORE` channel) the video is for the team's channel, `channel.json` next to the projects (see Channel) |
| `SCENES` | List of scenes (required). `{'id', 'chapter', 'visual', 'lines': [(line_id, text[, opts])], 'hold', 'lead', 'tail'}`. A scene without lines lasts `hold` seconds (default 3). `lead` and `tail` pad before the first and after the last line (defaults 0.55 and 0.95). `visual` names the scene in `scenes.js` when it differs from `id`, so several script scenes can share one visual. `chapter` names the scene's chapter (the chapter tag shows it when `stageOptions({chapter: true})`). A line's `opts` takes `{'pause': seconds}` (default 0.42) and `{'speaker': name}` (a `VOICES` voice reads it) |
| `TITLE` | Stored in the timeline |
| `SPOKEN` | Written token to spoken form, for words the voice reads wrongly (`{'Resume': 'rezoom'}`). Captions keep the written form. `engine/voice.py <project> --check` lists likely misreadings |
| `NARRATION` | Overrides the channel's narration for one video. `{'engine': 'local', 'voice': 'am_michael', 'speed': 1.0}` picks the local voice (`flywheel-say --list-voices` lists them); `{'local_voice': 'bf_emma'}` sets the local voice without naming the engine. `{'engine': 'gemini', 'voice': 'Charon', 'style': '...'}` picks Gemini; with no engine named, `voice` and `style` are Gemini settings. The style goes in speech metadata, so it is not read aloud; see Narration below. A setting may add `'context': True`: each narrator take is requested with the narrator's line before it and after it, which are cut away again, so a take starts and ends mid-flow and the read runs on across the joins. Takes get word times from a local recognizer (`engine/align.py`: faster-whisper from the media install's venv and model; without them Parakeet on Apple silicon, faster-whisper elsewhere, through `uv`) and accept `'tempo'`. Other engines run when named: `qwen` or `kokoro` through a TTS service at `TTS_URL`, and `{'engine': 'file', 'file': 'narration/take.wav'}` for a take rendered elsewhere. An old `'fallback'` key is ignored with a warning |
| `VOICES` | Gemini voices for the people in a story or a document read aloud: `{'clerk': {'voice': 'Charon', 'style': '...', 'filter': 'highpass=f=300,lowpass=f=3400'}}` (`model` and `tempo` optional; `filter` is an ffmpeg audio filter for that voice). Lines with `{'speaker': 'clerk'}` are requested as their own take in that voice; with `VOICES` every take is levelled to -20 LUFS so the voices match (and every take of any video is brought to one speech level when it is cut). With the local voice, each speaker reads in its `'local_voice'` (else the narrator's voice) |
| `TAKE_STARTS` | Scene ids that begin a new request. By default requests split only at 4,500 characters |
| `BEAT_PAUSE` | Seconds of silence the layout keeps at least between the last spoken word of one scene and the first spoken word of the next, measured on the word times. When `lead`, `tail` and the clip's own silence leave less, the earlier scene's end moves later by the difference; a larger gap stays as it is. Default: the format's `pauses` in `engine/formats.json`; 0 or `None` turns it off. The time is silence added to the timeline; the voice is never sped up or changed |
| `HOOK_PAUSE` | Seconds of silence kept at least after the script's first line when another line of its scene follows (the pause after the hook). Default: the format's; 0 or `None` turns it off |
| `SCORE` | The video's own music: key, tempo, instruments, sections on cues and hits (see Written scores). When set, `MUSIC` is ignored |
| `MUSIC` | The fallback when there is no `SCORE`: `{'style': name, ...}` picks one of the library styles below; without a style, `{'bpm': 68, 'seed': 1234}` is the calm bed, which follows the chapters of a video told in chapters (`'follow': 'chapters'` or `'none'`, `'energy': {chapter: 0..1}`, `'hits': 'cuts'`). An unknown style stops the build |
| `CAPTIONS` | Overrides the format's caption layout: `{'style': 'words', 'max_words': 3}` (1 to 3 word captions with the spoken word lit; `'short'` is its older name) or `{'style': 'sentences'}`. `'chunks': {line_id: 'Why are \| honeycomb cells'}` (or a list of parts) sets a line's word captions by hand. `'keep': ['small slab avalanche', 'the next summer']` lists phrases no caption, caption line or upload cue may break inside (an adjective and its noun, a compound noun: what the phrase rules can't see). Both layouts get the same timing and phrase rules (`engine/phrases.py`). A sentence-layout chunk on screen under the format's `captions.min_seconds` (0.83 s), read faster than its `captions.max_cps` (20 characters a second), or of one word is merged into or re-split with the chunk next to it, within the aspect's `caption_chars` and at a good phrase break; one that can't be stays as it is (MEDAA-519) |
| `MIX` | Overrides the mix: `{'target_lufs': -14, 'true_peak': -1.5, 'bed_under_voice': 15}`. Every narrated video has the same three-bus mix (voice, ducked music, sound effects) with music plus effects `bed_under_voice` LU under the voice, normalized with an oversampled true-peak limiter to the format's target unless `MIX` sets one |
| `SFX` | `{'palette': {name: {...}}}` adds or overrides sound names (see `engine/sfx/palette.json`); `{'off': True}` mutes the effects |

Line text is both the caption and the narration. `[[name]]` marks a cue, and the cue's time is when the next spoken word
starts. Every line also gets the cues `<line_id>` and `<line_id>.end`.

`scenes.js` registers one drawing function per visual scene:

```js
scene('drop', (root, span) => {       // span.start, span.end in seconds
  const title = label(root, { x: 160, y: 200, text: 'Hello', cls: 'h1' });
  return t => rise(title, ramp(t, cue('b_enter'), 0.6));   // runs every frame; set every style it needs
});
```

For a film drawn on canvas (characters, camera moves, scans), give several script scenes the same `visual` and
draw them with one `scene()` (see "Canvas kit" below, `examples/kit-tour`, and `AGENT_GUIDE.md`, "Canvas films").

`stageOptions({...})` in `scenes.js` sets the stage: `background` (`'none'`, the default, or the older `'grid'`),
`crossfade` (seconds of fade between visual scenes, default 0) and `chapter` (the chapter tag, default off).
`image('art/photo.jpg')` loads an image from the project folder in a scene's build function; the first frame waits
until every image has decoded, and a missing file stops the render. For a real photo or real footage use `photo()`
and `footage()` instead (next section), so the build records it.
A project that loads its own images (its own `new Image()` loader) sets `window.ASSETS_READY` to a Promise, or to a
function or boolean that turns `true` once everything has loaded; the first frame waits for it, and after
`window.ASSETS_TIMEOUT_MS` (default 45000) the render stops with a page error and draws nothing early. Under heavy load
(server load average 35) a first frame drawn before the images loaded crashed with "createRadialGradient non-finite".
Long renders that hang Chromium under load: render in parts (`--from/--to --part`, then `--join-parts`, below).

## Real photos and footage

A long form that is only animation is hard to watch for ten minutes (the boss, MEDAA-419): the animation explains how
the thing works, and real photos, archive footage and clips show the real thing, in every chapter. `engine/media.js`
gives every scene, in every channel and format:

```js
scene('drill', (root, span) => {
  const ctx = Ink.canvasLayer(root, W, H);
  const p = photo('art/drill-1917.jpg', { source: 'Library of Congress', owner: 'free' });
  const c = footage('footage/drill.mp4', { in: 12.0, out: 18.5, at: cue('drill'), source: 'US Army', owner: 'free' });
  return t => {
    c.draw(ctx, t, 0, 0, W, H, { fit: 'cover', tag: 'bl' });          // full frame, source tag bottom left
    p.draw(ctx, W * 0.6, H * 0.15, W * 0.3, H * 0.5, { tag: 'br' });  // a print placed in the look
  };
});
```

- `photo(rel, { source, owner, tag })` loads the file like `image()` and returns the image (draw it with
  `ctx.drawImage` or `.draw(ctx, x, y, w, h, { fit, tag })`).
- `footage(rel, { in, out, at, rate, loop, sound, speech, gain, source, owner, tag })` plays a clip (mp4, webm, mov: anything
  ffmpeg reads) from the project's `footage/` or `art/` folder: from `in` to `out` seconds of the file, the frame at
  `in` showing at `at` (default the scene's start), at `rate` (default 1); before `at` the first frame holds, after
  `out` the last, or it loops with `loop: true`. `clip.draw(ctx, t, x, y, w, h, { fit, tag })` draws the frame for
  time `t`; `clip.frame(t)` returns it to draw yourself (inside a screen, a print, a frame), and `clip.time(t)` the
  source time. Draw the engine's camera moves and your overlays around it as with any image.
- Frames: `render.js` extracts each clip's frames from `in` to `out` once with ffmpeg at the video's fps (JPEGs in
  `build/footage/`, at most the frame's longer side), and before each frame the page loads the one the clip shows
  then, so every rendered frame shows the exact source frame however the render is split into chunks or parts.
  `build/footage/` is a frame dump: delete it with the other dumps once the build is done.
- Sound: muted by default. `sound: true` keeps the clip's natural sound (crowd, machine, drill commands), levelled to
  -20 LUFS plus `gain` dB, faded over 0.15 s, on the spans the clip is on screen; `finish.py` mixes it into the bed
  with the music and effects, ducked under the narration like the score. Never keep a clip's music.
  `speech: true` is for a clip of a person talking (a witness, an interview, a newsreader) heard on its own: it is
  levelled to the narration's loudness (-16 LUFS plus `gain`) and mixed beside the voice instead of into the bed, and
  the music and effects duck under it as under the narrator (MEDAA-411: interview clips mixed as natural sound came
  out about 11 dB under the narrator). `speech` implies `sound`.
- `owner` is the owner class, required: `free` (public domain, government, a reusable licence such as CC BY) or
  `claim-risk` (news, documentary and other channels' clips; `targets`, Real footage: each about 15 s at most in a
  Short and 30 s in long form, a third of the running time in all). `source` (required) is who it is from; the
  source tag shows `tag`, else `source`. `Media.tag(ctx, text, x, y, { align, baseline, size })` draws a tag anywhere.
  Tags are logged as text for `qc layout`. Credit each item in the upload text.
- The record: an item counts as on screen on each frame it is drawn at an alpha of 0.05 or more over at least 2 % of
  the frame (a DOM scene calls `Media.mark(item)` on the frames it shows one). A full picture render (or
  `--join-parts`) writes every span to `build/timeline.json` as `real_media` (one entry a span: `aspect`, `id`,
  `kind` `photo` or `footage`, `file`, `source`, `owner`, `scene`, `chapter`, `start`, `end`, and for footage `in`,
  `out`, `src_start`, `src_end`, `sound`), and the aspect into `real_media_aspects`. `qc realmedia <video>
  --timeline build/timeline.json` checks it per chapter against the format's `real_media` limits
  (`engine/formats.json`; long form: at least 2 real items a chapter and no stretch over 45 s without one).
  `node engine/render.js <project> --record-media` writes the same record without a picture: it runs every frame
  through the page but captures nothing, in one browser outside the cpu-heavy queue (18,935 frames in 5.5 min). It
  is for a rendered picture whose scenes only changed how real images are registered (photo() instead of image(),
  or an image's `__media` set from photo()), which draws the same pixels; check that with `--stills` before and
  after.

Helpers in `engine/stage.js`: timing (`cue`, `lineOf`, `wordsOf`, `wordCue`, `ramp`, `ease`, `pulse`, `beatPhase`),
elements (`el`, `label`, `card`, `chip`, `codeBlock`, `hbar`, `badge`), motion (`set`, `rise`, `pop`, `fadeOnly`,
`typeText`, `countText`), SVG (`svgLayer`, `path`, `drawOn`, `arrow`, `traveller`) and `overlay()` for elements that
span scenes. `engine/parts.js` adds `orb`, `dbIcon`, `note`, `checklist`, `tableCard`, `stamp`. Every visual scene in
the timeline needs a `scene()` and the reverse, or the render stops with an error. `engine/stage.css` holds the
colours and type scale.

## Canvas kit

Opt-in modules in `engine/kit/`, loaded on every page, each one namespaced global. They are tools, not artwork: each
video draws its own scenes with them.

| Module | Global | What it gives |
|---|---|---|
| `draw.js` | `Ink` | seeded noise, smoothing, tapered ink strokes that draw on (`stroke`), watercolour `wash`, flat `sticker` fills with cel shade, rim light and outline, `grain`, `paper`, `blueprint` paper with a camera-anchored grid, `riso` halftone printing per ink, hand `letters`, `label` with a leader line, `canvasLayer`; marks for more looks: clipped `hatch` (and linocut gouges), marker and crayon `scribble` fills, `pencil`, `torn` edges and paper `piece`s with lift shadows, `tape`, `glow` for light sources, dry `brush`, a light-aware `contour`, `morph` between outlines, `ngon`, `offset` |
| `motion.js` | `Motion` | eases, springs and `track()` keyframes, `settle`, `wob` impulses, `wander`, `squash`/`land`, `strike` (anticipation, hit, recovery), seeded `blink` |
| `camera.js` | `Camera` | a world larger than the frame: keys `[t, x, y, zoom, dur, ease]`, log zoom, parallax by depth, shake impulses, `toScreen`, `view`, `anchor` |
| `transitions.js` | `Trans` | the blueprint `scan` wipe, `iris`, `whip` pan (a covered switch behind a motion smear), `smear`, decaying impact `flash` |
| `cast.js` | `Cast` | big cartoon eyes with lids and look, brows, mouths, expression presets and blends, `talk()` (mouth from the narration loudness in `timeline.envelope`), gag props (sweat, dizzy stars, burst, speech bubble), `figure()` (a flat person or stick figure with posable limbs that returns its hand positions) and `walk()` |
| `type.js` | `Type` | kinetic words on their spoken times (`rise`, `slam`, `pop`, `type`), marker `highlight`, rolling `counter` |
| `pixel.js` | `Pixel` | pixel art: a cell surface locked to a declared palette and blown up by a whole number with smoothing off, ordered `dither` and dithered `bands`, ASCII `sprite`s, a 3x5 pixel font (`text`), held cels (`step`); traced HD pixel art from the `pixel-art` tool (`define`, `art`, `place`; see `pixel-art/README.md`) |
| `hose.js` | `Hose` | rubber-hose cartoons: noodle `limb`s that keep their length, `glove`, `shoe`, pie-cut `eye`, the idle `bounce` on twos, the `film` print finish and gate `weave` |
| `solid.js` | `Iso`, `Poly`, `Solid` | 3D-feeling looks in 2-D: a 2:1 isometric grid with three-tone boxes and cylinders; low-poly meshes (terrain, icosphere, prism) through a pinhole camera, flat-shaded by one sun with fog; soft-shaded spheres, capsules and slabs with contact shadows and depth blur |
| `channel.js` | `channelName()`, `channelHandle()` | the name and @handle of the video's channel (`name` and `handle` in the team's `channel.json`, or of the example channel `CHANNEL` names, for example `Sample Mysteries` and `@SampleMysteries`). Without a channel name they stop the render with a message that names `channel.json`. An end card, sign-off or watermark draws these, never a typed-in name, so a renamed channel shows its new name from the next build |

Stage options (call once at the top of `scenes.js`): `stageOptions({ background: 'none', crossfade: 0, chapter: false })`
turns off the legacy grid-and-glow background, the 0.4 s crossfade and the chapter tag. Defaults keep older projects
unchanged. A project may split scene code into `<project>/scenes/*.js`, loaded in name order before `scenes.js`.
A channel's mascot rig goes there too. `examples/mascots/rivet.js` (`Cast.rivet`, the mascot of the example channel
Example Explainers, with `aimR`, `Cast.rivetAim` and `Cast.rivetHand`) is an example: the engine never loads it, and
the two example projects that draw it link it into their `scenes/` folder. Copy an example project with `cp -RL`, so
the link becomes a file.

Sound effects: `sfx(name, time, opts)` in a scene's build function records a cue (`opts`: `level` bed, soft,
normal or accent; `pan`; `gain`; `pitch`; `until` for beds). `render.js` writes `build/<aspect>/sfx.json` and
`finish.py` mixes it with `engine/sfx/mix.py`. Names come from `engine/sfx/palette.json`.

`examples/kit-tour` shows each look at 16:9, 9:16 and 1:1, one 3 s scene per look (26 looks, 78 s; the look files are
in `examples/kit-tour/scenes/`). The designing-and-animating-a-video skill's `styles.md` says how to choose a look and which `looks-*.md` file describes each family of looks; each look file gives the tour scene of each look. The tour
demonstrates the API; its drawings are not meant to be reused in videos.

## Written scores

Each video's music is written for that video: the editor writes `SCORE` in `script.py`, and `engine/compose.py`
renders it when `music.py` runs. A score sets its channel and mood, a key, a tempo and a meter, the instruments, and
sections that start on the video's scenes, chapters or cues, each with its own chords and patterns. Hits land on cues.
Copy one of `examples/scores/` (an Example Explainers Short, an Example Explainers explainer, a Sample Mysteries Short) and change it.

```python
SCORE = {
    'channel': 'example-explainers',          # the registry slug: example-explainers, or mysteries (Sample Mysteries)
    'mood': 'playful',                  # the score's mood (moods below)
    'key': 'D mixolydian',              # tonic and mode: major, minor, dorian, phrygian, lydian, mixolydian,
                                        # locrian, harmonic minor, melodic minor
    'bpm': 116, 'meter': 4,             # each section's tempo is fitted to its length (see Timing)
    'seed': 41,                         # the humanized timing and velocity; the same seed is the same audio
    'swing': 0.18,                      # 0 to 0.5: off-beat eighths or sixteenths come later by this share of a step
    'room': 'dry',                      # reverb: dry, room or hall
    'duck': 4,                          # dB the music dips while the narrator speaks (default 4)
    'loop': None,                       # True wraps the end into the start (default: the format's loop)
    'motif': "s5 s6 s5 s3 | s4 . s2 . | s5 s6 s7b s1' | s5 - - .",   # the video's tune, a pattern
    'instruments': {
        'bass': {'sound': 'tuba', 'gain': -4},                         # gain in dB, pan -1 to 1, octave
        'xylo': {'sound': 'xylophone', 'pan': 0.3, 'voice': 'gaps'},   # 'gaps' plays only between lines
        'kit': {'sound': 'drums', 'gain': -10},
    },
    'sections': [
        {'at': 'hook', 'chords': 'I bVII IV I', 'parts': {             # the first section may leave out 'at' (0 s)
            'bass': '1 . . 5, 1 . 5, .',
            'kit': {'shaker': 'x o x o x o x o', 'clap': '. . x . . . x .'},
        }},
        {'at': 'inside', 'chords': 'IV I bVII I', 'bpm': 120, 'mood': 'curious', 'parts': {
            'xylo': 'motif',
            'kit': {'pattern': {'shaker': 'x x x x x x x x'}, 'fill': {'snare': 'x x x x X X X X'}},
        }},
    ],
    'hits': [
        {'at': 'snap', 'type': 'drop', 'beats': 1},                    # the music stops for a beat on the cue
        {'at': 'snap', 'type': 'stab', 'sound': 'xylophone', 'octave': 6},
        {'at': 'chapters', 'type': 'stab', 'sound': 'harp'},           # every chapter change
    ],
}
```

`script.py` is Python, so a score can be built with code (a loop over chapters, a function that varies a pattern).

**Anchors.** `at` is a cue (any `[[cue]]`, a line id or `<line>.end`), a scene id, a chapter name, or a time in
seconds. In hits, `scenes` means every scene change after the first and `chapters` every chapter change.

**Chords.** One chord a bar, cycling (`chord_bars` holds each for more bars). Roman numerals in the key: upper case
major, lower case minor, `b` or `#` to move the root, and suffixes `7 maj7 m7 9 maj9 m9 6 add9 sus2 sus4 7sus4 dim
dim7 m7b5 aug 5` (also `°`, `ø`, `+`). In D minor, `i iv V7 VI` is Dm Gm A7 Bb. Chord names also work (`Am F#m7
Bbmaj7 Dsus4`), and `NC` is a bar with no chord.

**Patterns.** Bars are separated by `|` and cycle; a bar's steps share it evenly (8 steps are eighths in 4/4, 16 are
sixteenths, 3 are triplets). A step is:

| Step | Meaning |
|---|---|
| `.` | rest |
| `-` | tie: the note before it in the bar holds one more step |
| `1 3 5 7 9` and `8` | chord tones (root, third, fifth, seventh, ninth, root an octave up) in the part's octave |
| `s1` to `s7` | scale degrees of the key; `s4#`, `s7b` move them a half step |
| `C4`, `F#5`, `Bb2` | a note (C4 is middle C) |
| `*` | the whole chord |
| `'` and `,` after a step | an octave up or down (`5,` `1''`) |
| `1+5` | several notes at once |
| `!` or `~` before a step | accent or soft |
| `x X o` | drum hit, accent, soft (drum lanes only) |
| `motif` (the whole pattern) | the score's motif |

A part is a pattern string, or `{'pattern': ..., 'octave', 'vel' (0 to 1, default 0.8), 'length' (beats each note
sounds), 'transpose' (semitones), 'gain' (dB), 'fill': ...}`. `fill` replaces the pattern in the section's last bar,
for a drum fill or a pickup into the next section. A drum kit part is a dict of lanes: `kick rim snare clap hat
'open hat' 'pedal hat' tom1 to tom6 crash ride splash china tambourine cowbell bongo 'low bongo' conga 'low conga'
'mute conga' timbale agogo cabasa maracas guiro claves woodblock 'low woodblock' triangle shaker 'sleigh bells'
chimes castanets`, or a General MIDI drum key number. A kick competes with the voice; keep it out of long-form.

**Hits.** `stab` plays the chord sounding at the cue (or `notes`) on `sound`; `impact` is a low boom with a short
burst; `riser` rises over `beats` (or `seconds`) and ends on the cue; `swell` (a reverse cymbal unless `sound` says
otherwise) peaks on the cue; `drop` silences the music for `beats` (or `seconds`) from the cue, and other hits on
that cue still sound. Each hit sits a few dB over the music around it (`gain` moves it). `mood` may tag a hit.

**Timing.** Each section starts on its anchor. Its tempo (the score's, or the section's `bpm`) is moved up to 8 % so
the section is a whole number of bars until the next one, so every section starts on a downbeat at its scene change;
when bars cannot fit within 8 %, whole beats; else the tempo stays and the next section cuts in (`'fit': False` turns
fitting off). The first note of each section is exact; the rest are humanized by a few milliseconds. `beats.json`
lists the real beat and bar times and the sections, so `beatPhase(t)` and `barIndex(t)` follow tempo changes.

**Under the voice.** The music dips `duck` dB while the narrator speaks (from the timeline's word times, 80 ms
before each phrase, back over 350 ms after), and finish.py's side-chain ducking still applies on top. A part on an
instrument with `'voice': 'gaps'` plays only between lines, which suits a tune answering the narrator;
`'voice': 'full'` is not ducked.

**Sounds.** `python3 engine/compose.py --sounds` lists them with their family and moods. Sampled sounds (piano,
strings, pizzicato, cello, harp, marimba, xylophone, glockenspiel, celesta, music box, vibraphone, clarinet, bassoon,
oboe, flute, piccolo, horns, tuba, guitars, basses, organs, choirs, pads, drum kits and more) come from GeneralUser GS
2.0.3, a General MIDI SoundFont whose license allows commercial music. The engine plays it itself (`engine/sf2.py`,
no fluidsynth). It is found at `$MUSIC_SOUNDFONT`, else `soundfonts/GeneralUser-GS.sf2` in the sound-effect library
(`$SFX_LIBRARY`, or `/opt/sfx-library`). Synthesized sounds need no file: `synth marimba`, `synth pluck`,
`synth glock`, `synth nylon`, `synth epiano`, `synth music box`, `synth strings`, `synth bass`, `drone pad`,
`bowed metal`, `synth woodblock`.

**Moods, the mood guard and the diversity check.** Moods: playful, curious, inventive, workshop, bright, warm,
triumphant, dramatic, calm, eerie, tense, dread, mysterious, melancholy, urgent. The build warns when the score's
mood, a section's or a hit's mood, or an instrument does not fit the channel. The moods that fit are the channel's
`music.moods` in `channel.json` (the example channels: `example-explainers` curious, inventive, workshop, playful,
bright, warm, triumphant, dramatic, calm; `mysteries` eerie, tense, dread, mysterious, melancholy, urgent, dramatic). A
channel without a mood list is not checked. It also warns when a channel with `playful` in its moods has a score in a
dark mode (phrygian, locrian, harmonic minor) or in minor under 80 BPM, and when any other channel has a score in
major above 110 BPM. It also warns when the score is too
close (65 % or more) to one of the channel's last 8 videos: key 20 %, tempo 15 %, sounds 30 %, motif 25 %,
progression 10 % (`engine/score_facts.py`). Every build adds the score's fingerprint to the score history
(`$MUSIC_HISTORY`, else `/workspace/.video-engine/music-history.jsonl` when `/workspace` exists, else
`~/.cache/video-engine/music-history.jsonl`), one line per build; a video counts once, by channel and `NAME`.

**Check before the build.** `python3 engine/compose.py <project> --check` reads the score, prints the sections with
their times and fitted tempos, and prints the guard's and the diversity check's warnings (exit 1 when there are
any), without rendering. It needs `build/timeline.json` (a `--no-voice` build makes one).

**Output.** `build/music.wav` (stereo, 48 kHz, the video's exact length, peak 0.8; finish.py sets the level),
`build/beats.json`, and `build/music.json` (the sections with their times and tempos, the hits, the fingerprint and
the warnings; project-backup keeps it). A 9-minute score renders in about 20 s and uses about 2.6 GB.

## Library music styles

The fallback when a video has no `SCORE`. A build that uses one prints a warning. All nine are synthesized in the
engine, so the music needs no license or credit. None has a kick drum, because a kick competes with the voice. Each is the same for the same `seed` (default: from the project folder's name).

| Style | Mood and use | What plays | Default BPM |
|---|---|---|---|
| `calm` (default) | Calm, warm long-form explainers | Pad, soft electric piano, sub bass, a rare bell (`engine/music.py`) | 68 |
| `mallet` | Example Explainers' house look: lively Shorts and explainers | Marimba, pizzicato, bass, snaps, shaker; sections on cues (`engine/score.py`) | 112 |
| `drone` | Dark ambient for horror: dread, no beat | Low pedal that swells, slow chords that drift into a minor second, moving air, a rare sinking bowed-metal note | 60 |
| `musicbox` | Eerie narrative and found-footage horror | An out-of-tune music box waltz in A minor with one broken tooth (that pitch never sounds), over a low drone | 88 (3/4) |
| `pulse` | Tension for investigations, case files and evidence reveals | Low spiccato strings in eighths (sixteenths before each phrase turns), sustained low strings, a soft clock tick, a high string line | 96 |
| `keys` | Lo-fi and calm, for relaxed explainers | Swung electric piano chords (ninths, thirteenths), round bass, soft brushes and hats, tape wobble, dull top end | 80 |
| `pluck` | Bright and playful, for light explainers | Ukulele strums, pizzicato bass, a pizzicato melody and its answer, woodblock on 2 and 4 | 116 |
| `retro` | Pixel-art videos that want normal music with an 8-bit touch | The `keys` bed (swung electric piano, round bass, brushes) with a soft pulse arpeggio and a triangle lead on top | 100 |
| `chip` | A deliberate chiptune beat (the boss preferred `retro` for pixel-art Shorts) | Square bass, soft pulse arpeggios, a triangle lead | 100 |

`mallet` takes `bpm`, `seed`, `loop`, `sections` (`[[cue, 'reef' | 'blueprint' | 'tension'], ...]`),
`stops` and `stings`. `drone`, `musicbox`, `pulse`, `keys` and `pluck` (`engine/styles.py`) take `bpm`, `seed`, `loop`,
`stops` and `stings`. `loop` wraps the end into the start with no fades for a looping video, with the tempo nudged so
the video is a whole number of bars. It defaults to the format's `loop` (`engine/formats.json`: on for a Short, off for
long form); without it the music fades in over 2 s and out over 5 s. The calm bed follows the same default. `stops: [[cue, seconds]]` cuts the music dead at a cue and brings it back after that many seconds;
`stings: [cue]` puts the style's hit on a cue (`drone` and `pulse` rise into it for about a second). For example:

```python
MUSIC = {'style': 'pulse', 'stings': ['evidence'], 'stops': [['reveal', 1.5]]}
```

`finish.py` treats every style the same way: it normalizes the bed, ducks it under the voice, and sets the whole mix
to the format's loudness target with the true peak at or below the format's limit on the encoded file (`MIX`
overrides both). A 10-minute bed takes 7 to 27 s to synthesize and up to about 4 GB of memory (`drone`); the calm bed takes 3.4 GB.

## Sound-effect library

Audio stays out of git. The library is a folder with `synth/` (own effects), `downloads/kenney/<pack>/` (CC0 packs,
with `SOURCES.md`), `index.json`, and `soundfonts/` (GeneralUser GS for written scores, with its license). `$SFX_LIBRARY` names it (the media install makes the library and sets it). Without it the engine uses
`/opt/sfx-library`, then `research/sfx` next to the toolkit. A `--no-voice` draft skips the effects. To build or refresh it:

```bash
uv run --no-project --with numpy --with scipy python -I engine/sfx/synth.py   # 67 effects, about 2 s
uv run --no-project --with numpy python -I engine/sfx/index.py                # measures every file, about 15 s
python3 -I engine/sfx/index.py search glass crack                              # find a group for a new palette name
```

## Build

One-time setup:

`flywheel media install` installs everything the engine needs on this machine: ffmpeg, Python packages, Playwright
and its Chromium, the faster-whisper model and the local voice (`flywheel-say`). Without it:

```bash
npm ci && npx playwright install chromium     # on Linux add --with-deps
pip install -r requirements.txt               # numpy; without it build.sh falls back to uv
```

Needs Node 22, Python 3.12, ffmpeg and ffprobe. Narration needs `flywheel-say` (the local voice) or `GEMINI_API_KEY`.

```bash
./build.sh examples/hello --no-voice                    # silent draft, estimated timing
./build.sh my-video                                     # narrated by the local voice, or Gemini with GEMINI_API_KEY
./build.sh my-video --format long                       # the format, when script.py has no FORMAT
./build.sh my-video --aspect 16:9,9:16                  # landscape and vertical from one narration
./build.sh my-video --workers 4                         # fewer parallel Chromium renderers
node engine/render.js my-video --stills 12.5,40         # PNG stills for review: build/<aspect>/stills/
node engine/render.js my-video --from 0 --to 31 --part # render one part (a chapter) and keep it with its text boxes
node engine/render.js my-video --join-parts           # join the kept parts into the picture and build/layout.json
```

Output goes to `<project>/out/`: `<NAME>.mp4` and `<NAME>.srt`, and for other aspects the same with a `-vertical` or
`-square` suffix. Intermediate files, the voice cache and the timeline are in `<project>/build/`.
Both folders are git-ignored.

`build/short-facts.txt` holds facts about the build to quote in a delivery note, one `key: value` a line:
`length_s` (the video's length in seconds), `narrated_by` (as in `timeline.json`), `narration_engine` (the engine
that read the narration: `local`, `gemini`, `qwen`, `kokoro`, `elevenlabs` or `file`; `none` for `--no-voice`), `voice`
(the voice name that narrated, `none` for `--no-voice`), `narration_fallback` (only when the local voice read the
narration because Gemini could not, with the reason), `engine_commit` (the engine's commit and branch, `3d1b023 (main)`,
with `, local changes` when the engine was edited; an installed copy outside git reads it from the toolkit's `COMMIT`
file, else `unknown (why)`), `beat_pause` (seconds, or `none`) and `format`. `timeline.json` records `format`, `beat_pause`
and `hook_pause` too, and each line's narration take and clip. A long-form build also records `ad_breaks` in the
timeline and in `short-facts.txt` (the times), and `finish.py` prints them.

`build.sh` prints a loud warning when its engine is a copy inside a project folder: fixes made there reach no other
video. Build with the shared engine (the media tools on PATH), and make engine fixes there. It prints `stage: <name>` before each step, the same steps for every format. `build/takes.json` lists the cache tags of the narration takes this build used (`build/voice/<tag>.*`),
so `project-backup` keeps those and leaves out the stale takes of earlier script versions; a `--no-voice` build
removes it. `build/layout.json` holds the text boxes of every frame for `qc layout` (see Checks). Keep `build/voice/` between runs: a rebuild with unchanged text makes no API calls.

When a `heavy` command is on PATH (a job coordinator on a shared machine), the render steps (picture, captions, mix,
flicker check) wait for its `cpu-heavy` slot, run under `nice -n 19` and `ionice -c 3`, and use at most the slot's
`HEAVY_THREADS` Chromium workers, whatever `--workers` says. Narration and music run before the slot is taken. Without
`heavy` (this machine, as a rule) the render runs at once.

`--no-voice` estimates line timing from the text (about 2.6 words a second), writes a silent narration track and plays
the music alone at -20 LUFS. Timing in a real build differs, so cues move with the voice; scenes should only depend on
cues, not on absolute times.

### Drafts for review rounds

`./build.sh my-video --draft` builds a review draft: the page is laid out at full size, as in the final, and only the
captured frames are halved (960x540 or 540x960), so text and shapes sit where the final puts them. Every frame carries
a red DRAFT label, the file is `out/<NAME>-draft.mp4`, and its MP4 comment is `video-engine draft: not for upload`.
Capturing and encoding are most of a frame's cost, so the picture renders about 2.3 times faster (300 frames of a
Short: 39 s against 90 s) and the final encode handles a quarter of the pixels.

A draft shows timing, pacing, layout, motion, sound and captions. It cannot show fine text, thin lines, small details or
the sharpness of photos and footage; judge those on the final. The full render (without `--draft`) deletes the draft
MP4 and prints whether it was made from the same script, scenes, narration, music and timeline as the last draft
(recorded in `build/<aspect>/draft-source.json`), or a warning naming what changed. A reviewer never approves a preview whose
video is a `-draft.mp4`.

## Aspect ratios

`--aspect` takes `16:9` (1920x1080), `9:16` (1080x1920) or `1:1` (1080x1080); sizes and caption widths are in
`engine/aspects.json`. The stage exposes `W`, `H`, `PORTRAIT` and `pick(landscape, portrait)` to scenes, and the CSS
switches the chapter tag, type scale and captions in portrait (captions sit about 400 px from the bottom to clear the
Shorts and TikTok controls). Captions are chunked shorter for narrow frames. Each shape's `safe_margins` (the edges
the platforms' controls cover on a phone) are in `aspects.json` too, and belong to the shape: a long-form video's
vertical version gets the same margins as a Short. Which shapes a video renders is its format's `aspects`.

Scenes are authored in pixels, so a scene written only for 1920x1080 will not fit 1080x1920. Lay out with fractions of
`W` and `H` and `pick()`, as `examples/hello/scenes.js` does, and check stills for both shapes.

## Environment variables

| Variable | Use |
|---|---|
| `NARRATION_BACKEND` | Unset (the default): `NARRATION` decides, then the channel, then the default (`gemini` with `GEMINI_API_KEY`, else `local`). `local` or `gemini` makes every project use that engine; `tts` or `elevenlabs` is used for a project whose `NARRATION` names no engine |
| `CHANNEL_FILE` | The team's channel file, in place of `channel.json` in the folder that holds the project (see Channel) |
| `FLYWHEEL_SAY` | The local voice's command, in place of `flywheel-say` on PATH |
| `QC_VENV`, `QC_ASR_MODEL` (or `ASR_MODEL`) | The venv with faster-whisper and the faster-whisper model folder that `engine/align.py` uses for word times. The media install sets them |
| `TTS_URL` | A TTS service for the `qwen` and `kokoro` engines (default `http://agent-tts:8800`) |
| `NARRATION_TTS_ENGINE` | Overrides `NARRATION`: `qwen` (default) or `kokoro` |
| `NARRATION_TTS_VOICE` | Overrides `NARRATION`: Qwen speaker (default `Aiden`) or Kokoro voice (default `af_heart`) |
| `NARRATION_TTS_INSTRUCT` | Overrides `NARRATION`: Qwen only, the narrator in plain English |
| `NARRATION_TTS_SPEED` | Overrides `NARRATION`: Kokoro only, 0.5 to 2.0 (default 1.0) |
| `ELEVENLABS_API_KEY` | ElevenLabs backend and the speech-to-text check. Read only from this variable, and only when an ElevenLabs take is not cached. Without it the STT check uses the local recognizer |
| `NARRATION_VOICE_ID` | ElevenLabs voice (default: built-in "Brian", `nPczCjzI2devNBz1zQrb`) |
| `NARRATION_MODEL` | Default `eleven_v3` |
| `NARRATION_STABILITY` | Default `1.0` |
| `GEMINI_API_KEY` | Makes `gemini` the default narration engine, and is its first choice, the Gemini API free tier |
| `VERTEX_API_KEY` | The `gemini` engine through Vertex AI, used when the free tier is out of quota or unavailable. An API key bound to a service account with the Vertex AI User role |
| `VERTEX_PROJECT` | Google Cloud project in the Vertex AI URL. Without it the key's own project is used |
| `VERTEX_LOCATION` | Vertex AI location (default `global`, the only one that serves the Gemini 3.8 TTS models). Needs `VERTEX_PROJECT` |
| `GOOGLE_USAGE_LOG` | Where each Vertex AI take's billed tokens are appended, one JSON line per request (default `~/.local/state/agent-business/google-usage.jsonl`) |
| `SFX_LIBRARY` | The sound-effect library folder (see Sound-effect library) |
| `MUSIC_SOUNDFONT` | The GeneralUser GS SoundFont for written scores (default: `soundfonts/` in the sound-effect library) |
| `WORKERS` | Same as `--workers` |

Changing the engine, voice, speed, model or stability changes the cache hash, so takes are requested again. ElevenLabs free-tier
audio has no commercial licence; use a paid plan for published videos.

## Channel

The team owns its channel in one file: `channel.json` in the folder that holds its projects (the parent folder of each
project). `CHANNEL_FILE` names another file. It holds one channel:

```json
{
  "name": "The channel's name on screen",
  "handle": "@TheHandle",
  "narration": {
    "engine": "local",
    "local": {"voice": "af_heart", "speed": 1.0},
    "gemini": {"voice": "Achird", "style": "How the narrator reads, as speech metadata"}
  },
  "music": {"moods": ["calm", "curious"], "feel": "how the channel's music sounds"}
}
```

Only `name` and `handle` are required. `narration.engine` is optional: without it the engine is `gemini` when
`GEMINI_API_KEY` is set, else `local`. `slug` (optional) is the channel's id in `timeline.json`; by default it comes
from the name. `aliases` (optional) lists other names a `SCORE` may use for the channel. Without the file a video is
for a neutral channel: no name, no handle, the local voice `af_heart`, and no mood list. `channelName()` then stops the
render with a message that names `channel.json`.

`examples/channels.json` holds two example channels, Example Explainers and Sample Mysteries, for the example projects
and the tests. A script uses one only when `CHANNEL` (or the `SCORE`'s `channel`) names it. They are never a default.

## Narration

Narration costs nothing by default. Two engines read it; the rest run only when a script names them.

- `local`, the default when `GEMINI_API_KEY` is not set. The Kokoro voice on this machine reads each take with
  `flywheel-say` (`flywheel media install` puts it on PATH). It needs no account and no network. The voice and speed
  come from the channel (`channel.json`: `narration.local`, default `af_heart` at 1.0); `NARRATION` overrides them for
  one video. `flywheel-say --list-voices` lists the voices.
- `gemini`, the default when `GEMINI_API_KEY` is set. The channel's Gemini voice and style (`narration.gemini`, default
  `Achird` and a calm narrator style); `NARRATION` overrides them for one video.

The channel's `narration.engine`, or `NARRATION_BACKEND`, names one engine for every video. Word times for `local`,
`gemini` and `file` takes come from the local recognizer (`engine/align.py`), matched back onto the script text.

A Gemini take goes to one model, voice and style along two paths, so the voice stays the same whichever answers:

1. The Gemini API with `GEMINI_API_KEY` (an AI Studio key on the free tier, shared with `qc coldview` and `imagegen
   gemini`). Its daily request quota is per model and resets at midnight Pacific time.
2. Vertex AI with `VERTEX_API_KEY`, billed to the Google Cloud project (`VERTEX_PROJECT`), when the Gemini API answers
   HTTP 429 or `RESOURCE_EXHAUSTED`, or cannot be used: no key, the free tier not offered (HTTP 400
   `FAILED_PRECONDITION`), another HTTP error, unreachable, or no audio. After a quota error the build sends its later
   takes straight to Vertex AI. A request the Gemini API rejects as invalid (HTTP 400 `INVALID_ARGUMENT`) is not sent
   to Vertex AI.
3. When Vertex AI fails too, for quota, credits (a billing problem), rate limits or an outage, the take is tried again
   after 30, 60 and 120 s (`GEMINI_RETRY_DELAYS`). If it still fails, or at once when there is no `VERTEX_API_KEY`, the
   local voice reads the whole narration. `narrated_by` then reads, for example, `local af_heart (Gemini could not
   narrate: Gemini TTS quota exhausted)`, and `short-facts.txt` adds `narration_fallback: Gemini TTS quota exhausted`.
   Only when `flywheel-say` is not installed does the build stop, with exit status 3.

Takes are cached by text, engine and settings, so a rebuild with unchanged text reads nothing again, and a take made on
either Gemini path is reused by both. `build/voice/<hash>.gemini.via` records the path of each Gemini take, and
`narrated_by` in `timeline.json` and `build/short-facts.txt` names it, for example `gemini Achird
gemini-3.8-flash-tts (Vertex AI)`.

With a TTS service (`qwen` or `kokoro`), the lines of one scene go as one paragraph and scenes as separate paragraphs,
so Qwen3-TTS phrases a scene's lines together; word and cue times come from the service's forced aligner (about
0.1 s). The instruct describes a narrator and a pace, not a mood: "relaxed", "happy" or "excited" make Qwen laugh now
and then.

Each line is cut out of its take at quiet points and placed on the timeline on its own, so `lead`, `tail`, `pause`
and the beat pauses set the pacing. So that the joins are not heard: every take is brought to one speech level
(`TAKE_SPEECH_DB`), each take's room tone (its quiet stretches between words) fills the time between lines, the earlier
take's up to the middle of a gap between two takes, and each line fades in and out over 30 ms into that tone. A take
without room tone takes the nearest take's (a quiet synthetic floor when no take has one), and digital silence inside a
clip (Gemini gates some pauses to zero) is filled with the tone too, so the track never drops to digital silence between
the first word and the last. A scrap at a clip's edge (a burst of voice under 0.15 s, 0.25 s or more from the line's
speech, that cannot be the line's first or last word) is cut away and never taken for the first word (`drop_scraps`;
Villisca 6:16, MEDAA-436). `qc seams build/timeline.json` measures the joins: a background that drops out, digital
silence, a hard clip edge, a scrap, a speech-level jump between two takes. `NARRATION['context']` (each take read with the narrator's neighbouring lines, cut away again)
stays off by default: on a three-take sample from the Villisca long form it left the take joins as they were and added
two hard edges inside a take.

## Fonts

Layout depends on fonts. Linux renders with Inter where macOS uses SF Pro, so check stills from the machine that makes
the final before trusting a layout tuned on another. Chromium needs no extra flags: with a /dev/shm of 512 MB or more
free it keeps frame buffers there in RAM, and with less it falls back to files in /tmp (`--disable-dev-shm-usage`).

## Ad breaks

`ad-breaks` picks natural places for an ad in a long video: YouTube mid-rolls and the one break Spotify needs. A
break sits where the narration is paused and a sentence has ended, never inside a sentence or a word.

```bash
ad-breaks <project>                         # from build/timeline.json: the breaks, one a line with the reason
ad-breaks <project> --write                 # also record them in build/timeline.json as ad_breaks
ad-breaks --from-video out/NAME.mp4         # a finished MP4, nothing re-edited or re-encoded
ad-breaks --from-video out/NAME.mp4 --breaks 2 --scene-changes --json
```

Every long-form build (`ad_breaks` in `formats.json`) records the breaks in `build/timeline.json` (`voice.py`) and
`finish.py` prints them; a Short records none. Each break has `t` (seconds), `kind` (`chapter`, `scene` or `pause`),
`pause_s` (the pause it sits in) and a `reason` such as `chapter start 'The fix', 1.2 s pause`. The rules, for both
modes:

- How many: one per about 7 minutes of runtime, at least one (`--breaks N` sets it). One break goes at about 40
  percent of the runtime; several are spread evenly.
- Limits: none in the first 2 minutes or the last 60 s, and at least 3 minutes between two. A video with no pause
  inside the limits (under 3 minutes, say) gets none.
- From a timeline: the candidates are the scene changes that fall in a pause of 0.4 s or more after a finished
  sentence, and the pauses between sentences inside a scene. Each target takes the candidate nearest to it, with a
  chapter start worth 45 s of distance, each second of pause 10 s (up to 3 s), and an in-scene pause costing 90 s,
  so scene changes win. A target with nothing within 90 s is skipped, unless nothing at all was found.
- From a finished MP4: `silencedetect` finds the pauses. Silent means 6 dB under the video's mean volume, so a pause
  with a music bed under it counts (`--noise-db` sets a level, `--min-pause` the shortest pause, default 0.4 s). The
  break is the middle of the pause. `--scene-changes` also looks for picture cuts (slower) and prefers a pause that
  holds one. The sound cannot tell a comma from a full stop; in this engine's narration a pause of 0.4 s or more
  is a beat or sentence gap.

## Checks

- STT check (`engine/stt_check.py`): transcribes `narration.wav` and lists differences from the script's spoken text
  with timestamps. With `ELEVENLABS_API_KEY` set it uses ElevenLabs `scribe_v1`; without the key it uses the local
  recognizer (faster-whisper `small.en` through `engine/align.py`, at no cost). Its first line names the recognizer.
  Differences in numbers and compound words are usually harmless; a listener should confirm the rest. Cached in
  `build/stt.json` while the narration is unchanged.
- Flicker check: reports single frames whose brightness differs from both neighbours in the same direction.
- Loudness: `finish.py` prints each bus, the mix and the encode's integrated LUFS and true peak against the format's
  target. `qc loudness out/<video>.mp4` checks the same targets, read from the build's timeline.
- Layout: `render.js` logs the box of every piece of canvas text in every frame, and the caption boxes, to
  `build/layout.json` (`engine/layout.js`; format in `qc/README.md`). The build then runs
  `qc layout build/layout.json --aspect <aspect>` through `../qc/qc.py`, which reports text that collides, sits in
  the caption band or its frame shape's safe margins, or runs past the frame edge. It is skipped with a
  note where `qc` is not next to the engine. Kit text helpers make one item per word or label;
  `Layout.begin(text, kind)` and `Layout.end()` in a scene group a block designed as one piece. DOM text (card
  scenes) is not logged.
- Pace: `qc pace build/timeline.json` measures the narration pace, every beat break, the hook pause and sentence gaps
  on the word times, against the format's limits (not run by the build).
- Seams: `qc seams build/timeline.json` measures the narration joins (not run by the build).
- Motion: `engine/check_motion.py <video> --sheets DIR --timeline build/timeline.json` reports the share of
  half-seconds with visible change and with a big change (the same measure as the channel study), still stretches,
  blank frames, and writes contact sheets at phone size with the spoken words. Needs numpy and pillow
  (`uv run --no-project --with numpy --with pillow python engine/check_motion.py ...`).
- Tests: `python3 -m unittest discover -s tests` (the formats, alignment, captions, the beat and hook pauses, the mix,
  the narration joins, the Gemini,
  Vertex AI and TTS service narration order, sound-effect placement, the canvas kit, and the text-box log). The kit tests (`tests/test_kit.py`) render in headless
  Chromium through `tests/kit_probe.js` and read the pixels back: Rivet's scanner beam direction at several arm angles,
  both flips and aimed targets, the pixel palette lock, the rubber-hose limb and bounce, the isometric cube rule,
  low-poly shading and occlusion, outline morphing, the figure's hand anchors and closed strokes. Set
  `KIT_PROBE_OUT=<dir>` to keep the frames they render. `tests/test_one_engine.py` keeps the formats on one engine:
  both formats build through the same stages, every style and kit look works in both, and no code outside
  `engine/formats.py` branches on the format.

Checks print warnings and do not fail the build.

## Layout

```
build.sh  package.json  requirements.txt  AGENT_GUIDE.md  THIRD_PARTY_NOTICES.md
engine/   voice.py align.py music.py compose.py sounds.py sf2.py score_facts.py score.py styles.py render.js finish.py
          stt_check.py check_flicker.py check_motion.py
          stage.js stage.css parts.js layout.js media.js aspects.json formats.json formats.py channels.py
          phrases.py checkout.py
engine/kit/    draw.js motion.js camera.js transitions.js cast.js type.js pixel.js hose.js solid.js channel.js
engine/sfx/    synth.py index.py mix.py library.py palette.json
engine/fonts/  Fredoka, Caveat Brush (SIL OFL)
examples/hello/      script.py scenes.js     (about 43 s, "how a rainbow forms", the original DOM style)
examples/kit-tour/   script.py scenes.js scenes/   (78 s, one scene per canvas look)
examples/scores/     example-explainers-short.py example-explainers-explainer.py sample-mysteries-short.py   (SCORE examples)
examples/channels.json   the two example channels
examples/mascots/    rivet.js (the example mascot rig)
tests/         test_engine.py test_compose.py test_kit.py test_formats.py test_finish.py test_render.py test_one_engine.py
               test_stt_check.py
               kit_probe.js probes/ (rivet_scanner.js looks.js layout_log.js)
```

## Limits

- Written scores and the library styles were checked by measurement (loudness, clipping, hits on cues, notes on the
  beat grid, the dip under speech, and an audio-text model's mood scores; the SoundFont player against FluidSynth).
  The boss must still listen to each video's music against the voice.
- The SoundFont player leaves out the LFOs (vibrato), pitch envelopes and the chorus and reverb sends; the filter
  envelope is approximated by blending two filters.
- No thumbnails, stock-footage search, avatars, uploading or scheduling. Real footage the researcher found plays
  through `footage()`.
- The build's own speech-to-text check (`engine/stt_check.py`) uses the local recognizer without `ELEVENLABS_API_KEY`,
  and is skipped only when neither the media install's recognizer nor `uv` is on this machine. `qc transcribe` and
  `qc captions` check the speech against the script with the same local recognizer.
- With the `kokoro` engine of a TTS service, word times inside a sentence are estimates. The `local` engine gets its
  word times from the local recognizer.
