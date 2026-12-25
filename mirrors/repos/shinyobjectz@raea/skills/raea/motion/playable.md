# Playable ads: raea/playable and `raea playable`

A playable ad is a short game served in place of a video ad inside other apps (AppLovin, Unity, Google, Meta,
Moloco, Mintegral, TikTok, Liftoff). It ends on a card that opens the store. In raea it is a game written the usual
way (`games`), and the same file is both ads: `raea render` makes the video ad, because nobody touches it and it plays
itself, and `raea playable` makes the playable for each network.

## The shape

- **It plays itself until the first touch.** Before anyone touches it, the step plays (a hand, a ghost finger, the
  computer making the best move each second). The first touch hands control over, and the hand goes. This is also
  what the video ad shows.
- **The move is clear in two seconds.** One gesture: drag, tap a group, swipe a lane. Show it with the hand, not
  words. A line of instructions is the rut.
- **A fail moment comes early.** Somewhere between 10 and 30 seconds the player nearly wins or just loses ("So
  close!", a tower one short). That is what sends people to the store.
- **The card comes within 30 to 60 seconds.** End on `<EndCard>` when the game is over, won or lost, and never later
  than the composition's last frame (the host shows its own card there).
- **Both orientations.** Register a portrait composition (1080x1920) and a landscape one (1920x1080) from the same
  game. The host plays the one nearest the screen's shape; with one only, the other is letterboxed. Unity, AppLovin,
  Moloco and Mintegral want both.
- **Words stay big.** A phone shows the composition scaled down: titles at 80 px and more, nothing under 36 px at
  1080 wide.

## The store

```tsx
import { EndCard, InstallButton, install } from "raea/playable";

<EndCard show={g.over !== ""} title={g.over === "won" ? "Wall cleared!" : "So close!"} subtitle="Can you clear the wall?" cta="Try again" />
```

- `<EndCard show>` covers the game, and a tap anywhere on it opens the store (`end()` is called when it first shows).
  `title`, `subtitle`, `icon` (an imported picture), `cta`, `background`, `font`, `color` and `button` set it; what
  you put inside it (a logo, a product) goes between the words and the button.
- `<InstallButton>` is a button anywhere in the game; `install()` opens the store from your own tap handler.
- Outside an export (a render, a preview) they draw but do nothing. The store links come from the export's `--ios` and
  `--android`.

## Input

- Read the pointer and touches from the frame's input as in any game: `input.pointer` (`x`, `y` in composition px,
  `down`) and `input.touches`. Keys work too, for testing in a browser.
- The host samples input once a frame. A tap shorter than a frame can be missed, so act on the press (`down` becoming
  true), not on a quick down-and-up within one frame.

## What a playable can't have

`raea playable` refuses these before it bundles:

- `staticFile()`. Import the file instead (`import icon from "./icon.png"`), and the export carries it in the page.
- Any URL, `fetch`, XHR or WebSocket. Networks refuse a page that makes a request.
- Modules that need the native engine: raea/native, raea/ml, raea/character, raea/physics,
  raea/modelling, @raea/video/media and @raea/render/matchmove.
- `<Video>`: footage stays in the video ad. Render a clip as an image sequence if the game needs it.
- 3D outside what the host draws: meshes (box, sphere, plane, cylinder, cone, torus, capsule, circle, ring), the
  standard, physical and basic materials, perspective and orthographic cameras, the five light kinds, fog, tone
  mapping, shadows and anti-aliasing. Models, splats and water stay in the video ad.

The host draws that 3D with Bevy's own PBR shaders, so a frame of the playable matches `raea render --frame` closely.
It has the sun's shadow, point and spot lights, fog from `<Fog>` and Bevy's tone mapping. Some things are left out,
and the page's console names each one once: normal maps, transmission, vertex colours, point and spot shadows, rect
lights, an environment's light, a camera's own `<Fog>` child, a shadow catcher and a paint look. Check how the 3D looks
in the `preview` page, not only in the video ad.

## Rules on raea/ecs

A game whose rules are systems on a raea/ecs `World` keeps Bevy's world in the playable: the export sees a World made
and carries engine/runtime/ecs as wasm (about 250 KB in the page), loaded before the game, so the tables, queries, parents and
`scene()` answer as they do in `raea render`. Keep the World as the game's state: each step copies it, writes the
input in as a resource, and runs its systems once.

