# Passes of your own: lighting, fog, grades and effects in TSL or WGSL

raea's renderer is a list of passes per camera: Bevy's and raea's built-ins (prepasses, ambient occlusion, the main
pass, bloom, tone mapping, anti-aliasing) and the project's own. Some built-ins are frame passes like yours: the
realistic preset's ambient occlusion is two of them, `ssao` and `ssao_denoise` (below). A scene that needs a look the built-ins don't give writes its
own pass. Write it in TSL first; use WGSL when TSL can't say it. raea prints each camera's pass list once, in the
order they run:

```
raea: camera 12v1 passes: depth prepass > normal prepass > main > [crease] > bloom > tonemap > smaa
```

Your own passes show in brackets by their names (`tslPass(node, { name: "crease" })`, `<FramePass name>`), or one with
no name by its slot and place, `[after_main_1]`. A `<FramePass>` can be written anywhere in the scene: it goes on the
scene's camera (each 3D camera of order 0, not one drawing into an image), so inside `<Camera3d>` or beside it is the same.

## Keep, drop or replace a built-in

`<Camera3d passes={[...]}>` names the built-ins the camera keeps: `ssao`, `contact`, `ssr`, `bloom`, `taa`, `smaa`,
`fxaa`, `dof`, `fog`, `gi`, `tonemap`, and the post passes `motion`, `lens`, `outline`, `shutter`, `steady`. One left out is off whatever the preset (`realistic`, `traced`) or the camera's
own components put on. Your own passes always run. So to replace raea's ambient occlusion with yours, leave `ssao` out
and add your pass where it belongs (a pass of yours writing `ambient_occlusion` replaces the preset's even with `ssao`
kept):

```tsx
<Camera3d realistic passes={["bloom", "smaa", "tonemap"]}>
  <MyOcclusion />  {/* a <FramePass at="after-main"> of your own */}
</Camera3d>
```

The pass list printed at the start of the render shows what ran. To start from a built-in's own shader rather than
from nothing, see "Change a built-in" below.

## A pass in TSL

`tslPass` (from `raea/r3f`) compiles a TSL node graph for the pixel's colour with three's own builder and hands it to
`<FramePass>`. The graph reads `uv()` (0 to 1 from the top left), TSL's maths, its `uniform`s, and the frame through
these nodes.

| node | what it reads |
|---|---|
| `frame(uv)` | the frame as drawn so far: linear HDR in `after-main` and `before-tonemap`, display colour after |
| `sceneDepth(uv)` | the surface's depth there in metres along the camera's view direction, not the straight-line distance (1e30 where nothing was drawn); turns the depth prepass on |
| `sceneNormal(uv)` | the surface's world-space normal there; turns the normal prepass on |
| `scenePosition(uv)` | the surface's world-space position there, from the depth and the camera; turns the depth prepass on |
| `sceneEye()` | camera position in world space |
| `sceneDirection(d)` | view direction `d` rotated into world space |
| `sceneRay(origin, direction)` | first intersection with scene geometry, using a world position and a unit direction |

`raea/r3f` needs the project's three and React Three Fiber: `raea add three@0.185.0 @react-three/fiber@9.8.2` (3d/r3f.md).
A term that reads neighbours (an edge, a crease, a blur) needs the size of a pixel in `uv()`: pass it as a uniform,
`const px = uniform(vec2(1 / 1920, 1 / 1080))`, set from the composition's size, and read `frame(uv().add(px.mul(vec2(1, 0))))`.
Turning a prepass on can move pixels your pass leaves alone by 1/255 (measured, cause not traced), so compare with and without at that tolerance, not for identical bytes. On a traced camera (`<Camera3d traced>`) two renders of one scene differ by more than that (a fresh agent measured up to 13/255): render it twice without your pass, and read your pass's difference against that noise.

```tsx
import { FramePass } from "raea/post_process";
import { tslPass, frame, sceneDepth, sceneNormal } from "raea/r3f";
import { Fn, uv, vec3, vec4, uniform, select } from "three/tsl";

// a sky fill on what faces up, fading with distance, nothing where no surface was drawn
const fill = uniform(0.6);
const sky = Fn(() => {
  const c = frame(uv());
  const up = sceneNormal(uv()).y.max(0);
  const d = sceneDepth(uv());
  const lit = c.rgb.add(vec3(0.55, 0.7, 1.0).mul(up).mul(fill).div(d.mul(0.1).add(1)));
  return vec4(select(d.lessThan(1e29), lit, c.rgb), c.a);
})();

function SkyFill() {
  fill.value = 0.6; // set uniforms from the frame, as any composition value
  return <FramePass at="after-main" {...tslPass(sky)} />;
}
```

