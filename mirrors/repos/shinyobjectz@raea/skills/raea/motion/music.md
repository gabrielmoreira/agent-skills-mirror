# Music and sound: a bed from raea gen, a game's sounds on Tone.js (raea/tone)

## Music: one bed, from raea gen

Whether a piece has music is its brief's call, or its method's (a method that says every cut has music means every
cut). Decide what each stretch is heard as first: silence, the scene's own sound, effects, a voice, the bed.

- The music is one instrumental bed for the piece: `raea gen music "warm, playful light acoustic groove, no vocals"
  --seconds 40 -o media/music` (`motion/gen`: quote it with `--plan` first). On raea cloud, the `generate` tool makes
  the same bed. Name the feel the brief asks for, and say "instrumental, no vocals".
- Lay it under the whole cut: `<Audio src={staticFile("music/bed.mp3")} bus="music" gainDb={-10} fadeIn={0.3}
  fadeOut={1} />`, with the voices on `bus="voice"`. raea's mix brings every line of dialogue to one level, and
  `raea check` says when the bed is lost under the voice or fights it, with the gainDb that fixes it; change the level
  only on what it says. A footage cut made with `components/Cut.tsx` takes the bed as its `bed` prop and lays it so.
- One bed a piece. A second track, a sting or a riser made to fix the first is a second way to make music: make the bed
  again with a better prompt instead.
- No way to make one here (no `generate` tool, and `raea gen music` refused for a key): the piece has no music. Say so
  in your report, with the refusal. Never write a bed yourself (a synth in Python or Tone.js, notes by hand): it's the
  second way to make music this guide rules out.

## A game's sounds and the buses: Tone.js on raea

- Write a game's sounds in Tone.js, as its docs write them: `import * as Tone from "raea/tone"`, then
  instruments, effects, `connect`/`toDestination`/`chain`, `triggerAttackRelease`, and the Transport with `Loop`,
  `Part`, `Sequence` and `Pattern`. What you know of Tone works; the differences are below.
- Fill an instrument for a game's one-shots with a `Tone.Sampler` (a kit is `Tone.Players`): SAO's takes
  (`Tone.sao("a bright arcade coin chime, short", { seconds: 1 })`), a recorded pack (`raea make sounds get
  vcsl/marimba` copies its notes into `media/sounds/` and prints the Sampler), or Tone's own synths (`MembraneSynth`
  for a thump, `MetalSynth` for a clank, `NoiseSynth` for a whoosh). These are effects, not a score: a game's music is
  a bed from `raea gen music`, as above.
- Make sound effects and foley with SAO or a recorded pack: `Tone.sao("a bright arcade coin chime, short", { seconds:
  1 })` in a Sampler or Player, or `sao(...)` in an `<Audio>`, built in layers (`motion/sound`). Narration over the
  picture is `<Speech>` from `raea/speech` (Pocket TTS, local; `motion/sound`).
- Build the graph at the top level of the file: every instrument, effect and channel, and how they connect. The graph
  is the one the composition has when its first frame renders. Schedule notes with the Transport (or with explicit
  times). Never trigger notes from inside a component's render: a game's one-shots go through `<Tone.Sfx>`.
- Set the tempo before building any Part: a Part reads its times at the tempo when it's made.
- Time 0 is the composition's first frame. `Tone.now()` is 0 at the top level and the event's time inside a callback,
  so `Tone.getTransport().start()` at the top level starts the music at frame 0. Every note lands on its own sample,
  so a render and a play are the same.
- Route through the buses: `Tone.buses.music`, `.sfx`, `.voice`, `.ambience`, `.ui`. Connect Tone nodes to them, and
  give `<Audio>` and `<Video>` a `bus="voice"` (or another bus) prop. Each bus is a Tone `Channel`: `volume`, `pan`,
  `mute`, `solo`, `send`/`receive`.
- Duck the music under the voice with `Tone.buses.music.duck(Tone.buses.voice, { amount: -12 })`; do the same for
  ambience. Start at -10 to -14 dB, 40 ms attack and 300 to 400 ms release; under a sparse cue, where pumping shows,
  -6 to -8 dB, 80 ms and about 0.9 s. Then listen.
- Keep one `<Mix lufs={-14} ceiling={-1.5} />` per composition. The master measures the whole core, Tone included.
- In a game, fire a one-shot on the exact frame something happens: `<Tone.Sfx when={...} play={(t) => ...} />` with
  `when` true on that frame only (a frame from `useGameEvents`, or a machine's transition). Give one-shots
  `Tone.vary(instrument, { pitch: 0.3, volume: 2 })` so repeats don't sound copied (the variation is seeded by the
  frame, so a replay is the same). Cap their voices with `maxPolyphony` (the oldest is stolen, faded in 5 ms).
- To hear a sound before writing it in, `raea make sao "PROMPT" --seconds 1 --dir EDIT_DIR -o EDIT_DIR/media/sfx/try.wav`
  makes it now and keeps it in the edit's asset store (`--dir` is the edit's folder; without it, the folder you run it
  from), so the edit's own call with the same words and settings then plays what was made instead of making it again. Another `--seed` makes
  another take; play a seed's file by its path (`staticFile("sfx/try.wav")`), since `sao()` in the edit has no seed.