```tsx
const step = (s: Game, input: FrameInput, frame: number): Game => {
  const w = s.w.copy();                      // the next state, with the World's systems
  if (input.pointer) w.resource("aim", input.pointer.x);
  w.step(frame);
  return { w, over: (w.resource<number>("score") ?? 0) >= 10 };
};
```

Draw its entities with the elements the host draws (`<Mesh3d>` with a `<Cuboid>` or `<Sphere>`), not `<Entities>`,
whose Manifold shapes need the engine. integrations/playable/examples/star-catch.tsx in raea's share folder is the whole
pattern (/opt/raea/share/raea/integrations/playable/examples/ in a raea cloud agent VM, beside brick-rush.tsx).

## Sound

A playable is silent until the person touches it, as every network requires, and then plays what the video ad
plays. `<Audio>` with an imported file (`import hit from "./hit.wav"`) or a generated one (`sao("glass ping", {
seconds: 0.5 })`, `tokensynthNote(...)`) and raea/tone (instruments, effects, `<Sfx>` one-shots, the Transport) all
work. The export makes each generated sound, compressed to AAC, and carries it in the page. A raea/tone graph is
played by Tone.js, which a project with one adds once (`raea add tone@15.1.22`, about 360 KB a page). Fire a game's
one-shots from its state: the state a frame shows is the step's of the frame before (`useGameState`), so an event the
step stamps with `frame` shows on `frame + 1`. `<Sfx when={s.hit === now - 1} ...>` sounds on the frame it's seen.

A font is carried the same way: import it (`import arvo from "./Arvo-Bold.ttf"`) and name it in an `@font-face` in a
`<style>`, ``src: url(${arvo})``. The families raea draws with its own faces (Inter, and the ones it stands in for:
Helvetica, Arial and SF Pro as Inter, Times and Georgia as EB Garamond, Montserrat, Roboto and the rest of its set) are
carried for you, as the video ad draws them. Any other family named but not imported isn't there on a phone.
`<EndCard>` takes `font`, `color` and `button` (a style for its button), so a brand's card is in the brand's type.

## Export and check

```sh
raea add three@0.185.0                     # once per project with 3D: it reads the scene for the playable
raea add tone@15.1.22                      # once per project, if it uses raea/tone
raea render game.tsx -o out/video-ad.mp4   # the video ad: the game playing itself, as nobody touches it
raea playable game.tsx -o out/playable --ios https://apps.apple.com/app/id123 --android https://play.google.com/store/apps/details?id=com.example
```

It prints each network's file and its size against the 5 MB cap. A 2D game's page is about 400 KB; 3D adds about
1 MB (three.js's scene graph and Bevy's shaders) and Tone.js about 360 KB for raea/tone, and the rest is the game's own pictures and sounds. `--networks applovin,google,preview` makes fewer, `--title` and `--cta` set the host's own card, and
`--orientation` sets what Google and TikTok are told.

`raea playable` takes every composition the file registers (it has no `--composition`) and the page plays the one
nearest the screen's shape. So the video ad is the game's own composition rendered as it plays itself, never a second
composition of the same shape (a scripted play-through beside the game): a phone could be handed that one instead of
the game. One composition a shape, portrait and landscape.

Play the `preview` page yourself before handing it over: open it at a phone's size, drag, lose, and tap the card. In
raea's own checkout, `bun integrations/playable/sdk/tools/check.ts PAGE.html OUT` plays it in WebKit, as an iPhone's ad view does,
and fails on an error, a request, a card that opens nothing, or sound that doesn't play after the first touch.

## How it fails

| What you see | Why | What to change |
|---|---|---|
| nothing moves until it's touched | the step only reads input | let the step play itself when nobody has touched it |
| the hand keeps playing after a touch | `touched` isn't kept in the state | set it in the step on the first press, and stop the hand from then |
| a tap does nothing | the press lasted less than a frame, or the step waits for the release | act on `down` |
| the page is refused for a request | a URL or `staticFile` in the source, or a font from the web | import the file; take the URL out |
| it's letterboxed on a phone | one orientation registered | register the other shape |
| an `<Sfx>` never sounds | its `when` compares the step's frame to the frame shown | compare with `now - 1` |
| the export says it plays raea/tone with tone, which this project doesn't have | no Tone.js in the project | `raea add tone@15.1.22` |
| the video ad shows the end card early | the self-play loses too fast | tune the self-play so it nearly wins |