Build the node once, outside the component, and call `tslPass` every frame: it reads the uniforms' values on each
call. Use `texture(image).sample(uv())` for a 2D image. A frame pass has no mesh attributes and its uniform slots
hold numbers and vectors up to vec4.

### Query a scene

Call `sceneRay` inside a Three `Fn`. Reuse the result for every field of that hit. A negative `distance` means the ray
missed. On a hit, `position` and `normal` are in world space. The instance record provides average `albedo`, perceptual
`roughness`, `emission` and `f0`. The project supplies the response to light at the hit. A pass using the query
requests the ray scene automatically, including with `<Camera3d passes={[]}/>`.

```tsx
import { Fn, normalize, select, uv, vec2, vec3, vec4 } from "three/tsl";
import { sceneDirection, sceneEye, sceneRay, tslPass } from "raea/r3f";

// Pinhole view with a 16:9 frame and a vertical field of view of 90 degrees.
const view = Fn(() => {
  const xy = uv().sub(0.5).mul(vec2(32 / 9, -2));
  const hit = sceneRay(sceneEye(), sceneDirection(normalize(vec3(xy, -1))));
  return vec4(select(hit.distance.lessThan(0), vec3(0), hit.albedo), 1);
})();
<FramePass {...tslPass(view, { at: "after-main" })} />
```

### Write a texture and read it on a surface

A `tslStorageTexture` names an RGBA8 image shared by the compute and the materials or passes that sample it.
Dispatch the kernel in workgroups. The grid below covers 256 by 256 pixels. A one-dimensional graph can use
`tslCompute(node.compute(count))` with Three's own bounds check. A standalone compute accepts scalar float
storage buffers and float or vector uniforms. Set a uniform's `.value` each frame before calling the adapter.

```tsx
import { Compute, SurfaceShader } from "raea/3d";
import { surface, tslCompute, tslStorageTexture, tslSurface } from "raea/r3f";
import { Fn, globalId, ivec2, texture, textureStore, uv, vec2, vec4 } from "three/tsl";

const image = tslStorageTexture("ramp", 256, 256);
const ramp = Fn(() => {
  const at = vec2(globalId.xy).add(0.5).div(256);
  textureStore(image, ivec2(globalId.xy), vec4(at, 1, 1)).toWriteOnly();
})().computeKernel([8, 8, 1]);
const tint = Fn(() => surface.color.mul(texture(image).sample(uv())))();

function Coating() {
  return <>
    <Compute {...tslCompute(ramp, [32, 32, 1])} />
    <SurfaceShader {...tslSurface(tint)} />
  </>;
}
```

`surface.color` is the lit colour. Inside `tslSurface`, use `surface.baseColor` for the material colour and
`surface.position`, `surface.normal` and `surface.view` for the world position, normal and view direction.

In an R3F scene or a `<Three program>`, write post the three way: a `PostProcessing` whose `outputNode` is your own
`Fn` over `pass(scene, camera)`'s colour (`getTextureNode("output")`) and depth (`getTextureNode("depth")`) runs as
written, as one such pass before raea's tone mapping.

## Where a pass runs: `at`

| `at` | the frame it reads and writes | for |
|---|---|---|
| `"before-main"` | no frame yet: depth and normals only, and the pass writes a target (`out`) | the main pass's own ambient occlusion, below |
| `"after-main"` | the lit HDR frame straight after the main pass, before TAA, motion blur and bloom | your own lighting, GI composite, fog: what the filters after it should smooth and bloom |
| `"before-tonemap"` | the HDR frame after bloom | exposure-dependent effects, glows you don't want bloomed |
| `"after-tonemap"` (default) | display colours | grades, film effects, overlays |

Several passes in one slot run in the order written.

## A pass in two halves: targets

A pass can write its own texture in place of the frame, and a later pass reads it. That is how a blur's two halves,
a bloom chain, or an effect drawn at half size and applied at full size are built.

