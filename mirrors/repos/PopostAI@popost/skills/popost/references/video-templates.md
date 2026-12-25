# Templates and fills

A template is the structure of a reference video, kept so that nobody needs the reference again, plus a contract that
says what may change and within which limits. A fill is the new content: two lists that line up with the template
by position. The program keeps every length, cut, transition and caption time; a fill holds no times.

## A template directory

`popost video template save <dir from describe> --out template --name <name>` writes:

| File | Holds | Read it? |
|---|---|---|
| `TEMPLATE.md` | one screen: the beats, the shots, the forms of a fill, the rules | yes (`template show` prints it as `card`) |
| `template.json` | the structure: canvas, shots with their lengths and transitions, the caption band and its beats, the kind of the reference's speech as it was confirmed (`speech`), the frame around the content when the shots had one (`TEMPLATE.md` says it) | no |
| `slots.json` | the limits of every place a fill writes | no: `template show` prints it as `slots` |
| `shots.txt` | one line per shot saying what it showed (only when `template see` was run with a model) | if present |
| `reference-text.json` | the reference's on-screen text by shot (only when describe read text) | no: `template fill` copies it into the project's record |

Use `template save ... --fps <1..120>` when the deliverable has a fixed frame rate. The saved template and every fill keep that rate; the default still halves source rates above 40 fps. Choose it before authoring frame-based motion.

`--max-shot <seconds>` cuts longer shots into parts (for clips a generator makes): a long animation between its movements
(the parts of `ref/shots/NN.md`), any other shot into equal parts. `template save` refuses a
reference whose speech kind is unconfirmed (`popost video speech-kind confirm`, video-step-1-read.md): the beats follow the
kinds. Sung words and fragments are no beats; a beat a person said on camera is marked.

A fill has a `voice` only when the kinds include `narration`. Otherwise `template check` and `template fill` refuse
`"voice"`, `"say"` and `--speak` with the fix "leave the voice out"; `--voice-asked "<the user's words>"` lifts that
when the user asked for a narration, and `template fill` keeps the words in the project (`voice-asked.json`), so
later commands need no flag. With the files at hand they also refuse an on-camera line that no clip of the fill says.

## Slots and limits

A slot is one place a fill writes, named by its position:

