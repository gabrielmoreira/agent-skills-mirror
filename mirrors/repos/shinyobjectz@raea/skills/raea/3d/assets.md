# Assets: models and pictures in space

## What to do

- Files live in the space's media folder and are named with `staticFile("path/in/media.ext")` (from
  `raea`). Never a URL, never an absolute path.
- A glTF model: `<Model src={staticFile("chair.glb")} position rotation scale />`. `.glb` (one file) is best; a
  `.gltf` needs its `.bin` and textures beside it. Models come at their author's scale and origin: render one still
  first, then set `scale` and `position` so it sits on the floor at a sensible size.
- Its animation: `animation="Run"` (the clip's name in the file, or its index `0`) poses it at the Sequence's time;
  `time` and `loop={false}` as in `bevy/animation`. A wrong clip name fails the render and lists the clips the file
  has: read the message and use one of them.
- `scene={1}` picks another scene in a file that has several.
- `flat` draws a model's surfaces without light: its shape and colours alone, like a drawing (with
  `<ToneMapping mode="none" />` so white stays white).
- A picture in the scene: `<ImagePlane src={staticFile("poster.png")} width={2} position rotation />` (PNG or JPEG):
  an unlit card, its height from the picture's shape unless you give `height`. For a picture on a solid's side, use
  `map` on its material (`bevy/materials`).
- Models are loaded once before the first frame is drawn; there's no loading state to handle.
- Where a model comes from is the scene's routing (`bevy/scenes`): built in code when it's exact or architectural,
  a library or the person's file when one exists, generated with `raea gen mesh` (Tripo) when it has character.
  The open libraries, their licences and how to fetch from each are `bevy/sources`; open `.blend` files are
  `bevy/blend-files`, and Godot demos and kits `bevy/godot-projects`. Every model from outside carries a licence
  sidecar (`chair.glb.json`).
  Generation costs money: quote it first (`raea gen plan`), and every generated mesh goes through `raea check MODEL.glb`
  (size, facing, pivot, triangles) before a scene uses it.

## A game's own scenes (a kit's scenes/)

An ad for a game is rebuilt from the game: its levels, characters and screens as the game draws them, never a store
screenshot or a screen capture with boxes laid over it. `raea-game-kit GAME` makes `kits/NAME`; its SUMMARY.md lists
the scenes by role (level, scene, character, prop, effect, screen) and kit.json has each one's model, manifest,
camera, bounds and clips.

- Copy the scenes you use into the media folder (`cp kits/NAME/scenes/level_1.glb media/`): a render never sends
  `kits/` to the farm.
- `scenes/ID.json` says how to film it: `camera` (the game's own: `orthographic` and `height`, or `fov`, and where it
  stands), `bounds` (min x, min y, max x, max y of a 2D scene, in the game's units), `points` (spawns, slots, paths),
  and every node by `path` with its `position` at rest. A 2D scene faces +Z: an orthographic camera on +Z looking
  down -Z sees it as its player does; a scene with no camera of its own (a level the game spawns at run time) is
  filmed by its `bounds`, or by the camera of the scene that loads it.
- Its sprites are unlit quads in the game's draw order; leave `<ToneMapping mode="none" />` on so its colours stay
  the game's. A character plays its clips with `animation`; `hide` takes out nodes by name (a tutorial hand, an
  empty slot's ring) and `nodes` moves one by name each frame (the hero walking along a level's path, a card
  sliding in), so a cut is the game staged and directed, not a recording of it.
- Several scenes in one shot: a level and the characters on it are separate `<Model>`s placed by the level's
  `points`.
- Stage the game being played, never a diorama of it: in every shot something of the game happens, as the game
  does it. Its characters play their clips (`animation`, the names in `scenes/ID.json`'s `animations`) and move
  (`position`, or `nodes` by name); its effect scenes (role `effect`) burst where something lands. Words that say
  something happened ("BOSS CRUSHED", "LEVEL UP") come with it happening under them: the boss's defeat clip and a
  burst, timed to the words. A camera moving over scenes that stand still isn't staging: `raea check`'s rebuilt
  pack holds a cut to both.

```tsx
// a 2D level filmed with the game's camera, its hero walking in from the left
// (the camera from level_1.json: orthographic, height 20, at 0, -2, 10)
<Camera3d transform={Transform.fromXyz(0, -2, 10)} projection={{ Orthographic: { scaling_mode: { FixedVertical: { viewport_height: 20 } } } }} />
<ToneMapping mode="none" />
<Model src={staticFile("level_1.glb")} hide={["Tutorial Hand"]} />
<Model src={staticFile("hero.glb")} animation="Walk" position={[interpolate(frame, [0, 60], [-12, -2]), -4, 0.5]} />
```

## Why

The engine loads models with Bevy's glTF loader (materials, textures, skins and clips included) and waits for them,
so the first frame and every frame after show the whole model, in renders and in play alike.

## Common mistakes

- `src="models/chair.glb"` without `staticFile`, or a web URL: use `staticFile`.
- A model 100 times too big or sunk into the floor: set `scale` and `position` from a still.
- Guessing a clip's name: read the render's error, which lists them.
- A game's scenes standing still under a moving camera, or a claim on screen with nothing of the game doing it: the
  kit has the clips and effects for it.
- An ImagePlane facing away from the camera: it faces +z by default; rotate it with `rotation={[0, angle, 0]}`.

## Example: a model playing its clip beside a poster

This one expects `media/model.glb` (with a clip named "Spin") and `media/poster.png` in the space.

```tsx
import { AbsoluteFill, Composition, registerRoot, staticFile } from "raea";
import { ImagePlane, Model } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Mesh3d } from "raea/mesh";
import { AmbientLight, DirectionalLight } from "raea/light";
import { Transform } from "raea/transform";
import { Camera3d } from "raea/camera";

function Showcase() {
  return (
    <AbsoluteFill style={{ background: "#e9e4da" }}>
      <Camera3d transform={Transform.fromXyz(0, 1.8, 6).lookingAt([0, 0.7, 0])} projection={{ Perspective: { fov: (40 * Math.PI) / 180 } }} />
      <AmbientLight brightness={200} />
      <DirectionalLight transform={Transform.fromXyz(3, 6, 4).lookingAt([0, 0, 0])} illuminance={9600} shadow_maps_enabled />
      <Mesh3d transform={Transform.fromXyz(0, -0.05, 0)}>
        <Cuboid half_size={[5, 0.05, 5]} />
        <StandardMaterial base_color="#cfc8ba" perceptual_roughness={0.9} />
      </Mesh3d>
      <Model src={staticFile("model.glb")} animation="Spin" position={[-1.2, 0, 0]} />
      <ImagePlane src={staticFile("poster.png")} width={2} position={[1.4, 1, -0.5]} rotation={[0, -0.3, 0]} />
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="showcase" component={Showcase} width={1280} height={720} fps={30} durationInFrames={60} />);
```
