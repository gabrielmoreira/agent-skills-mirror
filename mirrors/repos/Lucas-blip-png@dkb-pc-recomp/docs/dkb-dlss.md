# DLSS (experimental)

`upscaler = dlss` in `dkb.ini` (or `DKB_UPSCALER=dlss`) replaces the game's own upscaler, the compute dispatch that
scales the rendered frame to the output resolution, with NVIDIA DLSS Super Resolution (`runtime/vk_dlss.c`). The window
scaling is the `window_filter` setting's, as with any upscaler (below). The setting is read at start.

Needs:

- An NVIDIA RTX GPU on Windows or Linux, with a driver recent enough for DLSS. The driver installs the NGX core: on
  Windows `_nvngx.dll`, which the runtime finds through the driver's registry keys; on Linux `libnvidia-ngx.so.1`,
  which the dynamic loader finds with the driver's other libraries. On Linux that is the proprietary NVIDIA driver
  only: nouveau and NVK have no NGX core.
- The DLSS model next to the game: `nvngx_dlss.dll` next to `dkb.exe` on Windows, `libnvidia-ngx-dlss.so.<version>`
  (for example `libnvidia-ngx-dlss.so.310.9.16`) next to `dkb` on Linux, where NGX takes any version. DKB Recomp does
  not ship it. Take it from NVIDIA's DLSS SDK release (`lib/Windows_x86_64/rel/` or `lib/Linux_x86_64/rel/`; 310.5 or
  later for preset M, which `dlss_preset = m` asks for) or, on Windows, from a game. The Bananza setup can fetch it
  from NVIDIA after you accept NVIDIA's license (see below).

The runtime calls the NGX core through its C exports, the same on both systems. Its parameter object is a C++ class
whose virtual methods sit where the compiler that built the core put them: MSVC's layout on Windows, the Itanium C++
ABI's (GCC) on Linux. `vk_dlss.c` names the slots per system (`SLOT_SET_I` and the rest) and `tests/ngx_vtable_test.py`
checks both layouts.

