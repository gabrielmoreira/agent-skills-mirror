# Passes of your own: lighting, fog, grades and effects in TSL or WGSL

raea's renderer is a list of passes per camera: Bevy's and raea's built-ins (prepasses, SSAO, the main pass, bloom,
tone mapping, anti-aliasing) and the project's own. A scene that needs a look the built-ins don't give writes its
own pass. Write it in TSL first; use WGSL when TSL can't say it. raea prints each camera's pass list once, in the
order they run:

```
raea: camera 12v1 passes: depth prepass > normal prepass > main > [frame pass 1] > bloom > tonemap > smaa
```

## Keep, drop or replace a built-in

`<Camera3d passes={[...]}>` names the built-ins the camera keeps: `ssao`, `contact`, `ssr`, `bloom`, `taa`, `smaa`,
`fxaa`, `dof`, `fog`, `gi`, `tonemap`. One left out is off whatever the preset (`realistic`, `traced`) or the camera's
own components put on. Your own passes always run. So to replace raea's SSAO with yours, leave `ssao` out and add your
pass where it belongs:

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
three nodes:

| node | what it reads |
|---|---|
| `frame(uv)` | the frame as drawn so far: linear HDR in `after-main` and `before-tonemap`, display colour after |
| `sceneDepth(uv)` | metres from the camera to the surface there (1e30 where nothing was drawn); turns the depth prepass on |
| `sceneNormal(uv)` | the surface's world-space normal there; turns the normal prepass on |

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
call. A graph that needs a mesh (a position, a normal attribute, a varying other than `uv()`), a matrix uniform or a
texture node is refused with the reason before anything is drawn. Hand a picture to `<FramePass textures>` and write
that pass in WGSL.

In an R3F scene or a `<Three program>`, write post the three way: a `PostProcessing` whose `outputNode` is your own
`Fn` over `pass(scene, camera)`'s colour (`getTextureNode("output")`) and depth (`getTextureNode("depth")`) runs as
written, as one such pass before raea's tone mapping.

## Where a pass runs: `at`

| `at` | the frame it reads and writes | for |
|---|---|---|
| `"after-main"` | the lit HDR frame straight after the main pass, before TAA, motion blur and bloom | your own lighting, GI composite, fog: what the filters after it should smooth and bloom |
| `"before-tonemap"` | the HDR frame after bloom | exposure-dependent effects, glows you don't want bloomed |
| `"after-tonemap"` (default) | display colours | grades, film effects, overlays |

Several passes in one slot run in the order written.

## A pass in WGSL

The same pass in WGSL (WESL) defines `shade` and reads `frame(uv)`, `depth(uv)`, `normal(uv)` (with `prepass`) and
`u_NAME()` for each uniform:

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
radiance cache), `raea_sys_fog/froxel_grid.wesl` (fog), `bevy_pbr/ssao/ssao.wgsl` (SSAO). raea says which files it
read, once; such a copy is tied to this raea's version of the shader. To change only a constant, use
`<ShaderConstants>` (3d/limits.md) instead.

## Measuring a pass

`RAEA_BEVY_PASSES=1` times every pass by name into the run's trace (raea's own as `raea/framepass_after_main`,
`raea/gi`, `raea/fog_half`). `raea light check SCENES.json -o DIR` prints the same per path in its report
(`passes ms (gpu): ...`) beside its distance from the path-traced reference, so a pass is judged by what it costs and
how close it brings the frame to the truth.
