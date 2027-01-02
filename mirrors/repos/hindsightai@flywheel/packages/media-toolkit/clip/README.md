# clip

Turns moments of a long creator video into finished vertical Shorts. The editor reads one text file, writes one JSON
file and runs two commands. The tool only writes files in the folder you give it. It never uploads or publishes.

```bash
clip fetch <url-or-file> --out DIR      # source video + transcript with word times
cat DIR/transcript.txt                  # read this to choose moments
# write DIR/moments.json
clip make DIR                           # DIR/clip-1.mp4, clip-1.json, clip-2.mp4, ...
```

## clip fetch

`clip fetch SOURCE --out DIR [--captions auto|source|whisper] [--max-height 1080] [--cookies FILE]`

- SOURCE is a video URL (downloaded with yt-dlp, up to 1080 p) or a video file. A file is used where it is and is not
  copied. For a WeTransfer or Google Drive link, download the file first and pass the path.
- Writes `DIR/transcript.json` (`words`: text, start, end in seconds, plus the source's title, url and duration) and
  `DIR/transcript.txt`, which has one line per sentence, `[start seconds] text`. A sentence ends at the next line's
  stamp, so a moment can run from one stamp to a later one. Read `transcript.txt`, not the JSON.
- `--captions auto` (default) uses the source's own captions when they carry a time for every word (YouTube's
  automatic captions do), and otherwise runs the engine's speech recognizer (`qc transcribe`, faster-whisper
  small.en, English only). Recognition is slower and gives capitals and punctuation, which the caption chunking uses;
  the source's automatic captions are lower case without punctuation. `--captions whisper` always recognizes.
  `--captions source` also accepts captions with a time per line only (word times then are estimates).
- yt-dlp comes from PATH, else from `uv run --with yt-dlp`. A site that asks for a sign-in needs `--cookies`.
- Recognition runs in the job coordinator's `cpu-light` slot, or `cpu-heavy` for a source over 20 minutes.

## moments.json

A list. Times are seconds (`83.4`) or `m:ss` / `h:mm:ss` strings.

```json
[
  {"start": 83.4, "end": 112.0, "title": "Why the first year is mostly waiting"},
  {"start": 300, "end": 340, "title": "He quit on camera",
   "order": [[330, 340], [300, 325]]}
]
```

| Key | |
|---|---|
| `start`, `end` | The stretch of the source. `end` may be the stamp of the sentence after the last one wanted; the cut stops before it. |
| `title` | The hook shown at the top for the whole clip. Up to 72 characters, wrapped to at most 3 lines. |
| `order` | Optional. Sub-ranges of `start`..`end`, as `[start, end]` pairs, played in this order instead of the whole stretch. Use it for hook, story, payoff. Ranges may not overlap. |
| `reframe` | Optional, `fit` or `crop`, over the command's `--reframe`. |
| `crop_x` | Optional, 0 (left) to 1 (right). How far across the picture the subject is; a `crop` reframe is centred there (kept inside the picture). Default 0.5. |

Every range is trimmed to whole words: the cut never starts or ends inside a word, with 0.12 s before the first word and
up to 0.3 s after the last. The clip's length is the trimmed length.

## clip make

`clip make DIR [--moments FILE] [--reframe fit|crop] [--background FILE] [--min-s 10] [--max-s 60] [--only 2,3] [--check]`

- `--moments` defaults to `DIR/moments.json`. Every moment is checked before anything is encoded: a range outside the
  source, a clip under `--min-s` or over `--max-s` seconds, a missing title or an overlapping `order` stops the run with
  exit status 2 and a message naming the moment. Nothing is written in that case.
- `--check` prints the clips the moments would make (length, words, title) and writes nothing.
- `--only 2,3` makes just those moments (to redo one).
- Writes `DIR/clip-N.mp4` and `DIR/clip-N.json` for moment N: source, url, range, parts, title, duration, words (word
  count), reframe, measured loudness and true peak, encode settings, wall seconds and CPU seconds.

### What a clip is

- **Frame.** 1080x1920, 30 fps, the engine's vertical frame.
- **Reframe.** `fit` (default) shows the whole 16:9 frame at full width over a darkened, blurred copy of itself, so no
  speaker is ever cut off. `crop` fills the frame around the middle of the picture, or around `crop_x` across it; it cuts
  the sides, the subject can lean out of the window, and one fixed window is wrong when the source cuts between
  cameras, so use it only for a single-camera source and look at a frame first. There is no automatic face tracking: it would need a detector the media install does not
  have, and a wrong guess cuts off the person.
- **Captions.** The engine's Shorts captions: 1 to 3 words at a time, at most 18 characters, never ending on a word
  that opens the next phrase, Fredoka bold in white with a dark outline, the word being spoken in the accent colour,
  at about 70 percent of the frame height (above the bottom 400 px the platforms cover). A pause of 0.6 s or more
  ends a caption. Each word lights at its own start time from the transcript.
- **Title.** White on a dark box, centred below the top 250 px margin, for the whole clip. With 3 lines it still ends
  well above the captions.
- **Sound.** Compressed like the engine's voice bus, then brought to the Shorts target in `video-engine/engine/formats.json`
  (-14 LUFS, true peak -1.5 dBTP, held on the delivered AAC) by `finish.master`. A clip that lands more than 0.5 LU off
  is levelled once more.
- **Encode.** The engine's final encode (`finish.FINAL_ENCODE`: x264 medium, tune animation, crf 19) with AAC 192k on the
  CPU, as the engine encodes Shorts.
- **`--background FILE`.** A looping, silent clip (gameplay, say) fills the lower part of the frame under the speaker,
  whose full 16:9 frame sits above it, for clips with weak visuals. The captions stay where they are, over the
  background.

### Job coordinator

When a `heavy` command is on PATH, `clip make` re-runs itself inside `heavy run --slot cpu-light` and the encode uses the slot's thread
count, like the engine's `build.sh`. Elsewhere it runs directly. `--slot cpu-heavy` queues behind the video renders
instead. Per-clip times are in the numbers `clip make` prints and in `clip-N.json`.

## Code

`clip.py` is the command; `fetch.py` downloads and transcribes; `transcript.py` reads VTT and the recognizer's output;
`moments.py` checks moments and cuts them to whole words; `captions.py` writes the ASS file with the title and captions;
`render.py` makes one clip. It imports the engine's `formats`, `finish`, `voice` (`short_chunks`, `caption_spans`),
`phrases` and `schema` rather than copying them. Standard library only; needs `ffmpeg` with libass on PATH.

## Tests

`tools-test clip`, or `python3 -m unittest discover -s clip` from the media toolkit folder. They make tiny videos
with ffmpeg; the tests that burn captions are skipped when ffmpeg has no libass (Homebrew's and Ubuntu's ffmpeg have it).
