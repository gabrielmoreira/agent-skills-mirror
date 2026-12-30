# Step 4. Write the lines and the fill

Step 4 of [making a video](video.md), whose rules for every step hold here; before it: [step 3, Collect the new content](video-step-3-content.md); after it: [step 5, Write the scenes](video-step-5-scenes.md).

For AI-generated footage, write the script into native `speech.lines` in the material requests, including `offscreen: true` for product-shot narration and one shared speaker id. Follow [video-sound.md](video-sound.md#native-narration-over-product-shots). Once the lines name the speakers, every speaker of more than one clip gets one voice before any clip is made: the user's, else one designed for the character with `popost video voice design` ([one voice per character](video-sound.md#one-voice-per-character-the-voice-sample)). Plan without `--voice`; fill without `--speak` and omit `fill.voice`. The separate voice and pace-calibration examples below apply only to non-AI-video work. A narration reference does not select TTS. In a mixed video whose clips speak, the narration of the other spans speaks with the clips' voice, which is made from the clips later: plan without `--voice` and write `"voice": "speaker:<id>"` (the clips' speaker) in the fill ([one voice for clips and narration](video-sound.md#one-voice-for-clips-and-narration)).

Write the request in your own words into `brief.txt`: the topic, the audience, the language, what must be said.

```bash
popost video plan template --brief brief.txt --assets project --dry --voice <voice> --fit-tempo 1.12
```

`<voice>`: `popost:default-male`, `popost:default-female` or `popost:VOICE_ID` from the live platform catalog (`video-performers.md`), or a name a speaker of the user's own understands. With a `popost:` voice, `plan` speaks a sentence to time it, paid like all speech: add `--confirm --max-credits <left>` (`--dry` does not make it free; once timed, the pace is kept and not paid again). It prints `answer`
(how many shots and captions, and the voice to name), `budgets` (`pace`: the voice's characters a second; per line,
the most characters that can be said in its beat, the voice sped up at most 1.12 times), `rules`, `forms` and
`materials`; `messages` repeats them. Write `fill.json`:

```json
{ "shots": [{ "scene": "scenes/shot-01.html", "slots": { "title": "Why fast pages win" } },
            { "footage": "assets/page-01.mp4", "in": 0 },
            { "scene": "scenes/shot-03.html" }],
  "captions": ["Three habits of fast websites", "Habit one: measure before you fix", "Follow for habit two"],
  "voice": "<voice>" }
```

- `shots`: exactly one entry per shot, in the template's order. A designed picture is a `scene` (written in step 5;
  every shot takes one). `footage` and `picture` name files of `materials`; `"in"` is the clip's first frame to
  show, counted in the clip's own frames, never the video's (0 when unsure); a shot that goes on with the clip of
  the shot before writes `"in": "continue"`. Also possible: `{"color": "#101014"}`, `{"card": {"title": "...", "lines": ["..."]}}`.
  A file whose proportions differ from the canvas is cropped to fill the shot (`"fit": "cover"`, the default);
  `"fit": "contain"` shows it whole on a `"ground"` colour; `template fill` warns when cover would cut more than a tenth.
- Every shot shows what its line says. When no file you have shows it, make the shot a `scene` (a still of the
  product with a label or a box on the thing named, the steps as a row of words with arrows, a number set large);
  never fill a shot with material about something else, and never leave a clip of other proportions alone on an
  empty ground: show it inside a designed shot, a scene with the clip in a box over it, written as the shot's
  `"items"` in fill.json (`video-scenes.md`, "A screen inside a scene", the part "Footage inside a scene"); fill keeps
  them through every later fill and re-flow.
- Words the reference laid over a shot (TEMPLATE.md: `words "..."` on the shot) are `"words": ["..."]` on that shot,
  a line per place in order, drawn where the reference's were; re-make them with the new video's words. A bar of
  words through the video (the sections, the current one marked) is design text, not a watermark: give it the new
  video's sections with `"bar": [...]`, or draw it in each scene.
