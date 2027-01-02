# Sound and music in Render Anything

Work from the moment, the listener and the intention. A quiet room, one offscreen movement or a deliberate gap can carry a scene. Suggestions from the engine are editable starting points. Keep going if a label, a cue or a choice of material seems wrong. Use an authored time, another take, an original part, an imported file or silence.

- `raea help score` gives a working eight-bar scene. `raea help sound` shows moving wheels, a tear, cloth and a passing siren, including a game. Save either as a `.tsx` file.
- `raea audio score.tsx --out session --stems` prints a mix, the score, MIDI, a timing and level report, and isolated parts. `raea render score.tsx film.mp4` and `raea page score.tsx page` use the same track. A standalone `.ts` file can export the track as its default. A JSON score also works.
- `raea foley --list` lists 229 named effects drawing on 674 cuts. The optional recorded instrument kit has 52 keyboard and plucked or struck notes, 32 string notes and 31 percussion hits. MIDI stores instructions for another player. It does not contain these recordings.

In a browser preview, Play waits at the starting frame while the mix loads. Seek freely or mute for an immediate visual pass. [The guide](https://renderanything.ai/docs/audio#libraries) includes an editable sample library and custom decoder.

## Start a track or extend the kit

```ts
import { sampleBank, scoreMusic } from "raea/audio";
import { kit } from "raea/audio/kit";
import knock from "./knock.wav";

const play = sampleBank({ knock }, kit);
export const track = scoreMusic({
  bpm: 120, seconds: 4,
  parts: [
    { id: "knock", phrases: [{ at: 0, every: 2, repeat: 4,
      notes: [{ at: 0, velocity: 0.65 }] }] },
    { id: "felt", phrases: [{ at: 0,
      notes: [{ at: 0.5, key: 57, length: 2 }, { at: 3, key: 64, length: 3 }] }] }
  ]
}, play);
```

Mount `<music src={track} />` for a bed that ducks under voices, or `<sound src={track} />` for an independent layer. Use `voice` on speech. Either tag accepts a file. In a scene, a named export `track` lets the audio command print it separately.

- The normal clock is quarter-note beats. Use `clock: "seconds"` on a part for picture time. Score duration, markers and performance shifts are always seconds. Give a part a unique id, set `voice` on a part or note to override the id, and use `drums: true` for MIDI channel 10. A MIDI `program` is zero-based. Choose a voice separately for playback.
- `scoreMusic(score)` plays Tone.js synths and percussion. Try `keys`, `sub`, `bass`, `lead`, `pad` or `pluck`. Pass `kit` for recorded `felt`, `pluck`, `glass`, `tick`, `bow`, `cello`, `solo`, `pizzicato`, `kick`, `snare`, `hat`, `open`, `ride` and more. Skip the kit import to leave its recordings out of a page.
- `raea audio score.json --library ./props` and `raea foley --library ./props` read the same files and JSON maps. Give a pitched entry a `root` MIDI key. `track.withSamples({ knock })` changes the player while retaining the performance.
- Add as many named recordings as useful. `sampleBank({ reed: [{ src: low, root: 48 }, { src: high, root: 60 }] }, kit)` chooses a nearby pitch. Add `velocity` layers, duplicate zones for rotating takes or `region` from a sample report to play around the measured accent. Replace one name or pass another bank as fallback. A source can also supply PCM. For another format, `import file from "./reed.raw?audio"` and use `src: async () => decode(await sampleBytes(file))` with your decoder and `sampleBytes` from `raea/audio`.
- A custom instrument gets `(Tone, out, notes, part)`. Connect to `out` and use the performed `hit` and `length` in seconds. `music(seconds, Tone => …)` is also available for an entirely custom graph.
- Develop a phrase across sections. Let a bass or drum answer it, change note lengths and dynamics, thin a section out or leave a tail. A take function can return `shift`, `strength`, `gate` and `color`. Keep the anchors that need to feel locked. Use `beats(file)` for estimated beat and bar times of an existing recording.
- Automate a part, shared bus or `master` with a score `mix` lane such as `{ target: "Room", effect: "reverb", points: [[0, 0.08], [8, 0.4]] }`. Also try `lowpass`, `highpass`, `drive`, `echo`, `gate`, `width` and `dip`. Give the part a matching `bus` for a shared send. A custom insert can supply a new effect. Use `--lufs=-16` for a chosen target or omit it to keep dynamics with a peak ceiling. Check loudness in context. A meter measures levels, not whether a part belongs.

## Work from motion or a recording

```sh
raea cues shot.mp4 --json
raea foley --on shot.mp4 --note "basketball bounces on wood" --set avoid=squeak --takes 3 --stems --out court
raea foley --replay court/foley.json --take 2 --out edit
raea sample interview.mov --at 0:14.5 --seconds 2 --out phrase
```

- `cues` suggests visible changes or audible attacks. Give `foley` open direction about the object, action, material, room and intent. `--at 0:02.5` pins a time. `--with sound.wav` compares a reference. `--layer "0.8s Key press"` adds a separate voice. Shape weight, force, pan or distance with `--set`. A bed can come and go. `--set scene=solo` isolates the main sound. StoryDB or a plan can contribute context through `--story story.db --work ID` or `--story plan.json`.
- Add recordings with `--library ./props`. Repeat for multiple folders, files or JSON maps. A `library.json` in a folder can say `{"Lever":{"files":["a.wav","b.flac"],"tags":["metal","lever"],"action":"press","credit":"Studio recordings"}}`. Paths are relative to that file. Browse with `--list`, choose `--set sound=Lever`, and pass the same libraries on replay. Keep the project's source credits with the result, including the generated `CREDITS.txt` for the bundled effects.
- `foley` can compare supplied files on their own. `--seen` opts into fetching a label model. A familiar label can hide a different event. Try listening to the take in the scene, comparing attacks, or adjusting the plan in `listen.html`. `sample` keeps the raw excerpt and a lightly cleaned voice version. Use recordings you have permission to use.
- Times in `cues` and sample regions are 48 kHz sample positions. `<sound src={hit} align={{ at: event.at, accent: take.accent }} />` aligns the recorded attack relative to mounting. A generated full-shot track already shares the picture origin.
- For a continuous interaction, keep one source mounted. `<sound src={foley("cloth")} drive={{ motion: speed(), pressure: grip() }} space={{ pan: x(), distance: metres() }} />` follows an evolving gesture. Try `roll` or `tear` and monotonic `progress` for irreversible movement. `--texture`, `--material`, `--fragments` and `--contacts` on a recording suggest recipes. Recorded fragments embed portions of the source.