- When SAO isn't installed yet, `raea setup-audio` installs it (`motion/sources` says what it fetches
  and what to do when it fails).

## Why

Tone code here builds an edit's graph and an event list instead of driving Web Audio. The Transport's callbacks run in
time order as frames need them, and the one mixer core plays each event on its own sample. That makes a render
and a play of the same frames identical, and the same holds after a seek. A node made later than the first frame
rebuilds the graph (a pause in the sound), and a note triggered while rendering would fire again on every re-render.
So the graph goes at the top level, and in-game sounds go through `<Sfx>`.

Generated sources are made once per their inputs (the prompt, the length, the seed), cached in the object's
`assets/`, and played like any file. SAO runs on this computer and installs itself the first time it's used
(`raea setup-audio` does it ahead of time).

Policy, the same everywhere raea runs (this guide, the raea skill, raea cloud's boxes and the desktop): a piece's music
is one instrumental bed from `raea gen music` (raea cloud's `generate` tool is the same model); effects and foley are
SAO or recorded packs (`motion/sources`); narration is Pocket TTS (`<Speech>`). Never music written note by note, a
held pad or drone, a voice or lyrics in the bed, or a second track to fix the first. (`lyria()` is retired: an older
edit keeps the take it made, and a new one is refused.)

## Common mistakes

- `synth.triggerAttackRelease(...)` in a component body. It fires on every render; use `<Tone.Sfx>`.
- `<Tone.Sfx when={g.coinTaken}>` on a flag the state holds for many frames: it fires on every one. Give it the
  frames the event happens on (`useGameEvents`).
- `new Tone.Synth()` inside a component. Make instruments at the top level.
- A `https://` URL for a Sampler or a Player. Sources are media files or generated assets, and the render has no
  network: `raea make sounds get` puts a library's files in `media/` first.
- A sample library's licence ignored. CC-BY ones (FluidR3, Salamander, tonejs-instruments) need their credit where
  the piece is shown; `LICENCE.txt` beside the files has the line. VCSL is CC0.
- `part.loop = true` after `part.start()`: the Part plays once. Set `loop` and `loopEnd` first.
- `Tone.Draw.schedule` for visuals. There's no draw loop: read the frame (`useCurrentFrame`) and the same times.
- An LFO on an instrument's parameter (a synth's `detune`, a Sampler's `volume`): it does nothing yet. On an effect's
  or a `Gain`'s, `Volume`'s or `Channel`'s it works, as in Tone (`new Tone.LFO("4n", 400, 4000).start()
  .connect(filter.frequency)`).
- A Sequence or Loop with no `Tone.getTransport().start()`. Nothing plays until the Transport starts, as in Tone.
- A score written in Tone.js, TokenSynth or `raea/music` for a piece. Its music is a `raea gen music` bed.

## Example: a game's sound

```tsx
import { AbsoluteFill, Audio, Composition, Mix, Sequence, registerRoot, staticFile, useCurrentFrame, useGameEvents } from "raea";
import * as Tone from "raea/tone";

// the game: its state and step (motion/games); only what the sound reads is shown
type State = { hits: number; coinTaken: boolean };
const INITIAL: State = { hits: 0, coinTaken: false };
const fold = (s: State): State => s;

Tone.buses.music.duck(Tone.buses.voice, { amount: -12 });
const thump = Tone.vary(new Tone.MembraneSynth({ octaves: 4, maxPolyphony: 4, poly: true }), { pitch: 0.5, volume: 2 }).connect(Tone.buses.sfx);
const coin = new Tone.Sampler({ urls: { C5: Tone.sao("a bright arcade coin chime, short", { seconds: 1 }) } }).connect(Tone.buses.sfx);
Tone.getTransport().start();

function Game() {
  const frame = useCurrentFrame();
  const hits = useGameEvents(INITIAL, fold, (b, a) => a.hits > b.hits);
  const coins = useGameEvents(INITIAL, fold, (b, a) => a.coinTaken && !b.coinTaken);
  return (
    <AbsoluteFill>
      <Mix lufs={-14} ceiling={-1.5} />
      {/* ...the game's picture... */}
      <Tone.Sfx when={hits.includes(frame)} play={(t) => thump.triggerAttackRelease("C2", "8n", t)} />
      <Tone.Sfx when={coins.includes(frame)} play={(t) => coin.triggerAttackRelease("C5", "8n", t)} />
      {/* the game's music: a bed from `raea gen music "a playful marimba loop, 112 bpm, no voice" --seconds 30 -o public/music` */}
      <Audio src={staticFile("music/bed.mp3")} bus="music" gainDb={-10} fadeIn={0.3} />
      <Sequence from={90} durationInFrames={150} layout="none">
        <Audio src={staticFile("voice.wav")} bus="voice" />
      </Sequence>
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="game" component={Game} width={1920} height={1080} fps={60} durationInFrames={600} />);
```

`raea/music` (notes on named Tone presets, and MIDI files read and written: `parseMidi`, `toMidi`) is for tests of
the sound layer, never a piece's music.