- `captions`: exactly one line per beat, in order, in the language of the brief, together one short script about
  the topic. Keep each line within its budget, or near the length of the reference's line: a longer line makes the
  video longer. `""` leaves a beat empty; with 0 beats, leave `captions` out. Every line says something whole: when a
  budget is short, move words to the neighbouring beat or split one sentence over two beats; never cut a line to a
  fragment (`template check` warns when a line is far shorter than the reference's text of its beat). When the reading says some caption words are drawn differently, mark the words your line stresses, `*like this*`, as the reference does; `template check` and `video check` warn when no line marks one. Take the
  reference's way of speaking, never its promises: a call to action the new video's owner cannot keep ("comment X
  and I send you …", a giveaway, a link or account that does not exist) becomes one they can (follow, visit the real
  address from the sources), and a figure the reference gave about itself is never said about the new subject.
- Each beat keeps its job (a hook, a proof, a demo, a call to action), and its content is the new subject's strongest
  material for that job, from the request first and the sources second. A kind of fact that is weak or absent for the
  new subject (a count, a ranking, a price) is not copied in a weaker form: say what the request stresses instead.
  The shot's mark (a box, a circle, a zoom, a pointer: `emphasis` in `ref/elements.json`) keeps its kind and look and
  goes on what the new line says, that strongest point, never on the new subject's version of the reference's fact.
- `voice`: the same `<voice>`, as `answer` and `rules` say: `template fill --speak` reads it from the fill. No times, no
  frame numbers except `in`, no other keys.
- The voice follows the speech kind (step 1; TEMPLATE.md repeats it):
  - `narration`: a voice-over. Its beats' lines are spoken by `--speak`.
  - `on-camera`: the line of such a beat (TEMPLATE.md: "on camera") is the line the person says in the clip of that
    shot; write the same words in `captions[i]` and in the clip's `speech.lines`. The voice-over never reads it, and
    it is drawn as a caption when its beat is a shown one. Fill the shot with that clip from `"in": 0`, and each
    next shot its lines run over with the same clip and `"in": "continue"`; fill makes those shots last until its
    last word (`video-templates.md`, "A fill").
  - `sung`, `fragments`, `none`, `unknown`: no voice. Leave out `--voice`, `"voice"`, `"say"`, `--speak`,
    `--keep-length`, `--fit-tempo` and `--pace` here and in step 6; the caption lines are still drawn. For `unknown`,
    write into the delivery notes that the speech was not transcribed and the video therefore has no voice-over.
  A reference without narration gets a voice-over only when the user asked for one: pass their own words with
  `--voice-asked "<their words>"` to `plan`, `template check` and the first `template fill` (the project then keeps
  them), and name them in the delivery notes. The checks refuse a voice nobody asked for.
- Sound is mixed in layers, by itself (`video-sound.md`, rules R1 to R5). A clip in which a person speaks is heard at
  full level and nothing speaks over it. Every other clip keeps the sound it came with, lowered by 18 dB while a line
  of the voice-over is spoken and back up in the pauses; a silent clip is not heard. A `"sound"` lies under
  everything, lowered the same way while anybody speaks, gives way altogether under a clip with music of its own, and
  fades out at the end when it is longer than the video (shorter, it is not repeated). A shot's `"audio"` overrides
  this for its clip: a number fixes its level, `false` mutes it (`video-templates.md`).
- `"sound"` is a file the user gave, taken in with `popost video music own --file <their file> --out
  project/assets/<name> --given "<their words that gave it>"`, or the music `popost video music make` made under the
  agreed plan. Nothing else: never put a narration together with other
  tools (`voice speak` lines mixed with ffmpeg) and name it as `"sound"`, never write a voice or music track into
  `video.json` by hand, never take the music or the voice out of the reference, never make up a tone to fill silence, and never mute
  a clip to be safe. The checks refuse a sound without a record of where it came from. A quiet video is not a fault to
  repair; the user adds music when they post, or in an editor.
- Sound effects (a whoosh on a transition, a pop as a card lands, keys under typed text) follow the reading too: only
  where it says the reference has them (the sound analysis, `sfx`: `yes`), or where the user asked. They come from the
  Skill's free catalogue and are placed in step 6 by `popost video sfx place` ([video-sfx.md](video-sfx.md)).

For strict replications, the confirmed speech kinds also populate `replication.json`: distinguish narration, on-camera dialogue, music/vocals, effects and ambience. A skipped ASR result or a song lyric does not request a narrator. Record every actual audio route and file hash in `replication.audio.json`; the strict final review checks these against the resolved timeline. Explicitly authorized reference-music preservation uses the verified source-audio workflow in [video-replication.md](video-replication.md), rather than an invented uploaded-file provenance.

```bash
popost video template check template --fill fill.json --pace <budgets.pace> --fit-tempo 1.12
```

Done when: `"ok": true` (its note that the files were not looked at is expected: `template fill` does it in step 5).