Checked on Linux with update 3.2.0, an RTX 4060 Laptop GPU and the proprietary driver 595.112.07, with
`libnvidia-ngx-dlss.so.310.9.16` next to `dkb`. The game's upscale went through DLSS for the whole run, and the log
showed `Ultra Performance 1310x737 -> 2880x1620, preset L` at the default `output_res`. With the model moved out of the
folder, the run logged `libnvidia-ngx-dlss.so.<version> is not next to dkb` and kept the game's own upscaler. Renaming
it is not enough: NGX loads any file in that folder whose name begins with `libnvidia-ngx-dlss.so` and reads the version
from inside the file. Its own log (`DKB_DLSS_LOG=2`) showed it with only `libnvidia-ngx-dlss.so.310.9.16.aside`,
`.so.x310`, `.so.`, `.so` or `.sox` there: each time it found the file, reported version 310.9.16 and made the feature.
It made it from no other name tried (`libnvidia-ngx-dldenoiser.so.1`, `libnvidia-ngx-x`, `nvngx-dlss.so.310.9.16`). So
`dkb` counts exactly the files whose name begins with `libnvidia-ngx-dlss.so` as the model (`runtime/ngx_model.h`,
`ngx_model_path`; `tests/ngx_model_test.py`). Not run yet on hardware: nouveau and NVK, which have no
`libnvidia-ngx.so.1`. What the performance presets choose there is checked by `cfg-preset-dlss`
(`tests/cfg_preset_dlss_test.py`, the real `cfg.c` with the GPU probe, `dlopen` and the executable's folder stood in):
FSR 3.1 when the core does not load or the model is missing, and DLSS only with the model and a core that loads. That
`upscaler = dlss` logs that the core does not load there is not checked.

## Turning it on

1. Put the model next to the game's executable (not in a subfolder; the log line names the path it looked for).
2. Pick NVIDIA DLSS in the F1 menu's upscaler row, or write `upscaler = dlss` under `[display]` in `dkb.ini`.
3. Restart the game: NGX adds its Vulkan extensions when the device is made, so DLSS starts only with a run that
   began with `upscaler = dlss`.
4. Keep `scene_res = auto`, or choose `full` for DLAA (native anti-aliasing, update 3.2.0 only, `docs/dkb-testing.md`).
   Without that patch `full` draws the 3D scene at the output size and the game runs no upscale to replace.
5. Read `logs/dkb.log` next to the executable. A run with DLSS on has `dlss: NGX core loaded`, then
   `dlss: NGX initialised ...` and, once the game upscales, `dlss: Quality WxH -> WxH, preset K`. Every way it can
   stop logs one `dlss:` line with the reason; a `cfg: ... upscaler = '...' is not one of ...` line means the value
   was misspelt. `dlss: the game ran no upscale in the last 1800 frames` means the game draws its 3D scene at the
   output size, which a fast GPU reaches at the default `output_res`; a larger `output_res` (3840x2160) gives DLSS
   an upscale to replace.

The model: `dlss_preset` in `dkb.ini` (`DKB_DLSS_PRESET`, `auto|j|k|l|m`, applies at the next upscale; F1 >
Display, "DLSS model"). `auto`, the default, asks for DLSS 4's transformer model (preset K) in every quality mode but
Ultra Performance, which has its own model (L). `j` and `k` are DLSS 4's transformer models, `l` and `m` DLSS 4.5's; a
letter applies to every quality mode, Ultra Performance included. NVIDIA recommends K for DLAA,
Quality and Balanced and M for Performance; `auto` keeps K in Performance as well, because the game's dynamic
resolution can move the input across the Balanced/Performance scale and each crossing would recreate the feature
(about 80 ms). In the Hilltop Layer of Surf Hills (3.2.0, RTX 5090, `Quality 2560x1440 -> 3840x2160`) the upscale took
2.6 to 3.7 ms of GPU time a frame with M and 0.8 ms with K. It runs near the end of the frame, while the game's main
thread waits for the GPU, so the whole difference shows in the frame time. `dkb.log` names the preset of each feature
(`dlss: Quality 2560x1440 -> 3840x2160, preset K`).

What it does: the game has no temporal anti-aliasing of its own (no velocity target, no history), so the runtime
makes the inputs DLSS needs.

- Jitter. The draws into the scene depth are moved by a sub-pixel Halton(2,3) offset through their viewport, and
  DLSS gets the same offset. Draws into other targets (shadow maps, probes, the half-size passes, the HUD) are not
  jittered. The jitter stops when DLSS has not run for a few frames.
- Depth. The scene depth is noted at the 3D draws: the passes whose draws read the camera block (vertex constant bank
  c3, 0x980 bytes) and whose depth target is as large as the upscaler's input. The game's depth is not reversed
  (near 1, far 5000). This block and its layout come from a frame dump of 1.0.0. On 3.2.0 the block read in play has the same layout
  (an orthonormal view, the view-projection as their product, a projection of near 1 and far 5000), the upscaler's
  shaders have the same hashes, and a 180 s run had depth and motion vectors on 10799 of 10800 DLSS frames.
  The camera is read from the copy of the uniform blocks taken at the submit call (`runtime/vk_usnap.c`); a frame
  whose block was not copied runs spatially.
- Motion vectors. The camera block holds the view-projection matrix. A small compute pass
  (`runtime/shaders/dlss_mv.comp`) reprojects every depth pixel from this frame's view-projection to the last frame's.
  These are camera-only vectors: what moves on its own (Donkey Kong, enemies, debris, water, particles) gets the motion
  of the surface behind it. DLSS rejects much of the wrong history there, but animated characters can still leave a
  faint trail or smear, most of all when the camera follows a fast character. The pass assumes the scene viewport
  covers the whole depth image; a scene drawn into part of it (a split view, a letterbox) would get wrong vectors.
  `objmv` (below) adds the objects' own motion for rigid meshes, terrain chunks and skinned characters.
- History. DLSS keeps its history from frame to frame. It starts again on the first frame, on a change of size (each
  change of the dynamic resolution recreates the DLSS feature, which can hitch), on a new scene depth image and on a
  camera cut (the camera moved more than 20 units or turned more than about 25 degrees in one frame).

A frame without the scene noted at the input size (a cutscene drawn another way, the first frame at a new size) runs
as before this change: zero motion vectors, a zero depth image, a new history. The quality mode follows the ratio of
output to input (DLAA at 1:1).

DLSS only runs where the game runs its own upscaler. `scene_res = full` (`docs/dkb-testing.md`) draws the scene at
the whole render resolution on purpose, so neither the game's upscaler nor DLSS runs then, except on update 3.2.0,
where the patch set `dkbnative` makes the game run its upscale step at that size and DLSS runs as DLAA (the same
setting runs FSR 3.1 and FSR 4 as native anti-aliasing). When the game draws the scene at the output size (in 150 s
replays on 1.0.0 with a 1920x1080 output it switched to that partway through the play, at a different point in each
run), there is no upscaler dispatch to replace and the game's picture is shown as it is.

DLSS writes into the image the game's upscaler writes, so its output size is the game's own 3D resolution, not the
window's or `output_res`. On update 3.2.0 with `scene_res = auto` and `dlss_mode = auto` (the defaults) the scene
ratio is 2.25 (`runtime/dkb_wide.c` `dkb_scene_ratio`), so the scene is `output_res` divided by 2.25 (1138x640 at
2560x1440, about the input the game's own control settled on) and DLSS writes the whole `output_res`, with no 1.5x
stretch of two thirds after it (#649); the ratio is read at start, so a change of upscaler in the menu applies to it at
the next start, and 1.0.0 is unchanged. Where the game's own upscaler runs (`upscaler = fsr` or `bilinear`) `auto` still
leaves the game's image, which on a 2560x1440 virtual display (`output_res`) is 1706x960, two
thirds of it on each side (issue #152, update 3.2.0, `dlss: Quality 1138x640 -> 1706x960`); at the default 2880x1620
that is 1920x1080; at 3840x2160 the upscaler goes 2560x1440 -> 3840x2160 and DLSS ran `Quality 2560x1440 -> 3840x2160` on 1.0.0. The frame is stretched from there to the window as with the game's upscaler, so DLSS looks soft
when the window is much larger than that image. `render_scale` is a TotK setting and does nothing here (its menu row is hidden on Bananza); the HUD's "3D scene" line and `dkb.log` (`upscaler: WxH -> WxH`) report the game's own upscaler input and output sizes instead. The game scales its 3D resolution dynamically and runs the upscaler only while that is below the output size; once it reaches the full size (easy at 1080p on a fast GPU) the line reads "no upscaler" and DLSS has nothing to upscale.
The first DLSS feature of a process loads the model and starts CUDA, about 2 s, so it is made at the title screen
(the warm-up, `dlss: NGX initialised and ...`). With `DKB_DLSS_WARM_FULL` on (the default) the warm-up makes the
feature for the size the game's upscaler writes (the virtual display with `scene_res` set, or on 3.2.0 with
`scene_res` and `dlss_mode` at `auto`; two thirds of it with the game's own upscaler on 3.2.0, as above) and the motion
pass's pipeline, and keeps both for the first upscale, which
otherwise made them in the first frame of a level: 28 ms and 11 to 12 ms on entering the Hilltop Layer (3.2.0,
`output_res` 3840x2160, RTX 5090). `dkb.log` then has `dlss: Quality WxH -> WxH, preset K` at the title screen and no
such line at the level; one at the level means the game wrote another size and the feature was made again there. The
feature stays while DLSS is the chosen upscaler, whatever the game draws in between, so entering a level again makes
none.

`dkb.log` gets a `dlss:` summary at the first frame and every 1800 frames: how many frames had depth and motion
vectors, how many ran spatially, and how many started a new history.

When anything is missing or fails (no NVIDIA GPU, no NGX core, no model next to the executable, NGX initialisation or feature
creation fails, an input larger than the output), `dkb.log` gets one line starting with `dlss:` that says why, and
the game's own upscaler runs for the rest of the run.
`DKB_DLSS_LOG=1` (`2` verbose) copies NGX's own log into `dkb.log` as `ngx:` lines; an evaluation that fails with
`0xbad00005` (an invalid parameter) is named there.

NGX's dynamic resolution has limits per mode. DLAA, Quality, Balanced and Performance take inputs from half the size a
feature is made for up to that size; Ultra Performance takes only that size. The feature for DLAA to Performance is made
for the output size, so an input below half the output (3.2.0's `dlss_mode = auto` draws the scene at 1/2.25 of it,
`ultra_performance` at 1/3) gets an Ultra Performance feature (preset L) made for exactly that input:
`dlss: Ultra Performance 1310x737 -> 2880x1620, preset L (made for inputs up to 1310x737)`. A change of that input's size
makes a new one. Up to 0.6.0 such an input failed NGX's evaluation (`dlss: evaluating DLSS failed (0xbad00005)`, NGX:
"RenderSubrect (1310x737) outside of Min (1440x810) and Max (2880x1620)") and the game's upscaler ran instead.

### Pre-tonemap linear HDR DLSS (`dlss_pre_tonemap`, `dlss_pre_tonemap_dof`)

By default (`dlss_pre_tonemap = 0` / `DKB_DLSS_PRE_TONEMAP=0`), DLSS replaces the game's post-tonemap compute upscaler near the end of post-processing (`runtime/vk_exec_draw.c`). Setting `dlss_pre_tonemap = 1` (live setting, active only when `upscaler = dlss`) moves DLSS to a pre-tonemap linear HDR injection point (`NVSDK_NGX_DLSS_Feature_Flags_IsHDR`) in `runtime/vk_dlss.c`, `runtime/vk_exec.c`, and `runtime/vk_sidecar.c`:

- **Pre-tonemap dispatch (`VK_UPSCALE_STAGE_PRE` -> `VK_UPSCALE_STAGE_POST`):** After the final linear `R11G11B10F` scene render pass and before bloom/tonemapping, `vk_dlss_record_pre_tonemap` upscales the HDR scene buffer into an output-resolution `VK_FORMAT_R16G16B16A16_SFLOAT` sidecar (`pInOutput`).
- **Output-resolution post-processing:** Subsequent bloom pyramid, tonemapping/color grading, and SMAA passes substitute output-resolution Vulkan sidecar targets (`vk_sidecar.c`), scale viewports/scissors/render areas proportionally, scale bloom blur (`vp_c3[7].xy`) and blit (`c17`) constants dynamically, and omit the `DKB_LOD_BIAS` upscale mip LOD bias (preserving the game's own `lod_bias`, `runtime/vk_texture.c`) upon leaving `VK_UPSCALE_STAGE_PRE`. At the legacy upscaler dispatch, the finished image copies directly into the game's spatial-upscale output image ahead of HUD/UI (`VK_UPSCALE_STAGE_UI`) so `vk_fsr3fi_note_picture` and frame generation receive the complete HUD-less frame.
- **DoF timing (`dlss_pre_tonemap_dof = pre|post`, default `pre`):** With `pre`, depth of field executes before DLSS at render resolution. With `post`, the fullscreen DoF2 downsample and CoC blend (`0x561ff6c3dd48ba51` / `0xdca1b893e55463ef`) are deferred until after pre-tonemap DLSS, reading `pInOutput` (`vp_c3[8].xw` scaled to output texel size) and nearest-blitted output-resolution scene depth.
- **Upscaler isolation:** `dlss_pre_tonemap = 0` or any other `upscaler` (`fsr3`, `fsr4`, `fsr`) bypasses sidecar allocation, shadow UBO scaling, and stage-scoped sampler bias changes completely. Details of pass hashes and layout offsets live in [dlss-pre-tonemap-spec.md](dlss-pre-tonemap-spec.md).

### Object motion vectors (`objmv`, issue #580)

The motion vectors are the camera's only, so what moves on its own (Donkey Kong and the other characters, the talking
rock creature's body, a turning prop, a moving platform) gets the vector of a still surface, and the upscaler smears
it: a character's face doubles under FSR 3.1. `objmv = 2` (`DKB_OBJMV`, `0|1|2|3|4|ab`, read at start, the default since 0.6.0; `0` turns it off)
gives the rigid meshes, terrain chunks and skinned characters that moved their own vectors, for DLSS, FSR 3.1 and FSR 4
alike: all three read the same motion vector image, and only its content changes. It became the default after these runs (Ryzen 7 5700X, RTX 5060 Ti, Windows, `upscaler = fsr3`): the release suite passed with it on as with it off, and in two alternating pairs of 70 s runs in 3.2.0's open world (#411's save) the pass took 0.2 ms a frame on the replay thread and 0.03 ms of GPU time, the mean stayed at 59.0 fps and the 1% low went from 54.1 to 53.3 fps. The suite's 1.0.0 scenes run no temporal upscaler, so there it only shows that nothing else changes. The vector view (`objmv = 3`) with the camera still showed Donkey Kong, swaying plants and moving props in colour and the still scene black. The replay keeps the transform of
each scene draw for one frame (`runtime/vk_objmv.c`, from the copy of the uniform blocks taken at the submit call):
rows 0-2 of a rigid or terrain draw's 256-byte object block in c4 to c7, and the whole palette of a skinned draw (its
bones' 3x4 world matrices in c4). With the setting on, that copy also keeps the regions holding these blocks and the
camera block in cached host memory, where the store reads them on the CPU. It pairs each draw with the same object's
draw in the frame before (the same index buffer, count, base vertex, shaders and target size, in draw order). After the
camera's pass, the draws whose transform changed are drawn again into the vectors with both frames' transforms and
view-projections (`runtime/vk_objmv_pass.c`; `runtime/shaders/objmv_vs.vert` for rigid and terrain draws,
`objmv_skin.vert` for skinned ones, which skins each vertex with both frames' palettes and the influences the game's
shader reads: which attributes hold the bone indices and weights comes from the shader's SPIR-V and the draw's vertex
formats). A fragment counts where its distance from the camera is within 0.2 % of the scene depth's (`objmv_fs.frag`),
so what is in front of the object, and an alpha-tested hole in it, keep their own vectors. Of a character's draws the
pass takes the one that writes depth, and for a face whose positions the game rewrites every frame (its morph targets)
it keeps last frame's positions on the GPU.

What keeps the camera's vector: a rigid or terrain pair whose object moved more than 1 world unit in one frame (in the
levels measured that was another instance of the mesh drawn in another order, or an object put elsewhere, more often
than a fast one); a skinned pair that moved more than that, unless a draw of the same mesh in the last frame lies
within reach (up to 4 units when the mesh is drawn once in each frame, else 4 times the spread of its bones, at least
1 and at most 4), and no draw of the last frame is the partner of two; a mesh drawn only blended (an eyelash or an eye
highlight, which then shows the vector of the face behind it); particles and every other draw whose transform the
store does not know; and a texture that scrolls over a still mesh (water), which no vector can describe.

`1` keeps the transforms without drawing anything (the store's cost alone), `3` also shows the vector image as colours
in place of the picture (the hue is the direction, the brightness the length, black no motion), `4` draws every rigid,
terrain and skinned draw with a partner, moved or not, and the skinned draws that write no depth too (a consistency
test: a still object must get the camera's vector), and `ab` is `2` with the pass drawn in the B blocks of `DKB_AB`
only, to compare its cost within one run. With `0` nothing of it is made, kept or run, and the camera's vectors are as
before. Without a temporal upscaler (`dlss`, `fsr3` or `fsr4`) the store notes no draw and the snapshot keeps no copy of
the object blocks and palettes, and `dkb.log` says so once ("objmv: no temporal upscaler ... the store notes no draw
until one does"). `dkb.log` has `objmv:` lines every 1800 frames and at exit: the store's draws, pairs and time on the
replay thread; from `2` on its skinned draws by the verdict of the bone rule (`taken`, or why the draw keeps the
camera's vector), those whose positions move between two buffers, and how many pairs the rule that no draw is the
partner of two changed; and the pass's draws a frame (rigid and terrain, then skinned: taken, without a partner, writing
no depth, drawn, the bytes uploaded and kept in the history) and its recording and GPU time; at exit also the pipelines
the pass made (one per position format and one per skinned vertex layout: every draw measured had RGB32F positions).
Each skinned vertex layout the bone rule meets is in the log once (`objmv: skinned vertex layout ...`).

## FSR 3.1 instead (`upscaler = fsr3`, issue #270)

`upscaler = fsr3` (read each frame, any GPU with push descriptors and the extended storage image formats) replaces the
same dispatch with AMD's FSR 3.1 temporal upscaler, `runtime/vk_fsr3.c`: the FidelityFX SDK's passes
(`runtime/third_party/fidelityfx`, built by `tools/build_shaders.py`) recorded as dispatches of our own, no AMD library.
It takes DLSS's inputs from `vk_dlss.c` (`vk_temporal_inputs`: the jitter, the scene depth and the camera motion
vectors), the near and far distances from the scene's projection, and the game's depth as it is (the passes are built
for a forward depth). A frame without a scene at the input size, or an unsupported GPU, leaves the dispatch to the game's
upscaler; `dkb.log` gets `fsr3:` lines (the passes ready, the sizes, a summary every 1800 frames, and
`fsr3: N frames, T temporal, R resets` at exit). RCAS is not used. The temporal inputs do not depend on NGX, so `fsr3` also builds and runs where NGX is not (macOS); DLSS runs on Windows and Linux.

### The reactive mask (`reactive_mask`, issue #580)

Without `objmv` the motion vectors are the camera's only, so a character that moves while the camera is still (a face
turning, a mouth talking) gets the vector of no motion, FSR keeps its old pose in the history, and the face ghosts or
smears. `reactive_mask = on` (`DKB_REACTIVE_MASK`, `off|on|view|ab`, read each frame, `off` by default) adds one compute
pass at the render size before the upscale (`runtime/vk_reactive.c`, `runtime/shaders/reactive_mask.comp`): it compares
this frame's blurred luma with the last frame's at the place the motion vector points to (and at the same pixel, which
an ordered dither fixed to the screen matches), and marks where neither matches; with `objmv` (above) the rigid meshes
and terrain that moved have their own vectors there, so the mask is left with what still has the camera's. FSR 3.1 takes
the mask as its transparency-and-composition mask, which tightens the clamp of the history to the current neighbourhood
and ends its locks there; the reactive input, which throws the history away, stays unused, as in the scene of #580 it
brought stair-stepped edges back on the moving faces. `view` shows the mask in red over the picture in grey instead of
the picture; `ab` turns the mask on in the B blocks of `DKB_AB` only, to compare both at nearly the same moment of one
run. With `off` nothing of it is made or run. `dkb.log` has a `reactive:` line at the first frame and every 1800 with
the pass's GPU time (0.02 ms a frame at 1280x720 on a Radeon RX 7900 XTX with RADV). Only FSR 3.1 takes it: the Linux
FSR 4 library tried (fsr4-vk 4.1.1) showed no visible change with either mask forced to 1 and rejects a dispatch with
both, and DLSS was not tried.
The mask's images (about 5 bytes a render pixel) go when `reactive_mask` is set to `off` while FSR 3.1 runs, and when
FSR 3.1 lets its own images go after 120 frames without being chosen (DLSS, FSR 4 or no temporal upscaler), each time
with a `reactive: ...: the WxH mask images let go` line that names the reason, `reactive: FSR 3.1 not used for 120
frames: ...`, or `reactive: no upscaler chosen for 120 frames: ...` when no temporal upscaler is chosen and FSR 3.1
holds no images of its own to let go; the next frame with the mask makes them again.

## Fetching the DLSS files with the setup

Tick "Download NVIDIA DLSS from NVIDIA" in the Bananza setup window (or run `python -m installer ... --dlss accept`; NVIDIA RTX only,
the setup does not check for the GPU). The window first shows NVIDIA's license (`LICENSE.txt` of the pinned release of
<https://github.com/NVIDIA/DLSS>, fetched from there) and fetches nothing unless you accept it. The step (`installer/dlss.py`,
`dkb_dlss`) then downloads this system's files at the tag: on Windows `lib/Windows_x86_64/rel/nvngx_dlss.dll` and
`lib/Windows_x86_64/rel/nvngx_dlssg.dll` (DLSS Frame Generation's, [dkb-framegen.md](dkb-framegen.md)), on Linux
`lib/Linux_x86_64/rel/libnvidia-ngx-dlss.so.310.9.16`. It checks each against its pinned size and SHA-256 and puts them next to
the game's executable with the license (`NVIDIA-DLSS-license.txt`). A later setup keeps them; `--dlss off` (untick) stops fetching
them and leaves the files. A failed download only warns. On macOS, for which NVIDIA publishes no DLSS, the box is not shown and the
step fetches nothing.

## FSR 4 (`upscaler = fsr4`, issue #270)

`upscaler = fsr4` (read each frame) is the same replacement with AMD's FSR 4 upscaler (4.x, the newest the library lists), `runtime/vk_fsr4.c`. It
needs AMD's library, which this project does not ship:

- Windows: take `amd_fidelityfx_loader_vk.dll` and `amd_fidelityfx_upscaler_vk.dll` from the FidelityFX SDK v2.4.0 release
  (`Kits/FidelityFX/signedbin` in <https://github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK>) and put both in one folder.
  The loader lists the upscalers the GPU can run, and FSR 4 runs where it lists a 4.x one: with v2.4.0 (FSR Upscaling
  4.1.2) the RX 9000, RX 7000 and RX 6000 series and the Ryzen AI Max, Ryzen AI 9 and Ryzen Z2 APUs, by the SDK's own
  list (`Kits/FidelityFX/docs/techniques/super-resolution-ml.md`, its timings per GPU).
  The Bananza setup can fetch them: tick "Download AMD FSR 4 from AMD" (or run `python -m installer ... --fsr4 accept`).
  The window first shows AMD's license of that SDK release, fetched from AMD's repository, and fetches nothing unless the
  user accepts it. The step (`installer/fsr4.py`, `dkb_fsr4`) then downloads both libraries from the repository at the tag,
  checks each against its pinned size and SHA-256, and puts them next to `dkb.exe` with the license
  (`AMD-FidelityFX-SDK-license.md`). The release and the hashes are pinned because AMD gives its terms per release: its
  `docs/license.md` puts what it does not list under AMD's binary-only license, and lists the signedbin libraries among
  the MIT files in v2.1.0 to v2.4.0 (v2.4.0 is the first release with the Vulkan ones). A newer release takes new hashes
  there and a new acceptance. A later setup keeps them; `--fsr4 off` (untick) stops
  fetching them and leaves the files. A failed download warns, and setup goes on with FSR 3.1. `upscaler = fsr4` stays the
  user's choice either way.
- Linux: AMD publishes no Linux library; a Vulkan FSR 4 build that exports the same entry points (`ffxCreateContext`,
  `ffxDestroyContext`, `ffxQuery`, `ffxDispatch`), such as fsr4-vk, is named `amd_fidelityfx_upscaler_vk.so` and put in
  one folder. Set `upscaler = fsr4` in `dkb.ini` before the start: such a library records with descriptor buffers, so the
  device enables `VK_EXT_descriptor_buffer` (only when the GPU has it, and only for this setting with the library found).
  Without the extension the library refuses its context and `dkb.log` says so.
  The device also enables `VK_KHR_compute_shader_derivatives` with `computeDerivativeGroupLinear` when both are
  supported. The fsr4-vk 4.1.1 INT8 and Auto providers fall back to FSR 3.1 if this feature was left disabled.
  This library is the upscaler only. AMD's frame generation (`frame_gen_by = fsr4`) loads no library: it runs a pack,
  which the Linux setup makes from AMD's frame generation DLL file (docs/dkb-framegen.md). Whether it runs with
  `upscaler = fsr3` and no such library on the machine is not yet run.

The folder is the one `fsr_dir` names (in `dkb.ini`), and when the library is not there the folder of the program (`dkb.exe`
or `dkb`). `dkb.log` has `fsr4: loaded <path>` for the file that was taken.

The inputs are the same as the other temporal upscalers' (`vk_temporal_inputs`), but the library cannot take them as the game
has them: the scene depth is a D24S8 image and the colour may hold a NaN, which would stay in its history. One small pass
(`runtime/shaders/fsr4_prep.comp`) makes, at the render size, the colour as RGBA16F (a NaN is 0, nothing is negative or above
64000), the depth as `1 - d` in R32F and the camera motion vectors cropped to the render size. The library is told the depth is
reversed (`FFX_UPSCALE_ENABLE_DEPTH_INVERTED`) and, when the projection's far plane is at infinity, as the game's is,
`FFX_UPSCALE_ENABLE_DEPTH_INFINITE`, with the true near and far distances from the projection; the context is made again if
that changes. A reversed projection is not used (the game's upscaler runs for it). The library writes an RGBA16F picture at
the output size and FSR 3.1's output pass writes it into the game's output image. On Linux a 1x1 exposure texture of 1 is given
to the library, as a Vulkan FSR 4 build wants one when AMD's own exposure is not used. `dkb.log` has `fsr4: input pass in use:
...` at the first frame, naming the formats, the sizes, the near and far distances and whether the far plane is infinite.

The colour is taken as perceptual when it is not a float or sRGB format; the setting `FSR4_LDR = 1` (`DKB_FSR4_LDR` in the
environment, read at start) takes it as perceptual up to 1 whatever its format, for diagnosing a washed-out or too dark picture.

A context is never destroyed while a submission may still use it: when the output size changes and no slot for the old context
is free, FSR 4 skips that frame (the game's upscaler runs) and tries again on the next.

With no library, a failed load, or no 4.x provider (as on NVIDIA), `dkb.log` gets one `fsr4:` line saying why and the FSR 3.1
path above runs instead, as does a dispatch that fails. The API headers are in `runtime/third_party/ffx_api`.

## Intel XeSS (`upscaler = xess`, Windows)

`upscaler = xess` (read each frame) is the same replacement with Intel's XeSS Super Resolution, `runtime/vk_xess.c`.
Nothing of Intel's is in the repository or the release: put `libxess.dll` from the XeSS SDK
(https://github.com/intel/xess/releases, `bin/libxess.dll` of `XeSS_SDK_<version>.zip`; Intel's licence lets it be
redistributed unmodified with its notice) next to `dkb.exe`. `dkb.log` then has `xess: loaded <path>, XeSS SR <version>`.
XeSS runs on any GPU with the Vulkan features it asks for: natively on Intel Arc, through its DP4a path elsewhere. It
asks for `VK_EXT_mutable_descriptor_type`, which the device enables wherever it has it, so the upscaler can be changed
while the game runs.

The inputs are the ones FSR 4 takes, through FSR 4's input pass: colour RGBA16F, depth 1 - d in R32F
(`XESS_INIT_FLAG_INVERTED_DEPTH`) and the camera motion vectors in render pixels towards the frame before. The jitter is
passed as DLSS takes it; the other sign was a little softer on the Hilltop Layer's floor. The quality preset is the
first of XeSS 1.3's whose range of output over render size covers the frame's (Ultra Quality up to 1.5, Quality 1.7,
Balanced 2.0, Performance 2.3, Ultra Performance 3.0; the SR guide's "Dynamic Input Resolution"), and the context is
made again when the game's dynamic resolution goes past it or the output size changes. The first context is made, and
its pipelines built on Intel's threads, a frame after XeSS is chosen, so the first scene does not stall (782 ms without
that, 9 ms with it). Every call into the library is made on the replay thread, and those that may use the queue
(xessVKInit uploads its weights) hold the queue lock. The library must be XeSS SR 1.3 to 2.x, whose structures
`vk_xess.c` restates. The picture goes into the game's output image through FSR 3.1's output pass.

On the Hilltop Layer with a 1920x1080 scene upscaled to 2880x1620 (RTX 5060 Ti), the whole frame's GPU time was 5.68 ms
with FSR 3.1, 6.10 ms with DLSS and 7.40 ms with XeSS 2.0.2. With no `libxess.dll`, a failed load or a failed context or
dispatch, `dkb.log` gets one `xess:` line and FSR 3.1 runs instead. Its images and context stay until the game closes
when another upscaler is chosen.

## When an upscaler is not chosen

An upscaler the Upscaler row (or `upscaler` in `dkb.ini`) no longer chooses gives back what it holds about 120 frames
(2 s at 60 fps) after it was last chosen, once the GPU is done with it (`runtime/temporal_idle.h` for the rule,
`vk_dlss.c` `vk_temporal_idle_tick` for where each upscaler is asked; the rule is Longshot's, commit `e314e2b7`). One
`dkb.log` line says what went, and the next upscale with that upscaler makes it again:

- `dlss: not used for 120 frames: its feature let go; ...`: NGX's feature, with its model memory and history (making it
  again takes about 80 ms of one frame).
- `fsr3: not used for 120 frames: its images let go; ...`: FSR 3.1's internal images (about 40 to 60 MB at 1280x800, some
  320 MB at 4K). Its pipelines and constants stay, so no shader is built again.
- `fsr4: not used for 120 frames: its images and AMD's context let go; ...`: the input pass's colour, depth and motion
  images, the output image and the exposure image (freed once the GPU is done with them), and AMD's context with the
  library's own images, destroyed as a change of the output size destroys it. The DLLs (or the library) stay loaded and so
  does the input pass's pipeline; the images and the context are made again at the next FSR 4 frame, and the
  `fsr4: FSR ... made for outputs of WxH` line shows the context.
- `temporal: no upscaler chosen for 120 frames: the motion-vector and depth images let go; ...`: the images the three
  upscalers share, once none of them is chosen.

An upscaler that is still chosen keeps everything, however long the game runs no upscale (loading screens, or a 3D scene
drawn at the output size): making it again at each area's first frame would stall every entry. Frame interpolation
(`frame_gen_by = fsr3`, `vk_fsr3fi.c`) keeps its images: it is made and used on the present thread, which a release from
the replay thread would race, and it is not covered by this.

To check it, set `upscaler = fsr3`, play a few seconds, then choose `fsr` (or the game's own upscaler) in the menu or with
`DKB_MENU_TEST_SET`: about two seconds later the `fsr3: not used ...` line and the `temporal: ...` one follow.