```tsx
import { frame, passTexture, sceneDepth, tslPass } from "raea/r3f";

// the term at half size, into its own texture (the frame is left as it was)
const term = Fn(() => vec4(sceneDepth(uv()).min(10).div(10), 0, 0, 1))();
// applied at full size, reading the term back
const apply = Fn(() => vec4(frame(uv()).rgb.mul(passTexture("term", uv()).x), 1))();

<FramePass at="after-main" {...tslPass(term, { name: "term", out: { name: "term", scale: 0.5, format: "r16float" } })} />
<FramePass at="after-main" {...tslPass(apply, { name: "term_apply" })} />
```

`out` is `{ name, scale, format }`: the camera's size times `scale` (1 by default, at most 4), or `{ name, height }` for
a texture that many pixels tall at the camera's aspect (a bloom level, whose reach doesn't change with the frame's
size), in `"rgba16float"` (the default), `"rg16float"`, `"r16float"`, `"rgba8unorm"` or `"rg11b10ufloat"` (HDR colour in
half the bytes, no alpha). In WGSL, a pass reads a target among its `textures` as `{ pass: "term" }` and samples
`tex_term` / `samp_term`. A pass reads only what an earlier pass wrote, slot by slot and then in the order written; raea
refuses a read of a target nothing writes first.

For example, sample a mask in WGSL. The texture key `wet` chooses the names in the second shader. Its
`pass` points to the first pass's `out.name`. To inspect the mask directly, omit the second pass and remove
`out` from the first.

```tsx
<FramePass name="disk" out={{ name: "mask" }} wgsl={`
fn shade(in: FullscreenVertexOutput) -> vec4<f32> {
  let a = 1.0 - smoothstep(0.18, 0.2, length(in.uv - 0.5));
  return vec4(a, a, a, 1.0);
}`} />
<FramePass name="print" textures={{ wet: { pass: "mask" } }} wgsl={`
fn shade(in: FullscreenVertexOutput) -> vec4<f32> {
  let m = textureSample(tex_wet, samp_wet, in.uv).r;
  return vec4(mix(frame(in.uv).rgb, vec3(0.8, 0.03, 0.01), m), 1.0);
}`} />
```

## Your own ambient occlusion

A pass at `"before-main"` that writes the target `"ambient_occlusion"` is the main pass's ambient occlusion. Its `.x`
is the share of ambient light that reaches the pixel (1 open, 0 shut), and the main pass darkens only ambient and
indirect light by it. It takes the place of the realistic preset's own and of Bevy's `<AmbientOcclusion>`, and the
pass list shows it before `main`. It reads depth and normals, never the frame, and is drawn at the camera's size.

The preset's own is written this way, in WGSL: `ssao` (XeGTAO's horizon search in view space, at half size, into
`ao_raw`) and `ssao_denoise` (a depth-aware 5 x 5 filter into `ambient_occlusion`). To start from it, make the empty
files `engine-shaders/raea_sys_framepass/builtin/ssao.wgsl` and `ssao_denoise.wgsl` in the project and render once:
raea fills them with its shaders. Edit them there and they draw in the preset's place, or paste them into
`<FramePass wgsl>` rows of your own. On the light check's sunroom (A10, raster-real against raea's path tracer) it
scored 1.687 mean, 4.351 worst against Bevy SSAO's 1.698 and 4.383, in 0.17 ms a frame against SSAO's 0.22.

```tsx
// creaseTerm: a node of your own whose .x is 0 where open and 1 in a crease, from sceneDepth and sceneNormal
const openness = Fn(() => vec4(float(1).sub(creaseTerm.x.mul(0.75)), 0, 0, 1))();
<FramePass at="before-main" {...tslPass(openness, { name: "crease_ao", out: { name: "ambient_occlusion" } })} />
```

On the A10 a crease term written this way costs 0.036 ms a frame. A crease term isn't ambient occlusion: it darkens
edges and creases only. Measure your own against the path-traced reference with `raea light check`.

## Your own indirect light

A pass at `"before-main"` that writes the target `"indirect_light"` is the main pass's indirect diffuse light: the
light that reaches each pixel from everywhere but the lights themselves. Its `.rgb` is the light arriving (the main
pass multiplies it by the surface's colour and its ambient occlusion, as it does the traced preset's). Its `.a` is 0
where your pass has none, and the main pass then lights the pixel as it would without it. Otherwise `.a` is 1 plus how
open the surface is to the sky (0 to 1), which scales the sky's reflection. It is drawn at the camera's size in
`"rgba16float"`, from depth and normals. It replaces the traced preset's screen probes: a `<Camera3d traced>` with
your pass draws your light and skips its own probes.