- `shots[k]`: `seconds` (its length), `source` (what filled it in the reference: `footage`, `picture` or
  `colour`), `accepts` (the fills the shot takes, the closest to the source first; `scene` is last, in every shot's list), and
  `footage.seconds`: how much footage a clip must have from its `"in"` so that it does not run out.
- `captions.lines[i]`: the beat's `seconds`, `max` (characters, full-width `cjk` or `latin`), the reference's
  line as `example` with its length, `shown: false` for a beat that was only said (its line is spoken, not drawn),
  `speech: "on-camera"` for a beat a visible person said (its line is said by the person of a generated clip, whose
  request names the beat in `speech.lines`; the voice-over never reads it),
  `unsure` when the reader or the transcriber was not sure. `captions.box` is the caption band as
  `[x, y, width, height]` fractions of the canvas; `captions.capacity` was measured by laying out text in the band
  in Chrome.
- `card`: how many characters a card's title and each of its lines hold, and how many lines fit.
- With a voice, `popost video plan template --dry --voice <voice>` adds `budgets`: for each line, the most characters
  the voice can say in its beat. `template check` and `template fill` hold the lines to them with `--pace`.

## A fill

```json
{ "shots": [ { "scene": "scenes/hook.html", "slots": { "title": "..." } }, { "footage": "assets/page.mp4", "in": 0 } ],
  "captions": ["first line", "second line"],
  "voice": "<voice>" }
```

A shot is exactly one of:

| Form | Keys | Notes |
|---|---|---|
| scene | `scene`, `slots` | an HTML page in the project that draws the shot (`video-scenes.md`); a slot of an `<img>` takes a picture path relative to the scene file (`"../assets/logo.png"`) |
| footage | `footage`, `in`, `speed` (0.25 to 4), `audio` (false or -60 to 24 dB), `fit` (`cover` or `contain`), `ground`, `focus`, `resample`, `overlay`, `subject` | `in` is the first frame to show, counted in the clip's own frames (a generated clip is often 24 fps), never the video's; `"in": "continue"`: the shot before shows the same clip, and this one plays it on from where that one stopped; `audio`: the clip's own sound, below; `focus`, `resample`, `subject`: as in `video.json` (`video-project.md`, "Crop", "Subject" and "Frame rate of footage"; a block of shots playing one clip on takes the first `subject` of its shots); `overlay`: a scene drawn over the clip that follows it ([video-overlays.md](video-overlays.md)) |
| picture | `picture`, `zoom`, `fit`, `ground`, `focus`, `overlay`, `subject` | `zoom`: growth per second (0.04 is a slow push in), not a scale |
| color | `color` | neighbouring colour shots need clearly different colours |
| card | `card`: `title`, `lines`, `background`, `color` | a title and lines that enter one after another; 1 s or more |

The sound is mixed in layers, by itself, from times the program knows (no level is measured):

- A clip made with speech (its receipt, `<file>.speech.json`): at full level while it is shown; no line of the
  voice-over may be spoken over its lines (the checks refuse that).
- Every other clip (a footage shot, a `"video"` item): the sound it came with, at its own level; lowered by 18 dB
  while a line of the voice-over or a person of another clip speaks, with ramps of 0.2 s, and back up in the pauses.
  Without a voice and without speaking people it simply plays.
- `"sound"`: under everything; lowered the same way while anybody speaks, back up in the pauses, and faded out over
  the last second when the video cuts it off.

A clip cut over several shots in a row (a person who says two lines across a cut, one clip for a run of shots) is
the clip's first shot with its `"in"` and each next shot with `"in": "continue"`: fill computes the frame where the
shot before stopped, from that shot's final length, the video's and the clip's frame rates and the speed, so the
clip plays on without a jump. Never compute that frame yourself: a number written in the video's frames on a 24 fps
clip skips part of it, and words with it. Such a run is ONE segment of the project, named after its first shot
(`shot-05` holds shots 5 to 13): a single block of the timeline, cut where the clip itself cuts, with its sound in one
piece. The cuts between its shots were the reference's; a generated clip has cuts of its own, somewhere else. A
continued shot that carries `items` or `words` stays a segment of its own, and so does one that shows the clip another
way (`speed`, `audio`, `fit`, `ground`, `focus`, `resample`, `overlay`). `"keepCuts": true` in the fill makes every shot a segment again, for a video
that needs a transition or an effect at the reference's cut inside a clip. `"continue"` on the first shot, or after a shot of other footage, is refused.

A clip made with speech is heard whole. The shots in a row that show it with its sound last at least until its last
word ends, with a short tail of air: from the words `popost video speech-check` heard in it, else from the slots its
lines were asked for. When they are shorter, fill lengthens them in proportion and moves every later shot, caption
and line of the voice later; its notes name the shots, the clip and the seconds (say in the delivery notes that the
video is longer than the reference). `--keep-length` keeps a beat from getting shorter and does not stop this. The
captions of the lines a clip says are laid where the clip says them.

One take is played by every shot of its run (`video-performers.md`, "One take per run"), in a row or not, full frame
or in a window: name the same file in each, uncut, and leave `in` out. Fill gives each use the lines the reference
says in its shots (`"until"`, and `"from"` after a break), so no word is heard twice. Windows of one take in shots in a
row play it on from the frame the shot before stopped at (the track gets `"continues": true`; an item may say
`"in": "continue"` itself), and a shot no line ends in keeps its length while the take runs through it. An item with
`"show": false` is heard and not drawn: a shot that shows something else while the take's voice goes on. Never cut the
take into files yourself.

Without a voice-over, fill writes those lengths as lengths that follow speech (`"follow"`, `video-project.md`): the
reference's shot length was only the estimate the clip was asked for, and the accepted clip decides. In a run of
shots over one clip each segment ends after the last line the reference says in it (`"until"`), the next plays on
(`"in": "continue"`), and the last lasts to the clip's last word; a segment no line ends in keeps the reference's
length. A shot that a speaking window fills from its first frame to its last (an item with a `video`) lasts as long as
the window speaks. Its captions are placed by their beats. The build works these lengths out again from what the clips
are heard to say, so a clip measured or made again needs no new fill; the notes name each segment with its length in
the reference and now. Shots without speech keep the reference's rhythm. Refused, with the shot, the clip and the
seconds: a shot that starts the clip inside a word (write `"in": "continue"`, or an earlier `"in"`), a word before the
first frame a shot shows of it (an earlier `"in"`), and words two shots both play (`"continue"`). A later `"in"` that
skips silence before the first word is fine. A shot that shows a speaking clip without wanting it heard says
`"audio": false`.

`"audio"` on a shot overrides this for its clip: `0` or another number of dB fixes its level (no lowering under
speech), `false` mutes it. The sound plays at the clip's `speed`. Leave `"audio"` out unless a clip's sound is wrong
for the video: never mute a clip to be safe.

`"beds": [{ "footage": "assets/film.mp4", "shots": [1, 7] }]` lets the sound of one clip run on, in one piece, under
the shots cut from it (the first and the last shot, from 1): the shots under a bed do not sound themselves, so nothing
is heard twice, and shots outside it keep the rule above. `"in"` is the clip's frame the sound starts at (default: the
`"in"` of the first of those shots), `"audio"` its gain in dB. The bed plays at the clip's own speed while the shots
may be re-timed a little, so it suits music and ambience, not speech that must match lips.

