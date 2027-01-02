# qc

Close-inspection tools for reviewing visual and video work. The command is
`qc` (on PATH from the media toolkit's `bin/`). `review/checklist.md` holds
the judgment checks.

The checks that differ between a Short and a long-form video (`loudness`, `pace`, `holds`, `coldview`) hold a video
to its format's values in `video-engine/engine/formats.json`. They read the format the build recorded in
`<project>/build/timeline.json` (found beside `<project>/out/<video>` or `build/mix.wav`, or given with
`--timeline`); `--format short|long` sets it, and a video with no build is inferred from its frame and length with a
warning. Every other check is the same for both formats.

```bash
qc render art.svg                               # art@1x.png, art@3x.png
qc render avatar.svg --width 98,48 --circle     # platform sizes, circle crop
qc zoom art.svg                                 # the 3x render in 1200 px tiles, each with its 1x region
qc zoom art.svg --region 120,300,200,160        # one 1x region at 3x (--scale 6 for more)
qc grid draft.png --step 50                     # labelled coordinate grid over an image
qc lint art.svg                                 # vector hygiene findings with regions
qc contrast "#52664F" "#F7F6EF"                 # WCAG ratio; --image x.png 10,20 40,50 samples pixels
qc sheet video.mp4 --count 12                   # contact sheet (--every 2, --times 1,5, --cue NAME --timeline ...)
qc frames video.mp4 --cue b_enter --timeline build/timeline.json   # every frame 0.3 s either side
qc loudness out/video.mp4                       # integrated LUFS, range, true peak against the format's targets
qc pace <project>/build/timeline.json           # pace, beat breaks, hook and sentence pauses (--pacing calm|brisk)
qc seams <project>/build/timeline.json          # narration joins: drop-outs, silence, hard edges, scraps, take jumps
qc joins final.mp4 --timeline <project>/build/timeline.json   # picture changes (cuts, crossfades, wipes, fade-ins; a soft one counts when half done) landing on the next word (--lead 0.25)
qc layout <project>/build/layout.json --aspect 9:16   # text collisions, caption band, margins, cropping
qc holds final.mp4 --timeline <project>/build/timeline.json   # one picture on screen too long, pans and zooms included
qc realmedia final.mp4 --timeline <project>/build/timeline.json   # real photos and footage per chapter, claim-risk time
qc transcribe video.mp4 --expect build/timeline.json   # Whisper small.en; word error rate and differences
qc captions video.mp4 --srt out/video.srt       # caption timing, reading speed and text against the audio
qc coldview final.mp4                           # Gemini as a viewer who knows nothing: summary, where it lost them, scores
```

Output goes next to the input unless `--out` names a folder. Commands that
check something exit 1 when they find a problem and 2 on a usage or tool
error.

## What the checks do

- `lint` parses the SVG with svgelements (transforms applied) and flattens
  every shape. It reports open stroke ends that stop a little short of
  another stroke (gap), cross another stroke near their end and leave a stub
  (overrun), or poke a little out of a filled shape they otherwise sit in
  (overshoot); guides (dashed unfilled rectangles, guide colours, names such
  as `safe-area`, text such as "remove guide" or "1546 × 423", comments that
  say remove or guide); hidden, invisible, off-canvas and duplicate shapes;
  embedded or linked raster images; more than 4 stroke widths; fonts that
  fontconfig replaces with another face (`fc-match`). Findings are places to look at 3x, not verdicts.
- `zoom` without `--region` cuts the whole 3x render into overlapping
  1200 px tiles. A viewed image above about 1500 px is shrunk before a model
  sees it, so a whole 3x render hides exactly what the zoom is for.
- `transcribe` runs faster-whisper (`small.en`, int8, CPU) with word times
  and the voice activity filter, inside a `cpu-heavy` slot from the job
  coordinator (`heavy run`; without a coordinator it runs at once). The
  transcript is saved as `<file>.transcript.json`. `--expect` takes plain
  text, an `.srt`, or a video-engine `timeline.json`; numbers are compared
  as words, so "500" and "five hundred" match.
- `captions` aligns the caption words with the transcript and reports
  captions that start more than 0.2 s after or 0.5 s before their first word,
  end before their last word, last under 0.83 s or over 7 s, read faster than
  20 characters a second, overlap, or differ from what was said. Add
  `--max-chars 42` for burned-in captions. It also reports phrase breaks, by
  the rules the engine builds captions with (`video-engine/engine/phrases.py`):
  a word left alone inside a sentence, a caption or caption line that ends on a
  word opening the next phrase ("a | handle"), and a line break inside a number
  or after a modifier.
- `loudness` uses ffmpeg's `ebur128` filter with true peak, against the format's `loudness` (the targets
  `finish.py` mixes to): the integrated loudness within 1 LU of the target, the true peak at or below the limit.
  `--target LUFS` and `--max-peak DBTP` replace the format's values; `--preset shorts|long` is the older name of
  `--format`. The line names the targets it used: `a.mp4: integrated -14.2 LUFS (target -14 +-1: ok), loudness
  range 5.0 LU, true peak -1.6 dBTP (at most -1.5 dBTP: ok); targets: short format (from .../timeline.json)`.
- `pace` reads a video-engine `timeline.json` (words with their line and times, lines with their scene). A beat
  is a script scene; a beat break is the silence from the last word of one scene to the first word of the next
  scene with words. A scene without words between them (a real clip heard on its own, a held picture) is not
  silence: the break is then the narration's silence on either side of it (the line says `around <scene>`), and its
  time is left out of the pace (MEDAA-411: clips counted as narration time read as dead air and hid a 2.9 words a
  second read). It prints one line per beat break (`beat b1 -> b2 at 4.66 s: gap 0.48 s  ok`), the pace, and
  a summary, and fails (exit 1) on:
  - pace above 2.6 words a second, counted as spoken words over the time from the first word's start to the
    last word's end, pauses included, less any scene without words inside it. `--pacing calm` (2.2) or `brisk` (2.6) sets the limit to the planned rate
    plus 10 percent; `--max-wps` sets it directly and wins over `--pacing`. Under 2.2 is a note.
  - a beat break under the format's `beat_min` or over its `beat_max` (dead air): 0.35 and 0.9 s for a Short, 0.35
    and 1.6 s for long form. Outside the format's `beat_target` is a note.
  - a sentence gap inside a beat (after a word ending in `.`, `?` or `!`) under 0.1 s.
  - the last word ending less than 0.15 s before the timeline's end.
  A pause after the first line under the format's `hook_min` (the hook pause) is a note. Notes never fail the check.
- `seams` reads a video-engine `timeline.json` and the `narration.wav` beside it, and reports the line joins a
  listener hears as cuts: a drop-out (the gap between two lines more than 12 dB under the quiet moments of the
  lines around it, such as digital silence between lines of a take with room tone), a step (the level changing over
  30 dB within 5 ms of a clip edge) and a take jump (two takes meeting with their speech more than 3 dB apart). A
  voice that gets brighter or darker across a take join is a note. Two more, anywhere between the first and the
  last word (MEDAA-436, the boss's Villisca note: "the narration audibly chops between takes" and a stutter at 6:16):
  - silence: 30 ms or more at or under -90 dBFS (digital silence: the room tone and breath switch off), with the level
    the sound switches back on at. A gap of digital silence is reported as silence, not also as a drop-out.
  - a scrap: a burst of voice 0.05 to 0.15 s long (frames within 18 dB of the narration's median speech level, dips
    under 80 ms joined), peaking within 10 dB of that level (a breath stays under it), at least 0.2 s from the speech
    on one side and 0.3 s on the other, within 0.4 s of a line's start or end. That is a bit of a neighbouring line
    left in at a cut, heard as a stutter; the line says which timeline word sits on it (a first word stretched over
    the burst and the breath after it, like "At" 376.83-378.01 s, means the first-word snap took the scrap for it).
    A word's final consonant (under 0.15 s after it) and clicks under 0.05 s are not scraps.
  Each finding names the lines on either side (`l8a_3 to l8b`) or the line it is in (`in l8b_2`), and the summary
  line counts every kind. Exits 1 on a drop-out, silence, a step, a scrap or a take jump. `qc seams` checks the voice
  track; `qc joins` checks the picture cuts.
- `joins` finds the hard picture cuts in the video (ffmpeg scene score) and takes the word times from the timeline.
  A cut in a pause of 0.3 s or more after a sentence ends is a join: it prints the time since the last word and to
  the next word, and fails when the new picture arrives less than `--lead` (default 0.25 s) before the next word.
  In the boss's measure (MEDAA-417) shots cut at `cue(next line) - 0.1` held the whole pause on the old picture and
  landed about 3 frames before the word, and `pace` passed them. Cuts inside a sentence are listed as not judged (a
  cut on an action word is a choice). It checks the picture only; beds and effects are not in the timeline.
  Only our own edits are judged (MEDAA-519): a picture change inside a `footage()` clip (the timeline's
  `real_media` footage spans for the video's aspect, 0.1 s in from each end) is the source's own cut or tape
  breakup and is skipped, and a picture held under 0.3 s (a static burst, a flash) with the shot after it is one
  cut, timed from the burst. The summary line counts both. Exits 1 on a failed join.
  Timelines from before the engine recorded takes are measured at the line edges, without the take checks.
- `layout` reads the text boxes the video engine logs while it renders (Layout file below) and fails on:
  - two text items whose boxes overlap or sit closer than half the smaller item's height;
  - a text item other than a caption inside the caption band;
  - a text item in the platform margins of its frame shape: the `safe_margins` in `video-engine/engine/aspects.json`
    (on 9:16 the top 250, right 120 and bottom 400 px of 1080x1920, where the Shorts and TikTok controls sit, for a
    Short or a long-form video's vertical version alike). Landscape and square frames have none;
  - a text item that runs more than 1 px past the frame edge (cropped). Text wholly outside the frame is not
    visible and not checked.
  Each problem is printed once per run of consecutive frames, with the time range, the texts and their boxes
  at the frame where the problem is largest; numbers in a text count as one item while they change, so a
  rolling counter is one problem. Example: `9:16  21.80- 28.60 s  overlap: "muscle" [196,509,250,83] and
  "saddle spring" [401,454,448,89] overlap by 1577 px2 (boxes at 22.90 s)`. `--aspect 9:16` checks one aspect
  of the file; without it every aspect is checked.
- `holds` finds the stretches where one picture (a page, a photo, a still, one set) stays on screen, however the camera
  pans or zooms over it, which a contact sheet hides. It reads a frame every `--step` s (0.5), small and grey. Two
  frames show the same picture when one is a zoom (0.75x to 1.33x) and pan of the other (phase correlation of the
  high-passed frames, then the correlation where they overlap, at least 0.55), or when both are print (fine detail
  over nearly the whole frame) of the same tone; a run of such frames is a shot. A shot that comes back after a
  cutaway shorter than `--bridge` s (8) continues the hold when it shows the same picture by that test, so a
  newspaper column the camera moved down during a cutaway still counts; the cutaway's time does not. It prints
  `HOLD start-end: the same picture on screen N s of M s` with a sheet of four stills for each hold over `--max` s
  (the format's `hold_max_s`: 10 for a Short, 20 for long form), then with `--timeline` (a video-engine
  timeline's scene chapters) or `--chapters` (an upload text's `2:05 Title` lines) each chapter's longest hold, and
  exits 1 when a hold is over the limit. 11 minutes take about 100 s. Made for MEDAA-391 (the boss's Villisca
  note: one newspaper page from 2:34 to 3:32).
- `realmedia` reads the engine's record of the real photos and clips on screen (`real_media` in
  `build/timeline.json`, written by the picture render from `photo()` and `footage()`; video-engine README, Real
  photos and footage) and prints, per chapter, the real items, the share of the chapter with real media on screen
  and the longest stretch with none; for the whole video the longest stretch with none, the claim-risk time against
  a third of the running time and each claim-risk clip's time on screen. The limits are the format's `real_media`
  in `video-engine/engine/formats.json` (long form: at least 2 items a chapter, no stretch over 45 s, a claim-risk
  clip at most 30 s; a Short: a claim-risk clip at most 15 s); `--min-items`, `--max-gap` (0 turns it off),
  `--claim-share` and `--claim-clip-max` change them. It exits 1 on a defect, and on a timeline that has no record
  for the aspect (a build from before 2026-10-14, or a part render), since nothing shows its real media. It does
  not look at the pixels: a real photo drawn with plain `image()` does not count. Made for MEDAA-429 (the boss's
  note on MEDAA-419).
- `coldview` sends only the finished video to Gemini (`gemini-3.8-flash`,
  `--model` to change) in one `generateContent` request, with the format's
  opening ("You scrolled onto this Short with no idea what it is about", or
  "You clicked on this video" for long form) and the same questions for both.
  Gemini answers as JSON: a one-sentence
  summary, the first moment (MM:SS) the viewer got lost or bored and why, the
  payoff moment, whether they would keep watching and rewatch, and 1 to 5
  scores for clarity, hook, and pacing. It exits 1 when clarity is under 4 or
  the viewer got lost before the payoff (or no payoff was found). The result
  is saved as `<video>.coldview.json` with the file's SHA-256, and a second
  run on the same file reads it instead of asking again (`--force` asks
  again). A video over 14 MB is first shrunk with ffmpeg (720 px wide) so the
  request stays under Gemini's 20 MB inline limit. The key comes from
  `GEMINI_API_KEY`. It uses the
  free tier: an HTTP 429 means the quota is used up and an HTTP 503 that the
  model is overloaded; neither is retried.

## Layout file

`<project>/build/layout.json`, written by the video engine (`engine/render.js` and `engine/layout.js`):

```json
{"version": 1,
 "aspects": {
  "9:16": {"width": 1080, "height": 1920, "fps": 30,
           "caption_band": [0, 1299, 1080, 82],
           "frames": [{"frame": 652, "t": 21.733,
                       "items": [{"text": "muscle", "kind": "label", "box": [196, 509, 250, 83]},
                                 {"text": "When the latch", "kind": "caption", "box": [260, 1299, 480, 82]}]}]}}}
```

- `aspects` holds one entry per frame shape the engine rendered (`16:9`, `9:16`, `1:1`).
- `width`, `height`: the frame in output pixels. `fps`: frames a second; frame `n` shows at `n / fps` s.
- `caption_band`: `[x, y, w, h]`, the full frame width across every height a caption occupies, or `null`
  when the video has no captions.
- `frames`: only frames with text, in order; a frame number that is missing has no text. Each item has
  `text`, `kind` (`label`, `caption`, `title` or `other`; only `caption` changes how it is checked) and
  `box` `[x, y, w, h]` in output pixels, top left origin.

What the engine logs: every `fillText` and `strokeText` on a canvas in the page, with the glyphs' measured
bounds through the canvas transform, plus half the line width for a stroke. The kit's text helpers
(`Ink.letters`, `Ink.label`, `Type.words`, `Type.counter`) make one item per call, so the letters of a word
are not checked against each other. Captions come from the caption layer, one box per caption. Not logged:
DOM text (long-form card scenes), text drawn on offscreen canvases (a whip pan's buffer, Pixel surfaces), and
text under 5 percent opacity. Clipping and art drawn over the text are not known, so text hidden by a scan
wipe's clip or painted over by a later layer still counts; look at the frame (`qc frames --at`) before fixing.

## Where it runs

`flywheel media install` installs what qc needs: `rsvg-convert`, a venv
with `faster-whisper svgelements pillow numpy`, and the faster-whisper model
`small.en`. It sets `QC_VENV` to the venv and `QC_ASR_MODEL` to the model
folder. `qc.py` re-runs itself under `$QC_VENV` (default `/opt/qc-venv`) when
that exists. Without the install, set the two variables yourself and install
`rsvg-convert` (Homebrew `librsvg`).

`pace`, `layout` and `loudness` need no packages beyond the standard library (and ffmpeg for `loudness`), so
they also run under a plain `python3 qc/qc.py`.

Tests: `$QC_VENV/bin/python3 qc/test_qc.py` (or a venv with the same packages),
`python3 qc/test_coldview.py` (standard library only; a fake HTTP layer stands in for Gemini) and
`python3 qc/test_checks.py` (standard library only: the loudness verdict, `pace` and `layout`).