Any pass after the main pass reads the indirect light as it was drawn, whether your pass wrote it or the traced preset
did: `passTexture("indirect_light", uv)` in TSL, `{ pass: "indirect_light" }` in WGSL. It reads zeros where neither
did. Use it to show the light alone while you tune it, or to build on the traced preset's.

```tsx
// a sky-and-ground fill by the surface's normal, in place of any other indirect light
const sky = uniform(vec3(500, 620, 800));
const ground = uniform(vec3(260, 220, 180));
const fill = Fn(() => {
  const up = sceneNormal(uv()).y.mul(0.5).add(0.5);
  return vec4(mix(ground, sky, up), float(1).add(up));
})();
<FramePass {...tslPass(fill, { at: "before-main", name: "sky_fill", out: { name: "indirect_light" } })} />

// the light alone, over the frame (times the camera's exposure, about 1/1000 by default)
const show = Fn(() => vec4(passTexture("indirect_light", uv()).rgb.mul(0.001), 1))();
<FramePass {...tslPass(show, { at: "after-main", name: "show_light" })} />
```

The light is in the units Bevy's lights use. The default exposure takes a sunlit white surface, 10,000 lux, to
about 3, so a fill of a few hundred is a soft sky. On the A10 this fill costs 0.013 ms a frame; the traced preset's
probes, which it replaces, cost 0.29 ms in the same room.

## Trace the scene yourself

`<FramePass scene>` gives a WESL pass ray queries on any camera, using hardware rays where available and raea's
own traversal elsewhere. A plain camera builds the ray scene without warming or updating a lighting cache.
Use `first_hit(origin, direction)` with a unit direction. A negative `t` means a miss. Only index `records[h.rec]`
on a hit. Here is a material view with a light chosen in the project. Place the mesh around the origin.

```tsx
<Camera3d passes={[]} />
<FramePass scene at="after-tonemap" name="surface" wesl={`
import raea_sys_rt::gi::{first_hit, records, normal_of};
fn shade(in: FullscreenVertexOutput) -> vec4<f32> {
  let o = vec3(0.0, 0.0, 3.0);
  let d = normalize(vec3(in.uv.x - 0.5, 0.5 - in.uv.y, -1.0));
  let h = first_hit(o, d);
  if (h.t < 0.0) { return vec4(0.02, 0.01, 0.04, 1.0); }
  let n = normal_of(o, d, h);
  let lit = max(dot(n, normalize(vec3(-1.0, 2.0, 1.0))), 0.0);
  return vec4(records[h.rec].albedo.rgb * (0.1 + lit), 1.0);
}`} />
```

Add `<Camera3d traced>` if the pass also needs the cache. Then `hit_light(o, d, h, LIFE, &seed)` includes the
light learned at the hit, its emission and sunlight off its gloss. `irradiance_at(at, n, LIFE, &seed)` reads
the learned light arriving at a surface. This example replaces the preset's screen probes with four rays per pixel:

```tsx
const OWN_GI = `
import raea_sys_rt::gi::{first_hit, hit_light, sky_radiance, cosine};
import raea_sys_rt::cache::{hash, LIFE};

fn shade(in: FullscreenVertexOutput) -> vec4<f32> {
  if (depth(in.uv) >= 1e29) { return vec4(0.0); }
  let n = normal(in.uv);
  let o = world_position(in.uv) + n * 0.02;
  var seed = hash(u32(in.position.x) * 1973u + u32(in.position.y) * 9277u + u32(u_frame()) * 26699u);
  var sum = vec3(0.0);
  var open = 0.0;
  for (var i = 0; i < 4; i++) {
    let d = cosine(n, &seed);
    let h = first_hit(o, d);
    if (h.t < 0.0) { sum += sky_radiance(d); open += 1.0; }
    else { sum += hit_light(o, d, h, LIFE, &seed); }
  }
  return vec4(sum / 4.0, 1.0 + open / 4.0);
}`;

<Camera3d traced ... />
<FramePass at="before-main" name="own_gi" scene prepass wesl={OWN_GI} uniforms={{ frame: useCurrentFrame() }} out={{ name: "indirect_light" }} />
```

