# DKB Recomp plan

Goal: *Donkey Kong Bananza* (Switch 2, base 1.0.0) playable on Windows as a static recompilation, built on
[TotK Recomp](https://github.com/valentderah/totk-pc-recomp). No game files in the repository: each user dumps their
own cartridge and the build runs on their machine.

Known input: the base ExeFS has `main` (md5 f68752f5…, the binary GRAnimated/DKBananza's BinSync uses) and `sdk`, no
`subsdk0`. Update 3.2.0 (title version 458752) is a second target with its own ExeFS hashes and patch table
(`dkb458752`). The RomFS is about 19 GB.

Each phase ends in a milestone someone else can check. The order follows the critical path.

## F0 — CPU: lifter and build (done)

- The TotK lifter runs on Bananza: 133,806 functions in `main`, 46,255 in `sdk`.
- ARMv8.3 instructions the Switch 2 code uses (commit 3941578): `retab`/`retaa`/`braa`/`blraa` as branches without
  authentication, `ldapr*` as `ldar*`, PAC hints as NOP. Each new class has a differential test against Unicorn.
- **Milestone reached:** all of `main` and `sdk` lift with no unsupported instruction, compile and link.

## F1 — OS: Horizon on Switch 2 (done)

- NSO loader for Switch 2 modules (RELR, MOD0), TLS, memory layout, `main.npdm`.
- TotK Recomp's host (threads, IPC, file system and RomFS, time, account, applet) with the Switch 2 `GetInfo` ids,
  the 9 GiB memory pool, `IAudioDevice` 19-21, `IAudioRenderer` 12-14 and the Switch 2 `oe`/`vi`/`account` calls.
- **Milestone reached:** the game leaves `nnMain`, mounts the RomFS and reaches its first NVN call.

## F2 — NVN 2 with a null renderer (done)

- NVN 2 bootstrap and proc table read from the game's own `sdk` (the driver is linked into the game, as on Switch 1).
  529 of the 700 entry points share NVN 1's names; the 171 new ones are listed in
  [bananza-nvn-new-procs.txt](bananza-nvn-new-procs.txt).
- With `DKB_GPU=null` the main loop runs at 20 fps, audio plays and controller input arrives.
- **Milestone reached:** the game loop runs without a picture.

## F3 — Shaders: Ampere to SPIR-V (done for the first scene)

- Eglantine's Ampere-to-Maxwell lowering (`runtime/third_party/eglantine/`, GPL) runs at `nvnProgramSetShaders`. Its
  output goes to TotK Recomp's Maxwell translator (Ryujinx's, `tools/xlate/`) and comes out as SPIR-V.
- Fixes on top of Eglantine are marked "DKB Recomp" in its files. Translator fixes are patches in
  `tools/xlate/patches/`. Notes: [bananza-shaders.md](bananza-shaders.md).
- **Milestone reached:** every shader of the first 3D scene lowers and translates (4,820 of 4,820 stages).

## F4 — Vulkan back end (done for the first scene)

- NVN 2 compute constant bank c0 packed per program from the control section counts. Shared memory size read from
  the control. Bank 17 holds the Switch 2 blit parameters.
- Every single-sample colour texture can be used as a storage image, because NVN 2 does not ask for it.
- **Milestone reached:** the title screen and the tutorial cave render (2,600 frames, 0 validation errors).

## F5 — Playable (done)

- [x] Controller input in the menu and in gameplay (walking, punching). Keyboard and mouse come from TotK Recomp's
      input layer ([controls.md](controls.md)).
- [x] Audio: the game's audio renderer (REV15) mixes on the host and plays through SDL3. In a 90 s tutorial run,
      `DKB_TRACE=audio` measured an RMS of 0.02 to 0.04 and peaks up to 0.41 once gameplay starts, with no underrun
      or overrun.
- [x] Tutorial guide movies: `nn::codec` VP9 decoding on the host with libvpx (`runtime/ov_codec.c`).
- [ ] GPU fault (an invalid instruction pointer; the freeze was the same fault, 86fb7cc) right after the first guide
      movie frame. It is the first draw of one instanced light-quad vertex shader, and its fragment stage (one of the
      123 that read a storage buffer at c0+0x530) does not matter. Its fragment code, its data and rasterisation are
      ruled out; leaving out only the draw command passes. Leaving out that shader moves the fault to another vertex
      shader of the same light-quad family. Seen on NVIDIA 617.14 (a crash inside the driver's shader compiler),
      617.42 and 621.01. Mitigated (84a8f7d, `DKB_FIX_VS_FAULT`): the quads with ten instance streams are skipped on
      NVIDIA. The later fault (about 2 runs in 4, also with synchronous pipeline builds) follows one more quad of the
      same shape, NVN 2 vertex stage cae0ef8e9fe9147f, which is skipped too (6da41ba): 0 faults in 6 runs of 600 s
      since. The cause is still open: its vertex input and SPIR-V match quads that never fault. [#9]
- [x] Partial stencil clears (write mask other than 0xff): a full-screen triangle replaces only the masked bits (#36,
      by monsterlag).
- [x] `nvnCommandBufferPush{Graphics,Compute}Constants`: recorded (33628c7). Graphics root table 0 is bank 24, read by
      the full-screen blits, which now get the pushed `{1/w, 1/h, w, h}`. Compute root tables sit in the packed c0
      after its 16-byte head, each padded to 16 bytes, with the word counts from the shader control (#20, by
      monsterlag): the upscaler's two image rectangles are root table 0, pushed by the game. [#2]
- [x] Colour grading: the 3D LUT is filled (8x8x8 R11G11B10F, checked in the mining tunnel); the empty LUT was an old build. [#4]
- [ ] Some textures look blocky (checkerboard rocks) [#5]: the deswizzle now uses the Switch 2 GOB layout, which fixes the gold rock in the tutorial cave; the other rock surfaces still need a check.
- [x] Getting past the tutorial cave. [#7] Players now get through several layers (-101, floor 200, Glacier,
      Layer 500, Tempest); what still stops them is tracked in F6.
- [ ] Destructible terrain renders black. [#45] Its indirect records are now reset on the host in replay order
      (#48, `DKB_FIX_INDIRECT_RESET`), which should also end the garbage arguments behind the respawn stall in
      #10 (not retested yet). The index counts come from the geometry stage, still to be lowered and run. Ordinary
      geometry shaders now translate and cache under an explicit topology contract (#49, #50), and replay behind
      `DKB_EXPERIMENTAL_GEOMETRY=1` (#52). The translator also accepts a portable passthrough subset (#54). The
      terrain's geometry stage is passthrough, and the replay still rejects it until #55 lands.
- [x] Saves: the game writes `progress.sav`, `caption.sav` and `config.sav` as it plays, and a later run on the same
      profile offers Continue and resumes at the last checkpoint (the mining tunnel of the tutorial).
- [x] Performance in the tutorial: the game picks its own present interval (1 to 3 vsyncs) from how long its frames
  take. A profile of the render thread found the #9 skip's stage-name lookup taking 72 % of it (fixed in d5fd595), and
  the host's hold of each present until its display time made the job workers' mid-frame GPU reads wait for vsync
  (off for Bananza since 69d51d0). A 600 s run of the scripted test now runs at 59.4 to 60.0 fps in every minute after
  the first. Other areas and other GPUs are not measured yet.
- [ ] Testing on other GPUs. [#3]
- [x] Installer on TotK Recomp's model (`docs/installer.md`, #19): from the user's base 1.0.0 ExeFS and RomFS folders
      it packs the RomFS, builds the shader translator, lifts with the patch table and builds `dkb100`, run from this
      checkout with the documented toolchain. A release package is not made yet. [#8]

Issues: [#2] [#3] [#4] [#5] [#7] [#8] [#9]; the whole list is the
[roadmap](https://github.com/Lucas-blip-png/dkb-pc-recomp/issues/10). The progress so far, by date:
[devlog.md](devlog.md).

[#2]: https://github.com/Lucas-blip-png/dkb-pc-recomp/issues/2
[#3]: https://github.com/Lucas-blip-png/dkb-pc-recomp/issues/3
[#4]: https://github.com/Lucas-blip-png/dkb-pc-recomp/issues/4
[#5]: https://github.com/Lucas-blip-png/dkb-pc-recomp/issues/5
[#7]: https://github.com/Lucas-blip-png/dkb-pc-recomp/issues/7
[#8]: https://github.com/Lucas-blip-png/dkb-pc-recomp/issues/8
[#9]: https://github.com/Lucas-blip-png/dkb-pc-recomp/issues/9
- **Milestone (met):** play from the start to the end of the first level without a crash.
- [x] Installer and releases 0.1.0 to 0.3.0.
- [x] Update 3.2.0 support.
- [x] Linux and macOS preview packages (RecompLauncher sets them up).
- [x] Own DLSS inputs (`upscaler = dlss`).
- [x] HDR experiment.
- [x] Frame generation experiment.
- [x] Replay helper threads and sliced passes.
- [x] Lazy heap knob (`DKB_HEAP_LAZY`).

## F6 — Stability (in progress)

- [ ] Guest crashes with a report and no reproduction yet: #126 (the Lagoon to Hilltop tunnel), #642 and #573 (one
  player, two spots in the same game update loop reading an object that was already freed).
- [x] #411 (Emerald Rush record merge above 240 fps): the real-time step ceiling stops at 240 fps; the challenge plays
  at a steady 240 fps here at 640x360 (2bd6ad43). Waiting for the reporters' confirmation.
- [ ] GPU hangs on drivers nobody here has: AMD, Intel and other NVIDIA cards (#3), Adreno X1 on Windows on ARM (#691,
  64-lane subgroups).
- [x] Validation errors from a depth-compare sampler on an R32_SFLOAT view used by a draw: draws now sample a depth twin, as compute passes did (2201ec6). The first level runs with 0 validation errors.

## F7 — Performance (in progress)

- [ ] CPUs with 4 to 6 threads (#141, #652, #657). The Hilltop Layer on a 5700X held to 4 logical processors runs at
  55 fps, against 37 to 41 in November, and its slow windows are now the game's own CPU work, not the replay
  ([docs/dkb-lowend.md](dkb-lowend.md)).
- [x] `DKB_REPLAY_THREADS` default chosen by core count (4 from 8 logical processors).
- [x] `DKB_HEAP_LAZY` on by default on Windows.

## F8 — Image (in progress)

- [ ] Stray particles, sparks and orange droplets on RADV (#524, #571): the particle compute shaders, clean on NVIDIA
  and in an emulator on the same Steam Deck.
- [ ] Surfaces: the Forbidden Layer map (#558), a broken rock model (#448).
- [ ] Whole-screen cyan or orange haze for a moment on an RTX 3060 Laptop (#450); the reporter's 0.6.0 recording is
  clean here, a `mirror_staged = 0` A/B is asked.

## F9 — Platforms (in progress)

- [x] Handhelds: device profiles beside the Steam Deck's for the ROG Ally and Ally X, Legion Go and Go S and MSI Claw,
  found from the firmware's product name (0.6.0).
- [ ] Apple silicon: the native Metal back end (#151, `DKB_GPU=metal`, first steps in 0.6.0); MoltenVK stays the
  default until it matches it.
- [x] Reading the RomFS straight from the `.nup` files, with no `romfs.bin` (#545, `--romfs-in-place` with a `.nup`).
- [x] Setup on Linux when the temporary folder's path has a space (#702).
- [ ] More game languages in the settings menu (#677).

## F10 — Mods and debugging (done in 0.6.0)

- [x] A mod manager in F1, Switch-layout mods, code patches (`.pchtxt`, IPS) applied before the lifter runs.
- [x] A bug report zip from F1, repro recording as a scenario, a debug page in F1, scenario batches with a baseline.

0.6.0 was released on 7 December 2026.

## 0.7.0 (released 12 December)

Picture options (ambient occlusion, FXAA, XeSS, draw distance, high-resolution and far shadows, Minimal HUD #704),
upscalers (the DLSS model #727, DLSS on 3.2.0 at `dlss_mode = auto`, DLSS on Linux #715, AMD's FSR 4 frame generation
on Linux #713 and #714), NVIDIA Reflex, the "Match monitor" limit and 59.94 Hz pacing, music volume, the regional and
Thai game languages (#677), the DualSense speaker volume (#729), the RomFS read from `.nup` files (#545), and the
setup fixes for Linux (#702, #712) and macOS (#695, #708). The release notes credit each pull request.

Measured and left as it is: on 4 logical processors the Hilltop's limit is the game's own main loop and job workers;
the recorder thread on or off and the job workers' short sleeps spun, yielded or put on the OS timer all land at 55.6
to 56.8 fps (#141). The dynamic HUD of #704 has no safe per-frame point on the HUD's thread yet.

## 0.7.1 (released 17 December)

A patch on 0.7.0: the dynamic HUD (#704), the trigger threshold (#743), the vibration sliders on RenHDrum (#747),
RecompLauncher's Play (#756), the add-on content as a folder, Italian in setup, the Groove Layer flicker (#744),
ultrawide ambient occlusion (#759), RADV's unwritten colour components (#524), the MoltenVK batching crash (#708) and
the Steam Deck's uv and .NET fetch. Patch releases 0.7.x follow as fixes land; 0.8.0 waits on the owner. 1.0.0 is the
game played from start to end.

## 0.7.3 (23 December)

A patch on 0.7.1 about updates and the launcher: the setup keeps its work folder beside the install and compiles only
what changed (an update went from 682 s to 52-58 s on a 5700X), the launcher asks before each update and checks every
6 hours, a Settings page for dkb.ini and the DLC folder in the setup form (#778), the Italian menu, and log lines for
the audio output device (#762) and AMD's GPU resets (#776). Since then: the 56 RecompLauncher achievements (#796 to
#806), every language the game ships (#799), the output that is opened again when it stops asking for sound (#808),
Reflex 2 Frame Warp (#746) and AArch64 Linux (#777). 0.7.2 was prepared and never published; 0.7.3 carries it, with
frame rate limits above 120 (#813), a dead zone per stick (#809) and more setup workers (#811).

## 0.7.4 (1 January 2027)

A patch on 0.7.3, whose sound restart closed the game after about 20 minutes with RenHDrum (#821): also the visibility
list's 256 entries (#818), the inline fused multiply-add of a build without AVX2 (#842), triggers that follow DK's
animations (#834), the HUD's meter, consumables, whistle and opacity (#704), stereoscopic 3D (#816), mods' own modules
behind `mod_code` (#836), the wardrobe's ambient occlusion and list strips (#825, #830), the real-time step by default
(#859: a late frame no longer locks the game to 30 fps), repeated file reads on a PC out of memory (#851), slices
waited for on Intel (#814), RenHDrum 0.9.1 (#854)
and a shipped list of pipelines that setup prepares (#861).

## 0.8.0

The open crashes (#126, #642, #573, #707) from the players' recordings, the AMD particles (#524, #571), the #450 haze
from the reporter's constant blocks, RomFS reads that wait on a short system (#706: read ahead
off the game's thread, or keep the small files it rereads in memory) and the next Metal steps (#151).

## Later

- NVN 2 calls the host accepts and does not record (`runtime/nvn_api_nvn2.c`, `NVN2_NOT_RECORDED`): mesh shaders,
  variable-rate shading, ray tracing, device command buffers. None of 658 runs since 0.6.0 (every layer) called one;
  each is still logged on its first call (#6, closed).
- `upscaler = dlss` (docs/dkb-dlss.md) makes its own inputs, per-object motion vectors (`objmv`) and FSR 3.1 exist.
  Still missing: DLSS where the game renders at the output size and skips its upscaler.
- Draw distance and shadow quality: done. The decoration's `FarClipDistance` is RomFS data
  (`ClusteredRendering/ModelSettings.alsarc.zs`, nxnative's finding), so `draw_distance` rebuilds that archive at start
  (romfs.c draw_overlay); the clipping and model LOD parameters looked at before decide nothing. The sun's shadow map
  is sized at 1.0.0 main+0x71cbc from a base of 2048 times the dynamic resolution's ratio; `shadow_high` doubles the base
  (patch set shadowhi). The Env `.bgsdw` parameters are the cloud shadow's and the shadow pass costs 0.1 ms, so there is
  no lower setting worth having. The reach is `shadow_far` (patch set shadowfar): the far end of each view's cascade
  split list, filled from the settings' +0x1ae8 (350 m) in three functions, is doubled. Forcing that list's entries
  showed it decides where shadows stop; the RomFS copies of the values (`gsys.bgmsconf`) and the Env `ShadowPrePass`
  far fade do not. Still open: the far
  LOD of the voxel terrain itself. XeSS is in (`upscaler = xess`).
- Read and adapt Longshot 4.0's Rust code (Team MagicBean, GPL-3.0, https://git.magicbean.dev/MagicBeanDev/Longshot,
  released 6 December 2026). Its new builder, `longshot-builder`, lifts, compiles and packs the game files: a build after
  a small change takes 5 to 10 s, fresh builds are 3.5x faster, and the output fell from 26 GB to 1.6 GB. Its game-side
  core and mod API moved to Rust too, with TypeScript mods that reload while the game runs (experimental). Here,
  regenerating one version's C takes about 100 s before the compile. First step: a `refs/` checkout and a reading of
  how the builder makes rebuilds incremental; whether what we take stays Rust or becomes C and Python is decided after.

## Alongside

- Symbols in [GRAnimated/DKBananza](https://github.com/GRAnimated/DKBananza) (nerve names, BinSync), which help debug
  every phase.
- Following Eden, oboromi, NeXo2 and any other NVN 2 work, and crediting what is used.

## Rules

- Nothing from the game in git: no ExeFS, RomFS, generated C, extracted shaders or screenshots with game assets.
- Licences: see [AGENTS.md](../AGENTS.md), "Reusing code".
- Small pull requests, one topic each, with honest numbers.
