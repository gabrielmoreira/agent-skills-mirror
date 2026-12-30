# Stereoscopic 3D

The game can draw two views of its world, one for each eye. Both views are rendered in full from two cameras; nothing
is guessed from one picture and its depth. Game 3.2.0 only.

## Turning it on

F1 → Display → Stereoscopic 3D, or `dkb.ini`. Every setting works at once, without a restart.

| Menu | `dkb.ini` | What it does |
|---|---|---|
| 3D mode | `stereo` | `off` (default); `sbs` side by side, half width; `sbs_full` side by side, each eye at the picture's own shape (for a window or display of 32:9); `ou` over-under, half height; `ou_full` over-under, full height; `leiasr` for glasses-free LeiaSR displays |
| 3D strength | `stereo_depth` | 0 to 300, default 50. How far apart the two pictures of the far distance are: 3 % of the picture's width at 100, 9 % at 300 (with a fixed convergence: at its default distance). Above 100 is a very strong effect, with more ghosting |
| Depth limit | `stereo_limit` | 0 to 300, default 50. Only with automatic convergence. The most the two pictures may lie apart where automatic convergence deepens a shallow scene: 2.5 % of the picture's width at the defaults, and it grows with the strength. Lower it when you see ghosts beside bright edges. Above 50 it also deepens every scene by as much: 100 is twice the depth of 50, 300 six times |
| Automatic convergence | `stereo_auto` | On by default. Puts the screen's plane at what the scene shows, follows it when the camera moves and starts afresh after a cut |
| Convergence | `stereo_convergence` | 0 to 100, default 50. The fixed distance of the screen's plane with automatic convergence off. It moves the whole scene nearer or farther and leaves its depth as the strength sets it |
| Swap eyes | `stereo_swap` | Exchanges the two pictures, for a display that shows them the wrong way round |
| (not in the menu) | `stereo_vignette` | 0 by default: the darkened edges the game draws around the picture in some scenes and underground are left out while 3D is on, since they look like a frame in front of the scene. 1 keeps them |

The left eye's picture is on the left, or on top. The HUD and the menus lie in the plane of the screen, the aiming crosshair included.

The picture shows as much of the world as in 2D at every strength. An eye sees a little past the edge of the game's own
view, where the game draws nothing, so the game's camera gets a wider view while 3D is on and both eyes look at the usual
part of it.

## LeiaSR displays

Acer SpatialLabs, Samsung Odyssey 3D and other LeiaSR displays need the runtime their own software installs. The game
looks for it in `Program Files\LeiaSR\Platform\bin` first, then in the folders of Acer SpatialLabs, Samsung Odyssey 3D Hub
and Simulated Reality, then on the `PATH`. `dkb.log` names the file and its version (`leiasr:` lines). Without the runtime
the game stays in 2D and the menu says so. Without the display that depends on the runtime: some versions wait for one (the
game stays in 2D until it answers), while 1.34.10 weaves for the display it saw last. On an ordinary screen that is a
picture with both eyes mixed, so choose another mode there.
The picture has to reach the panel pixel for pixel, so use full screen at the display's own resolution.

On Linux the mode uses the LeiaSR runtime 1.39 or later (`runtime/vk_leia_linux.c`). That part is checked against the
SDK 1.39.2 header only; it has not run on Linux yet.

### Ghosts (crosstalk)

Such a display leaks a little of each eye's picture into the other eye. Three things keep that small:

- The runtime weaves in linear light, which its own crosstalk correction needs (`DKB_LEIASR_LINEAR`).
- The two pictures are never farther apart than the depth limit allows: 2.5 % of the width with the default settings.
- The HUD has no distance between its two pictures, so its bright edges have no ghost.

If you still see ghosts, lower the depth limit first and the strength second.

## Cost

Both views are rendered, so 3D costs about as much GPU time as two pictures. Shadow maps, environment maps, particle
simulation and the game's own culling run once for both eyes. The table of which lamps reach which part of the picture
is made anew for each eye, so that a light does not end at a straight edge when the pictures lie far apart.
`docs/dkb-testing.md` has the variables for measuring.

Each eye needs its own scene images: 100 to 250 MiB more video memory at the default resolution. Turning 3D on also moves
images that shared the game's pool memory into memory of their own, and they stay there when 3D is turned off again: a
restart gives that memory back.

Measured on an RTX 5090 at the default resolution, without a frame limit (GPU time of a frame, 2D and 3D):

| Scene | 2D | 3D | Ratio |
|---|---|---|---|
| Lagoon | 3.0 ms | 5.4 ms | 1.8 |
| Forest | 2.8 ms | 4.9 ms | 1.8 |
| Cave at the start | 2.1 ms | 4.3 ms | 2.0 |
| City at night | 1.8 ms | 3.4 ms | 1.8 |

## What is off with 3D on

- The upscalers that keep a history (DLSS, FSR 3.1, FSR 4, XeSS): they would mix the two eyes. The game's own upscaler does
  the work while 3D is on, and the chosen one comes back in 2D.
- Frame generation and Reflex 2 Frame Warp, for the same reason.
- HDR output, in LeiaSR mode only and where the runtime is installed: the woven picture is SDR. A runtime installed while
  the game runs is found at the next start.

## Known limit

Two textures the game describes at one address in memory only the GPU uses share one image's memory in 2D. In 3D each has
its own, and a texture takes the other's content only when it is made. Where the game goes on drawing into one and reads
the result through the other, the second shows an older picture while 3D is on.

## How it works

Effects the game places on the screen itself for its one camera (lens flare, radial blur, the shimmer of hot air) and the
clouds, which have a copy of the camera in a block of their own (the Freezer Layer's challenge courses), are moved for each eye; `stereo_fx_of` in `runtime/stereo.c` lists their shaders.

The comments at the top of `runtime/stereo.h` (cameras), `runtime/vk_stereo.h` (the second eye's images),
`runtime/vk_stereo_out.h` (layouts) and `runtime/vk_leia.c` (LeiaSR) explain each part.
