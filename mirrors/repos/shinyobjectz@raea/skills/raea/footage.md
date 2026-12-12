# Footage and editing

Cutting real footage: talking takes cut by what they say, framing a face, captions and parts cued to words, cuts timed
to a song, and the person's footage libraries. The files under `motion/` and `craft/` are copies of raea's craft guides
(`raea guide NAME` prints the same text); read one or two at a time, when the task reaches them.

## Which file to open

| You are... | Open |
|---|---|
| cutting takes, trimming, fading, framing a face, a clip's own sound | [motion/footage.md](motion/footage.md) |
| captions, or anything cued to what someone says (`word("phrase")`) | [motion/words.md](motion/words.md) |
| deciding when things happen, scene lengths, pacing cuts to a song's energy | [motion/timing.md](motion/timing.md) |
| putting a part over a face, keeping clear of platform zones, the proof frame | [motion/placement.md](motion/placement.md) |
| dressing a talking take with ready parts (lower thirds, callouts) | [motion/parts.md](motion/parts.md) |
| the bed, the voice and clip sound under the cut | [sound.md](sound.md) |
| a note on an edit ("tighter", "the hook is slow") | [craft/verbs/recut.md](craft/verbs/recut.md), [craft/verbs/retime.md](craft/verbs/retime.md) |

## The verbs

All HEADLESS (reference/cli.md has every flag):
- `raea library search "WORDS"` finds a take in the person's libraries; `raea library` manages them.
- `raea index search WORDS` finds a picture, or the moment in a video, among everything the person has switched on
  in the raea app's Library → Index (folders, drives, Apple Photos), in milliseconds; `--json` gives `{hits, waiting}`:
  each hit's file and moment, and how many pictures and videos are still being embedded (in no answer until then).
  `raea index add FOLDER` (or `photos:`) puts a source in, fast, on this machine; nothing leaves it. Reach for it when
  the person says "that photo of…" or "the clip where…" and the take isn't in a project yet.
- `raea cut TAKE "line" ...` writes cuts.ts and words.json: the take cut in the pauses around each line it says.
- `raea frame TAKE` says how a take fits the edit (`<FaceFrame>` for a talking take, `<ScreenFit>` for a screen).
- `raea song FILE --plot FILE.song.png` maps a song's beats, sections, builds and drops: time cuts from the map, never a
  constant BPM.
- `raea media probe|still|sheet|loudness|cuts|freezes|proxy|trim|concat` inspects and prepares media; `raea mezz`
  makes a smooth-scrubbing ProRes copy of a long-GOP source over 1080p.
- `raea track CLIP.mp4` solves the clip's camera for `<Matchmove>`, to put 3D into the footage ([3d.md](3d.md)).

## Checks

`raea check` holds every cut, once, as its render ends: a word clipped or missing, a face cut by the frame's edge,
text over a face, a sign or the app's buttons, captions over talking, the brief's must-say, never-say and CTA, its
size and name. Publishing and the Stop hook read what it kept; nothing runs it again. Each ERROR says what to change
([motion/rendering.md](motion/rendering.md)). Captions: `<Captions />` from raea draws them from the cut's words, in
the brand's caption style, inside the safe area.
