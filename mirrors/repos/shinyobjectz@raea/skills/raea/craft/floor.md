# The floor

Read this right before you edit a composition, every time, even for a one-line change. The floor isn't a style. It
lists what breaks a piece, plus the habits that have already been corrected once. Each line here came from a real
note on real work. When the person's taste file (`~/.raea/taste/`) says otherwise, the taste file wins.

Work through it on one render, not one line at a time. Pull stills at the moments that matter, look at them together,
fix everything they show, then render and look again.

## Verify

`raea check` holds what can be measured: text clipped, cramped, too small, low in contrast or under a platform's
buttons, flashing, frozen stretches, reading time and loudness. A render runs it at its end. `<Region>` and
`<Captions>` place text inside the platforms' safe zones (`motion/placement` lists them). Before you say a piece is
done, these it can't measure are true of the last render, not of the code:

- **Cues land on their words.** A cut, a move or a caption tied to speech starts on the word, timed from the
  transcript's word times. Never place one by eye or at a fixed tempo.
- **Every name the voice says is on screen when it says it.** If the narration says "the brief", the brief is visible.
- **Text placed with intent.** The safe areas say only where text can't go. Where it should go is a design choice.
- **The voice is clear over everything.** Changing the loudness target needs the person's say-so.
- **Names are spelled right.** People, products and places are spelled as the brief has them, never as the
  transcript heard them.
- **A note got its move.** Before any edit for a note, you picked the move it asks for (`raea guide router` lists
  them) and read that move's guide (`raea guide layout`, `raea guide quieter`, ...).
- **The last version is still there.** Each version renders to a new file beside the old (`card-v2.mp4` next to
  `card.mp4`), never over it, and in the app it's posted naming the item it `replaces`.

## Refuse

Each of these was corrected once. Don't make the same mistake twice. One is allowed only when the brief or the
direction asks for it by name, and the direction then says why in a line.

- **Close-ups with no reason.** A cut to a detail has to answer something the viewer just wondered about.
- **Wide, empty shots.** Frame close or medium on a subject: a person, a product, the thing that's happening.
- **Labels written into the 3D.** Words that name or point at a part are a `Label`: page type over the scene, sized in
  pixels of the frame, placed through the shot's camera. Words in the world are only what's really there (a sign, a page in a book), and `raea render` fails on
  any it can't read: too small, turned past 50°, behind a part or never fully revealed (`bevy` rule 9). A part a
  `Label` names is what the shot is about, so it fails when the frame's edge cuts that part (`subject-cut`).
- **A 3D film rendered a shot at a time.** Render the film whole. A frame looks the same however it's reached, and
  `raea render` renders a sample of a film's frames again alone and fails on one that differs (`frame-pure`). A shot a
  process works round an engine fault; when one shows, report it with `raea bug` instead of building round it.
- **Cameras that ease from A to B and stop.** A camera keeps moving at the start and end of a shot, so cuts join
  motion to motion. Stop only when following a subject that stops.
- **Cutting to a constant tempo.** Cut to the song's map (its beats, downbeats, builds and drops), never to a BPM
  times a bar count.
- **Effects stacked until the work blurs.** Bloom, grain, blur, glow and lens tricks that soften or de-rez what the
  piece is about. One effect, used where it means something.
- **Glow on everything.** Light is a cue: it pulses where the eye should go and nowhere else.
- **Drawn highlights where a cursor should act.** In a walkthrough, a real cursor moves and clicks; outlines and
  boxes don't stand in for it.
- **A tour of features.** Follow one project through one loop. A list of capabilities isn't a story.
- **A random script.** Plan it first (who it's for, the one belief, then a storyboard) instead of writing lines
  for whatever is on screen.
- **Template captions.** White bold text with one yellow word, an emoji pop, a zoom on every sentence, a whoosh on
  every entrance.
- **The same move everywhere.** One entrance, one zoom or one sound on every beat makes every beat weaker.
- **Music by default.** A bed under every second, or a held pad and drone standing in for a score. Decide what each
  scene is heard as, and compose what it needs (`motion/music`).
- **Copy that sounds like an ad.** Buzzwords, "Not X. Y." cadences, aphorisms, a label above every headline.

## Never

No reason makes these right:

- **Invented facts.** No number, result, price, quote, customer or comparison that the brief, the person or the
  footage didn't give you. If the piece needs proof you don't have, make it without the proof and say what would help.
- **Generated images or video.** Pictures come from real footage, stock in the project's media, or are built:
  components, drawn shapes, 3D. Generated sound is allowed: the music bed from `raea gen music`, SAO foley and
  Pocket TTS narration.
- **Redrawn logos.** Use the real files.
- **Calling it done without looking.** A render nobody looked at isn't finished.