On the A10 it cost 0.41 ms against the preset's 0.34 ms, and the frame matched the preset's (mean 152.9 against 153.0
of 255), with the same colour bleed, noisier: no history and no filter. Those are yours to add, through a target.

## The preset's bloom

The realistic preset's bloom is Bevy's natural bloom written as frame passes before the tone curve: `bloom_down_0`
to `bloom_down_7` halve the frame into levels from 512 px tall down to 4 (`out: { height }`), `bloom_up_6` to
`bloom_up_0` blur each level into the one above it, and `bloom` mixes the result into the frame. Its shaders are
`engine-shaders/raea_sys_framepass/builtin/bloom_down_first.wgsl`, `bloom_down.wgsl` and `bloom_up.wgsl`: make them
empty and render once to start from them, as with the ambient occlusion. A bloom of your own is the same chain in your
own `<FramePass>` rows with `bloom` left out of `<Camera3d passes>`.

## A pass in WGSL

The same pass in WGSL (WESL) defines `shade` and reads `frame(uv)`, `depth(uv)`, `normal(uv)`, `view_position(uv)`
and `world_position(uv)` (with `prepass`; `raea_pass.world_from_view` is the camera's transform) and `u_NAME()` for
each uniform:

```tsx
<FramePass
  at="after-main"
  prepass
  uniforms={{ fill: 0.6 }}
  wesl={`fn shade(in: FullscreenVertexOutput) -> vec4<f32> {
    let c = frame(in.uv);
    let d = depth(in.uv);
    if d > 1e29 { return c; }
    let up = max(normal(in.uv).y, 0.0);
    return vec4(c.rgb + vec3(0.55, 0.7, 1.0) * up * u_fill() / (1.0 + 0.1 * d), c.a);
  }`}
/>
```

A shader file compiled as written takes `file={staticFile("shaders/x.wesl")}` with its own `@group(0)` bindings (see
the FramePass props). A compute pass (`<Compute>`: TSL `Fn().compute()`, WESL or a file) runs once a frame before the
cameras draw and writes buffers and `render:NAME` images that any pass or material reads.

## Change a built-in

Every built-in's shader can be copied into the project and changed. A project's `engine-shaders/` folder mirrors the
engine's embedded paths, `<crate>/<path under its src>`, and a file there replaces raea's when the scene opens: no
build. Make the file empty and the next render fills it with the shader this raea draws with, the copy to start from:

```
mkdir -p engine-shaders/raea_sys_gi && : > engine-shaders/raea_sys_gi/screen.wesl   # traced preset's screen pass
raea render scene.tsx --frame 0 -o out/a.png   # fills it; edit it, render again
```

Useful ones: `raea_sys_gi/screen.wesl` (how the traced preset lights each pixel), `raea_sys_rt/cache.wesl` (its
radiance cache), `raea_sys_fog/froxel_grid.wesl` (fog), `raea_sys_framepass/builtin/ssao.wgsl` (the realistic preset's ambient
occlusion). raea says which files it
read, once; such a copy is tied to this raea's version of the shader. To change only a constant, use
`<ShaderConstants>` (3d/limits.md) instead.

## Measuring a pass

`RAEA_STATS=bevy_passes` (or `RAEA_BEVY_PASSES=1`) times every pass by name and prints a table headed "raea stats" at the run's end,
slowest first, kept as `stats.json` in its trace folder (the table's last line says where): the built-ins by their
names and each of yours as `raea/pass/NAME`. A one-frame still times it too. The realistic preset's passes are frame passes (`raea/pass/ssao`, `raea/pass/bloom_down_0`, ...). The
traced preset's are timed one by one too: its cache's `raea/cache/raea/pass/cache_upkeep`, `cache_rays` and
`cache_update`, then its screen's `raea/gi/raea/pass/gi_probes`, `gi_filter` and `gi_screen`. Name a pass with `<FramePass name="crease">` or
`tslPass(node, { name: "crease" })`; one with no name is timed by its slot and place (`raea/pass/after_main_1`). `raea light check SCENES.json -o DIR` prints the same per path in its report
(`passes ms (gpu): ...`) beside its distance from the path-traced reference, so a pass is measured by what it costs and
how close it brings the frame to the truth.