`fit` decides what happens to a picture or footage whose proportions differ from the canvas's: `"cover"` (the default)
fills the shot and cuts off what lies outside it, text included; `"contain"` shows the whole file with bands of
`ground` (a colour, black by default) above and below or left and right. With the files at hand, `template check` and
`template fill` warn per shot when cover would cut more than a tenth of a file's width or height ("assets/page.png is
1280x800 in a 960x720 shot: cover cuts 8% off its left and its right"), naming the colour along the file's edges as a
ground that joins it, when a file is much smaller than the shot (it is blown up and looks soft), and when
`contain` leaves more than a tenth of the shot to a bare ground (design that shot instead: a scene with the file as a
`video` or `image` item of the shot, its `"items"`, `video-scenes.md`, "A screen inside a scene"). Better than any of them: material
made at the canvas's proportions. They also warn when one picture fills more than two shots or more than a third of the
video (a slide show), and name the capture director's zooms over it (`video-tools.md`, "Capture plans").

Any shot may also carry `"items"` (optional `span: [start, end]` uses fractions of the shot; `enter` and `exit` use native motions): clips (`"video"`) and pictures (`"image"`) drawn over it in a `box` of the canvas,
such as a screen recording in the phone a scene draws (`video-scenes.md`, "Footage inside a scene"), with the keys of
a track (`fit`, `focus`, `subject`, `radius`, `mask`, `moves`, `in`, `speed`, `audio`, and `resample` for a clip).
`moves` makes the item a window that changes place, size or outline during the shot (`video-project.md`, "A window
that moves"): where the reading says the footage itself shrinks, grows or travels into another window (TEMPLATE.md:
a `custom` change such as "the full-frame footage shrinks into a rounded rectangle that travels to the top right and
becomes a circular bubble"), fill the shot with the scene of the designed page and put the clip in its `items`, its
`box` where the window was in the shot before and one move to where this shot holds it (the shot's `main` box), over
the frames the reading gives the change. `template fill` does not write these items itself: the reading says in words
which window the footage came from, so the boxes are yours to set from the shots' layouts and `ref/transitions/NN.jpg`. Fill writes them
into `video.json` as tracks during the shot, so they survive every later fill and move with the shot in a re-flow.

A shot where the source laid words over the picture (a sticker word, a heading over a recording: its titles) has
places for them: `template.json` keeps each place's box, size and frames (not the words), `slots.json` lists them as
`shots[k].words[j]` with the source's words and about how many characters a line holds, and TEMPLATE.md names them
on the shot (`words "Step one" (8)`). `"words": ["..."]` gives the places new lines in order; each is drawn where the
source's was, at its size and on its frames, white with a dark outline (its colour is not measured), and `*marks*`
highlight a word as in captions. `""` leaves a place empty; more lines than places is refused, and fill names the places
a footage, picture or colour shot leaves without a line. A card or a scene draws its own text instead.

A row of words the source kept on screen through the video, side by side (the sections of the video, the current one
marked by a plate or a colour), is a bar laid on in the edit, not a watermark: REFERENCE.md and TEMPLATE.md name it,
with the word each shot marks. `"bar": ["...", "..."]` gives it new words from the left; each is drawn in its place
through the whole video, and the word a shot marks is drawn over it on a plate in a colour that stands out (the
source's colours are not measured). More words than the source's bar has is refused.

Other keys: `captions` (one line per beat; `""` for none), `voice` and `speed` (passed to the speaker), `say`
(`[{"text": "SaaS", "as": "sass"}]`: how a word is spoken), `captionColor`, `captionOutline`, `captionSpoken`
(`true`: light up the spoken word), `captionShow` (`"all"`: draw every line where it is said, also the lines of beats the source only said and of a source whose captions were not read; left out, only the lines the source showed), `captionReveal` (`"words"`: show each word when it is spoken; `"whole"`: every line whole at once; left out, the lines come on as the source's were measured to, below), `sound` (an
audio file for the whole video, relative to the project: the user's own file, taken in with `popost video music own`, or
generated music with its receipt; a file without such a record is refused. It starts with the video at its own level,
is lowered while anybody speaks (above), fades out over the last second when it is longer than the video and is not repeated when it is shorter), `beds`
(above), `note`. File paths are relative to the project. Lists are
matched by position; no times, no frames except `in`. The captions look as the reference's did when `describe` could
measure it: the colour that fills its letters (inside the outline, not the outline) on its plate (colour, opacity,
padding, corners), with its outline, or plain; a part it was not sure of has no colour in `text.json` and gets the
default; otherwise white with a dark outline. `captionColor` and `captionOutline` override that. Words wrapped in
asterisks, `"Save *50%* today"`, are drawn in the highlight colour: the reference's, when it filled a word or two of
its lines with another colour (`TEMPLATE.md` says so), else a yellow that stands out from the letters; the asterisks
are neither drawn nor spoken.

What is measured of the source's caption letters, and what follows from it:

- **Colour, outline, shadow, weight.** The fill colour is the core of the strokes, also on small or soft letters
  (30 to 45 pixels tall, where most of a stroke is edge and the commonest colour is a grey); an outline is found also
  when it has the colour of a dark picture; a shadow under an outline is read where a line sits over a light picture
  (`captionLook.shadow`: its offset `x`, `y` and softness `blur`, shares of the font size) and the captions of a fill
  cast the same shadow, else the outline's soft default; strokes are `heavy` or `regular`, and the captions of a fill
  are drawn in that weight.
- **How a line comes on.** `captionLook.reveal` is `whole`, `words` or `chars`, from the frames around the start of
  several lines. A fill follows it: whole lines stay whole; a source that built its lines up gets `captionReveal:
  "words"` by default when there is a voice. Do not add `"captionReveal": "words"` to a source measured `whole`
  unless the user asked: `template check` warns.
- **How many lines have a highlight.** `captionLook.highlight.share` is the share of the measured lines with a word or
  two in the highlight colour; `TEMPLATE.md` says it as "about 1 line in 4" with the number of your lines to mark.
  Mark that many: `template check` warns when the fill marks fewer than half of that share, or more than double, and
  says how many lines to mark or unmark. A warning of this kind is to be fixed, not noted.

## Commands

```bash
popost video template show template                                   # TEMPLATE.md and the slots
popost video template check template --fill fill.json [--assets project] [--pace P [--fit-tempo T]] [--voice-asked "<words>"]   # problems, each with a fix
popost video template fill template --fill fill.json --out project [--speak [--fit-tempo T] [--keep-length]] [--pace P] [--voice-asked "<words>"]
```

`template check` looks at the files only with `--assets` (the directory the fill's paths are relative to), the
pictures a fill gives a scene's picture places included (those paths are relative to the scene file). When that
directory is the project, it also holds `video.json` to the template: a caption track whose text a hand edit made much
smaller or larger than the reference's captions is a warning with both sizes in pixels. `template
fill` checks the fill, then writes `video.json`, `reference.measure.json` and `reference.facts.json` (the record the checks
compare the project with, `video-project.md`) into `--out`; it reads the fill's files
from `--out` itself (or copies them in from `--assets`) and never changes the files you put there, so it can run
again and again. `--speak` speaks the lines of the narration beats (a line a person says on camera is left to its clip). A speaker
that times its words (popost.ai) reads consecutive lines in one call, a take, and the picture follows the voice: each
beat lasts from its line's first word to the next line's and each shot moves with the beat it falls in. A take stays
continuous unless `--keep-pauses` preserves a long silent reference hold or `--keep-length` holds a beat.
Another speaker (`POPOST_TTS_CMD`)
says each line on its own and every beat is re-flowed to its line, the pauses between beats kept. `--keep-length`
keeps a beat at least as long as in the reference (a take is cut where the reference waits longer than the voice,
in a pause the speaker really left, and only after a line that ends a clause). End a caption line with its
punctuation where the voice may pause; a line without any, in a narration that punctuates its lines, is a line break
of the picture inside a phrase ("打开一个" / "新对话。"): the voice reads on over it and its beat follows the voice. A reading in takes that is longer than the reference is sped up as a whole, one tempo for every take and the
pitch kept, until the video is as long as the reference: at most 1.25 times, or at most `--fit-tempo T` when it is given, higher or
lower (1 to 1.5; `--fit-tempo 1` never). `"narration"` in the fill gives what the voice reads apart from the caption
lines: whole sentences, the same words in order (`video-step-6-voice.md`). A line said on its own is sped up when it would run over its beat, at most T times (1.12
is hardly heard); only the rest re-flows, and a note says what was done. With `--pace P`, `--fit-tempo T` lets each line hold T times as many characters. A line far shorter than
the reference's text of its beat is a warning: it is usually a cut that no longer says anything whole. A refused fill
prints `problems` and `repair` (the same list as one message).

## The example

`<skill>/references/video-examples/template-demo/` is a template saved from a synthetic reference (4 shots, 5 beats,
360x640) with a fill of colours, a card and English captions. To see the whole round:

```bash
popost video template show <skill>/references/video-examples/template-demo
popost video template fill <skill>/references/video-examples/template-demo --fill <skill>/references/video-examples/template-demo/fill.json --out demo
popost video render demo --out demo.mp4
```

A spoken fill keeps each take continuous by default. Add `--keep-pauses` to retain long silent source holds, or `--keep-length` to keep each beat at least its reference length. The latter is a minimum, not an exact-duration guarantee when new speech runs longer; shorten the script or use an authorized tempo fit rather than hand-editing frame counts. A strict spoken fill writes `replication.timing.json`; use `replication timeline` to refresh target event bindings.
