# Building from source

Windows 10 or later, an x86-64 CPU with AVX2, and a GPU with Vulkan 1.3 and `VK_EXT_external_memory_host`. Allow about
60 GB for the work folder. Extraction wants about 55 GB free while it runs and keeps about 35 GB afterwards.

Players who only want to play can use the [installer](installer.md) instead: it builds the game on their machine
without this toolchain.

## Toolchain

Versions are the ones the build was verified with; newer patch releases are fine.

| Tool | Version | Install | Used for |
|---|---|---|---|
| MSYS2 UCRT64 | clang/lld 23.1.3 | msys2.org installer to `C:\msys64`, packages below | compiling the generated C and the runtime |
| Visual Studio Build Tools | 2026, C++ workload, Windows SDK 10.0.26100 | winget `Microsoft.VisualStudio.BuildTools` with `--add Microsoft.VisualStudio.Workload.VCTools --includeRecommended` | the linker .NET NativeAOT calls |
| .NET SDK | 10.0 | winget `Microsoft.DotNet.SDK.10` | the shader translator (`dkb_xlate.exe`) |
| Vulkan SDK | 1.4.363 | winget `KhronosGroup.VulkanSDK` | validation layers, `vulkaninfo` |
| uv | 0.13 | standalone installer from astral.sh | the two Python environments |
| hactool | 1.4.0 @ `1d64a83` | `.venv\Scripts\python tools\build_hactool.py`, see below | NCA and update extraction |

MSYS2 packages, after `pacman -Syuu` (run it twice; the first pass updates the core and exits):

```sh
pacman -S --needed --noconfirm mingw-w64-ucrt-x86_64-{clang,lld,ninja,gcc,make,pkgconf,sdl3,opus,libvpx,zstd,vulkan-devel,\
vulkan-memory-allocator,vulkan-validation-layers,shaderc,spirv-tools} base-devel git unzip
```

`ffmpeg` from MSYS2 is a GPLv3 build and is never linked; the movies go through libvpx.

PATH:

- Add `C:\Program Files (x86)\Microsoft Visual Studio\Installer` to the user PATH: NativeAOT needs `vswhere.exe`, or
  the publish fails at the link step (MSB3073).
- Another `cmake` or `ninja` earlier on PATH (a 32-bit winlibs MinGW, for example) is picked up by accident. The build
  scripts call Ninja from `C:\msys64\ucrt64\bin` themselves; from a shell, put `C:\msys64\ucrt64\bin` first.

### hactool

`tools/build_hactool.py` fetches SciresM/hactool at `1d64a83` into `toolchain\src\hactool`, applies the three patches in
`tools/hactool/` and builds a static `toolchain\hactool\hactool.exe` with MSYS2 UCRT64 gcc (a few seconds):

- `portable.patch`: the parts of MacNativeGames' `build_hactool()` that run on Windows, the `MNG_TITLE_KEYS` variable and
  the two BKTR fixes in `nca.c` for the subsection table padding and the subsection layout of newer cumulative updates;
- `unicode.patch`: a manifest with `<activeCodePage>UTF-8</activeCodePage>`, so paths under a non-ASCII user profile
  reach it intact;
- `mbedtls-asm-clobbers.patch`: the `memory` and `cc` clobbers the bundled mbedtls 2.6.1's x86-64 multiply asm lacks.
  Without them a clang build (the Linux release) fails every RSA signature check and the update merge stops.

hactool reads `-k <prod.keys>`; MSYS2 shells set `HOME`, which hides its default key location, so pass `-k` there.

## Build

From the repository root, in PowerShell. Every step that depends on the game version takes it as `<ver>`: `v143` for
1.4.3, `v121` for 1.2.1 or `v111` for 1.1.1. The tools default to `v121` when `--version` is left out. Saves load on any
of them.

1. Python environments (once). `.venv` runs the lifter and the build; `.venv-py314` runs the extraction scripts, which
   need the stdlib `compression.zstd` of Python 3.14:

   ```powershell
   uv venv --python 3.12 .venv
   uv pip install --python .venv/Scripts/python.exe -r tools/requirements.txt
   uv venv --python 3.14 .venv-py314
   uv pip install --python .venv-py314/Scripts/python.exe -r tools/requirements-py314.txt
   ```

2. Copy `config.example.toml` to `config.local.toml` and set the paths to your base game, the update and your console's
   keys file. `config.local.toml` is ignored by git. The tools read the keys file themselves.

3. Extract and verify. This writes `build\extracted\v0` (1.0.0) and `build\extracted\<ver>` for each update in
   `updates`, identified by its hash; a hash mismatch stops the run:

   ```powershell
   .venv-py314\Scripts\python tools\extract.py
   ```

4. Shader translator (once; no game files). This publishes `build\xlate\dkb_xlate.exe`:

   ```powershell
   .venv\Scripts\python tools\build_xlate.py
   ```

5. Lift the modules to C, write the RomFS overlay (the frame-rate fix), then compile and link
   `build\<ver>\dkb.exe`:

   ```powershell
   .venv\Scripts\python recomp\gen.py --exefs build\extracted\<ver>\exefs --out generated\<ver> --patches recomp\patches-<ver>.txt
   .venv-py314\Scripts\python tools\make_romfs_patches.py --version <ver>
   .venv\Scripts\python tools\build_game.py --version <ver>
   ```

   Lifting takes about 15 s, a clean compile about 200 s on 24 threads; later builds recompile only what changed.
   A compiler cache in front of clang shortens it further: with `SCCACHE` set to an sccache executable, `build_game.py`
   writes it into the ninja file ahead of `cc`, and every lift rewrites the generated chunks with the same contents, so
   a second build of the same version hits all of their objects:

   ```powershell
   $env:SCCACHE = "path\to\sccache.exe"
   .venv\Scripts\python tools\build_game.py --version <ver>
   ```
   `--patches` builds in the frame-rate, resolution and other patch sets, switchable at run time. The link copies
   `SDL3.dll`, `libiconv-2.dll` and `libopus-0.dll` next to the exe.
   For Xbox button prompts, run `make_romfs_patches.py` once more with `--xbox-prompts`: it writes
   `build\<ver>\romfs-patches-xbox` ([controls.md](controls.md), "Xbox button prompts"); `build_game.py` copies it next
   to `dkb.exe` like `romfs-patches`.

6. Prepare the shaders (once per build folder and translator). It needs `refs\MacNativeGames` (`tools\fetch_refs.sh`)
   for the shared shader list:

   ```powershell
   .venv-py314\Scripts\python tools\prepare_shaders.py build\<ver> --version <ver>
   ```

   Without this step the first launch compiles shaders and pipelines during play and stutters until the caches fill.
   The AMD driver keeps its pipeline cache per exe path and holds a limited amount: preparing another build folder can
   evict this one's. `dkb.exe --warm-shaders` rebuilds it from the shader cache.

7. Run. The game keeps running when its window loses the focus (`assume_focus = 1` in `dkb.ini`, the default; the
   Game tab switches it). With 0 it pauses, as it does on the Switch when Home is pressed.

   ```powershell
   build\<ver>\dkb.exe
   ```

Settings live in `dkb.ini` next to `dkb.exe` ([dkb.ini.example](../dkb.ini.example) lists them). Saves go to
`build\profile` for `v121` and `build\profile-<ver>` for other versions (`build_game.py --profile` changes it).

### Portable folder

`.venv\Scripts\python tools\package_build.py --version <ver>` writes `build\<ver>-portable`, which runs on another of
your machines without MSYS2, Python or .NET. `romfs.bin` stays out unless you pass `--with-romfs`; otherwise put it in
`romfs\` next to the exe or point `DKB_ROMFS` at its folder. Run `dkb.exe --prepare-shaders` once in the copied
folder. The folder holds code and data derived from your game: for your own machines only.

## Linux (in progress)

The runtime builds and runs on x86-64 Linux with a window, input and menu on SDL3 (`*_sdl.c`) in place of the Win32
files (`*_win.c`); `runtime/platform/linux.c` implements `platform.h`. Status: the selftest and the probes pass; 1.2.1
plays at 60 fps on RADV (RX 7800 XT) and NVIDIA (RTX 3060); 1.4.3 builds, probes and plays on RADV (RX 6600, and the
Vega 7 of a Ryzen 5 4600G at about 34 fps). Long play sessions and the Steam Deck itself are not verified yet.

AArch64 Linux builds the same way (`setup.sh` fetches the linux-arm64 .NET SDK and uv when they are missing; Arch Linux
ARM has no `dotnet-sdk` package). The CPU code is the macOS port's (`fp_arm.h`, the AArch64 paths of `simd.h`), and
`linux.c` carries the AArch64 fiber switch, the fault handler reading the ESR record of the signal frame, and
`plat_intr_return` loading the interrupted registers through `rt_sigreturn` (`kernel.c` `kern_ap_stub` is shared with
macOS). Host pages larger than the guest's 4 KiB (16 KiB on Apple silicon) get the most permissive protection of their
guest pages, as on macOS; the write watch reports and resets whole host pages, and sealed pages (`DKB_WB_LAZY`) are off
there. Verified on an M4 Max (Arch Linux ARM, aurora kernel 7.3, Honeykrisp/Mesa, Vulkan 1.4): 3.2.0 built from a `.nup`
and played for about 10 minutes, mostly at about 60 fps, with 7028 asynchronous preemptions and a clean exit. The
AppImage built on that machine (`tools/make_release_linux.py`, docs/installer.md "Linux release") installed 3.2.0 from
the same `.nup` with its own toolchain in about 6 minutes; that game passed `--selftest` and played.

Requirements:

- Linux 6.7 or later: the write watch uses userfaultfd write protection with `PAGEMAP_SCAN`. SteamOS 3.8 qualifies.
  On 6.10 or later its queries take the kernel's cheaper path (`DKB_WW_FAST`, [dkb-testing.md](dkb-testing.md)).
- A Vulkan 1.3 driver with `VK_EXT_external_memory_host` (RADV, NVIDIA).
- A newer Mesa than the system's can run the game alone: set `vulkan_driver` in `dkb.ini` to its ICD file (for example
  `vulkan_driver = ~/.local/mesa/share/vulkan/icd.d/radeon_icd.x86_64.json`) in place of a wrapper script
  ([dkb-testing.md](dkb-testing.md), `DKB_VULKAN_DRIVER`).
- Packages on Arch:

  ```sh
  pacman -S --needed clang lld ninja make sdl3 opus libvpx zstd vulkan-headers vulkan-icd-loader \
      vulkan-validation-layers shaderc spirv-tools dotnet-sdk uv git tk
  ```

  `tk` is for the setup window (`installer.gui`): Arch's `python` package leaves Tcl/Tk out, and without it the window
  stops at `libtk8.6.so: cannot open shared object file` (#712).

  Vulkan Memory Allocator is a single header (AUR `vulkan-memory-allocator`). Without it, `build_game.py` fetches the
  version the Windows release pins (3.4.0) into `toolchain/vma/` on first use and checks its hash.

- Packages on Fedora 44 (verified by building Bananza 1.0.0 in a Fedora 44 toolbx container):

  ```sh
  sudo dnf install --skip-unavailable clang lld ninja-build make SDL3-devel opus-devel libvpx-devel \
      libzstd-devel vulkan-headers vulkan-loader-devel vulkan-validation-layers vulkan-tools spirv-tools \
      libstdc++-static dotnet-sdk-10.0 uv git
  ```

  `libstdc++-static` is the easy one to miss: the Linux link line carries `-l:libstdc++.a`, and Fedora's
  `libstdc++` package ships only the 32-bit static library, so without it the link stops at
  `unable to find library -l:libstdc++.a`. VMA is the same story as on Arch. Fedora 44 ships no Python 3.12,
  so `uv python install 3.12` comes before `uv venv --python 3.12 .venv` in the step above.

  NativeAOT needs nothing extra there: `dotnet publish -r linux-x64 -p:PublishAot=true` finds the system
  `clang` and `lld` and links the shader translator without `--llvm` or `--sysroot`.

The steps are the Windows ones with POSIX paths: `.venv/bin/python` in place of `.venv\Scripts\python`, and `dkb` in
place of `dkb.exe`. `build_game.py` takes clang, lld and Ninja from PATH (or the ones in `<dir>/bin` with
`--toolchain <dir>`) and links against the system libraries, with `libstdc++` static and an `$ORIGIN` rpath;
`build_hactool.py` builds `hactool` with make. `tools/prepare_shaders.py` reads the shader list from
`refs/MacNativeGames` at `origin/HEAD`, which must be the pinned commit with its history (the list format changed later).

The probes open a window, so from an SSH session they need the desktop session's display, or they stop at `gpu 0
skipped: no graphics+compute+present queue family`: on Wayland `XDG_RUNTIME_DIR=/run/user/$(id -u)
WAYLAND_DISPLAY=wayland-1 SDL_VIDEODRIVER=wayland` (the socket name is in `$XDG_RUNTIME_DIR`), on X11 `DISPLAY=:0`.

Memory: on Windows the GPU imports guest memory and `GetWriteWatch` tracks the CPU's writes to it. On Linux,
re-protecting imported memory invalidates the driver's userptr buffer on every submit (about 1.3 ms per 16 MiB on
amdgpu; NVIDIA's driver re-protects without that cost, so it keeps importing, see `vk_memory.c` `mirror_mode`). The
pin faults each page once at import. Elsewhere each CPU-visible pool therefore gets a
host-visible copy (shadow storage, `runtime/vk_memory.c`): the pages the CPU wrote go in before each submit, and the GPU's
writes come back at its fence. In play that costs about 0.2 ms a frame and doubles the memory of those pools (about
1.1 GB). `DKB_SHADOW=1` turns it on under Windows too. The Steam Deck's RADV has `VK_EXT_external_memory_host` as
well: the shadow copies are chosen for the measured cost above, not for a missing extension.

NVIDIA's proprietary driver imports the pools as on Windows, and there the shadow copies are off by default
(`DKB_SHADOW=1` turns them on). On 3.2.0, in a level of the first save, they cost the submitting thread about
4.2 ms a frame (2,100 pools, about 10 MiB copied in and 7 MiB back a frame), all inside the replay. Without them the
replay went from 8.6-8.9 ms to 4.4-4.7 ms a frame and the scene held 60 fps (`docs/dkb-testing.md`, `DKB_SHADOW`). The
write watch still sees every CPU write: a write clears the page's protection through the page tables whether or not
the driver pinned the page, and `DKB_MEMORY=verify` found no mirror page that differed from guest memory.

The Deck's GPU (Van Gogh) has no native ASTC, so its textures go through the compute decoder (`runtime/vk_astc.c`,
`DKB_ASTC`) as on desktop AMD GPUs without it; frame times measured there include it.

## macOS (in progress)

The runtime builds and runs on Apple Silicon with MoltenVK, so the Vulkan back end is unchanged and SPIR-V reaches
Metal through the portability driver. The window, input and menu are the SDL3 ones (`*_sdl.c`) and
`runtime/platform/darwin.c` implements `platform.h`. Status: the selftest and the device probe pass, and the game boots
to the mode select at about 60 fps on an M4 (16 GB). Play is not verified, and the terrain is missing: Metal has no
geometry stage, so draws that need one are skipped (see below).

Requirements:

- macOS 14.4 or later on Apple Silicon. The locks use `os_sync_wait_on_address` (new in 14.4), and the sections and
  the window thread arrangement assume arm64.
- A Vulkan 1.3 driver: MoltenVK 1.4 or later (`VK_KHR_portability_enumeration` and `VK_KHR_portability_subset`).
- Packages:

  ```sh
  brew install llvm ninja sdl3 molten-vk vulkan-headers vulkan-loader opus libvpx zstd spirv-cross
  ```

  Homebrew's LLVM supplies Clang and `llvm-ar` (the build picks `/opt/homebrew/opt/llvm/bin` when it exists); Apple's
  Clang is not used. Homebrew ships no Vulkan Memory Allocator header, so `build_game.py` fetches the pinned 3.4.0 copy
  into `toolchain/vma/` as it does on Linux.
- The .NET 10 SDK for the shader translator.

The steps are the Windows ones with POSIX paths; `tools/build_xlate.py` builds `build/xlate/dkb_xlate` for
`osx-<machine>`, since NativeAOT targets the host OS only. `build_game.py` links against `/opt/homebrew/lib` and puts
`@executable_path` first on the rpath, so a release can carry its own `libMoltenVK.dylib`.

Memory: macOS has no write watch (nothing like `GetWriteWatch` or userfaultfd's write protection), so the CPU's writes
to imported guest memory are not tracked and textures are checked by a content hash instead (`DKB_TEX_HASH`, on by
default); the startup log says so once. A texture whose hash matched its last upload's has its 2 MiB regions made
read-only (`vk_memory.c` `vk_mem_freeze_hint`), and while they stay frozen its checks skip the hash; the first CPU write
faults and thaws the region, which then waits longer each time before it is frozen again. The runtime
therefore uses import mode (uniform memory, which Apple silicon has) with the shadow copies off, `DKB_SHADOW=1`
overrides that.

Address space: the modules stay at `0x7000000000`, as the generated code requires, and macOS maps nothing between
63 GiB and 448 GiB. The stack and heap block and the alias region therefore sit above the modules, in the 448-512 GiB
window, found by `plat_mem_reserve_in` with `mach_vm_region`: libmalloc has reservations of its own in there, so the
block goes first and the alias region takes the largest hole left, 10 to 16 GiB, which the log reports when it is not
the full 16. When even 10 GiB does not fit, the process re-executes itself and tries a fresh layout (the log says how
often it did). `DKB_MEM_HOLES=1` makes the platform print the window's holes every time a reservation does not fit.

Geometry stages: MoltenVK reports no `geometryShader`, so the device is accepted anyway. A draw whose pipeline needs
the stage runs as three passes instead (`vk_exec_draw.c` `gs_fallback`, `spirv_gs_fallback.c`): the vertex stage runs
once per vertex as points with rasterization off and writes its outputs to a host storage buffer; the geometry stage,
rewritten to a compute stage of one invocation per triangle, reads them, makes its storage writes and stores the
positions it emits; then those triangles are drawn into the depth target with the draw's own depth state. A run of
such draws shares one end of the render pass (`gs_flush`, `DKB_GS_BATCH`): its vertex passes are made in the open
pass, then every dispatch, then every depth pass in the pass opened again. That is what draws the destructible terrain
on Metal; see docs/maxwell.md "No geometry stage". `DKB_GS_FALLBACK=0` skips those
draws once with a log line, as before.

Upscaler: the game's own compute upscaler (the dispatch that scales the graded frame to the output size; one variant
for the fixed resolution of the intro, one for the dynamic resolution of play) gives wrong results on Metal, a dark red
and blue picture with blocks, for a reason not found yet. As a workaround, on MoltenVK only, those dispatches are
replaced by a linear blit of their input (`vk_exec_draw.c` `mvk_upscale_blit`; matched by SPIR-V hash, NVN 2 origin or, for
variants neither list knows such as 3.2.0's dynamic-resolution one, by the dispatch's shape, `game_upscaler`): the picture is right, without the game's
reconstruction and sharpening. `DKB_MVK_UPSCALE_BLIT=0` runs the shaders instead.

Metal back end (in progress, issue 151): `DKB_GPU=metal` selects a native Metal 4 back end (`runtime/mtl_*.m`,
Objective-C with ARC, built on macOS only and linked with Metal, QuartzCore and Foundation). It needs macOS 26 or later
on Apple silicon and ends the process with a message otherwise. Building it needs the macOS 26 SDK (Xcode 26 or its
command line tools): with an older SDK the `mtl_*.m` files compile empty (`DKB_METAL4` in `gfx.h`), the game runs on
MoltenVK, and `DKB_GPU=metal` says why it cannot start. It replays the game's command stream into Metal 4
command buffers on a thread of its own (`mtl_exec.m`, which reads the stream as the Vulkan replay does; `mtl_backend.m`
queues the game's submissions for it, `DKB_REPLAY_ASYNC=0` replays on the submitting thread), and commits a long
submission in pieces so the GPU starts on it while the rest is replayed. It keeps the pools as Metal buffers over the
guest's own memory (`mtl_memory.m`: Apple silicon's memory is unified, so they need no copies) and the textures in a
cache keyed like Vulkan's (`mtl_texture.m`), and presents to the window's `CAMetalLayer` (SDL's Metal view) with the
present's colour adjustment, window scaling filter (FSR 1, Catmull-Rom, Lanczos, sharpening), SMAA and CRT filters
from the Vulkan present's own shaders (`mtl_post.m`), and the in-game menu and performance overlay drawn from ImGui's
draw lists (`mtl_menu.m`). Occlusion counts and conditional rendering are replayed. On an M4 at 1080p the first area
runs at about 32 fps (31 ms a frame, 27 ms of it GPU time; `DKB_TRACE=perf` gives both). Draws that need a geometry
stage are dropped, as they are on MoltenVK, so the destructible terrain is missing; HDR output is not there yet. Its
shaders go through the same SPIR-V rewrites as Vulkan's (`gfx_spirv.c`), then SPIRV-Cross (Homebrew's `spirv-cross`,
linked statically) to Metal shading language with one argument buffer per stage (`mtl_shader.m`); its pipelines read
the NVN state as `vk_pipeline.c` does (`mtl_pipeline.m`). Every render pipeline play builds is recorded in
`pipeline-keys.bin` (the Vulkan back end's format), and at the next boot background threads build all recorded
pipelines and compute shaders (`mtl_tools.m`; `DKB_PIPE_PREBUILD=0` skips it). `DKB_GPU=metal build/dkb100/dkb
--warm-shaders` builds them all in the foreground and reports what fails; `DKB_MTL_DUMP=<folder>` writes each stage's
MSL there. MoltenVK (`DKB_GPU=vulkan`, the default) is unchanged and stays the default until the Metal back end matches it.

## Checks

`.venv\Scripts\python tools\test.py` runs every check listed in `tests\manifest.toml` that this machine can run, and
names the missing tool or device for each one it skips. Tiers: 0 Python only, 1 host toolchain (Clang, SPIR-V tools,
the translator), 2 a Vulkan device, 3 your dump or your build of the game. The default is `--tier 0-2`; add
`--tier 0-3` for the game-file checks, `--area geometry` or test names to narrow it, `--changed` for the tests mapped
to the files changed since a revision, `--list` to see what would run, and `--tools` to see where each tool was found.

The release scenario suite (`python tools\scenario.py --suite release`, [dkb-testing.md](dkb-testing.md)) needs your saves and a GPU: run it locally before a tag.
Tool paths come from `--set name=path`, `DKB_TEST_<NAME>`, or a `[tools]` table in `test.local.toml` (ignored by git),
else the MSYS2 UCRT64 defaults. Logs go to `build\test\runner\<name>.log` and the summary to
`build\test\runner\report.json`; `--junit FILE` writes JUnit XML. A new test gets an entry in the manifest; a test that
fails today for a known reason gets `known_failure`, so it shows as XFAIL until it passes.

Tier 3 executable probes default to `build/dkb100/dkb.exe` on Windows. When testing another build, pass
`--set game_exe=build/<name>/dkb.exe` and, if applicable, `--set xlate=build/<name>/dkb_xlate.exe`; otherwise the
probes can test an older executable than the one just built.

Before a commit:

- `python tools/check_content.py --staged`: nothing game-derived is staged. CI runs the same check;
  `git config core.hooksPath .githooks` runs it before each local commit.
- `build\<ver>\dkb.exe --selftest`: layout, dispatch table and host-function registry, without game files.

The lifter (`recomp/`) and the CPU headers (`runtime/cpu.h`, `runtime/simd.h`) are checked against Unicorn. Every lifter
change passes these, all run with `.venv`:

| Test | Checks | Game files |
|---|---|---|
| `tests\diff\lift.py` | instructions sampled from the extracted modules; `--coverage` lists every word the lifter rejects or traps | yes |
| `tests\diff\simd.py` | the whole FP/SIMD encoding space | no |
| `tests\diff\atomic.py` | exclusive load/store sequences and ARMv8.1 atomics | no |
| `tests\diff\func.py` | whole functions as the generator emits them, loops, jump tables and calls included (calls go to a stub that checks the registers at the call) | yes |
| `tests\flags_check.py` | the function-local flag helpers of `runtime\cpu.h` against its packed ones | no |
| `tests\excl_mt.py` | the exclusive monitor helpers under contention and ABA, on several threads | no |
| `tests\codec_abi_test.py`, `tests\jcms_abi_test.py`, `tests\system_services_test.py`, `tests\nvn_version_test.py` | the `nn::codec` VP9 ABI, the Jcms peripheral stubs, the system service host bindings and the NVN minor version per target | no |
| `tests\input_script_test.py --cc <clang>` | the scripted input parser and scheduler (`runtime/input_script.c`) on synthetic clocks: ticks, timed events, holds, mixed scripts, the landing summary | no |
| `tests\report_test.py --cc <clang>` | the bug report zip writer (`runtime/report.c`): stored entries, CRCs, the central directory, the home folder replaced by `~` | no |
| `tests\mods_test.py --cc <clang>` | the mod manager scan (`runtime/mods.c`) on synthetic mod folders and a fake RomFS: the four layouts, the loose mod, `mod.toml`, order and disabled lists, per-path winners and counts | no |
| `tests\cfg_profile_test.py --cc <clang>` | the handheld profile matcher (`cfg_profile_match` in `runtime/cfg.c`) on every known firmware ID, near misses and empty strings; `PROFILE_CHECK=1 DKB_DEVICE_PROFILE=ally build/tests/cfg-profile/cfg-profile.exe` prints a profile's values | no |
| `tests\fg_pace_test.py --cc <clang>` | the pacing arithmetic of the frame generation (`runtime/fg_pace.h`) on a synthetic clock: the interval average, its clamps, the hitch rule, even spacing | no |
| `tests\aoc_romfs_test.py --cc <clang>` | the add-on content reader on synthetic TOTKRFS1 packs: bad and unsorted indexes, EOF reads, handle table, unmount and remount, `ListAddOnContent` paging | no |
| `tests\texture_written_late_test.py --cc <clang> --deps <runtime deps>` | the texture marking a helper part defers to its join (`vk_texture_gpu_written_late`), with a game thread's release before and after it, and the pending mirror copy count (`range_add`, `vk_mem_mirror_pending`); `--source-root <checkout>` runs it on another tree | no |
| `tests\lowend_bench_test.py` | `tools\lowend_bench.py` `parse_log` on a synthetic perf log (the tool itself runs `dkb.exe` pinned to N cores and prints a before/after table) | no |
| `tests\layout_neutral_runtime_test.py` | no file under `runtime\` names a module base or size: the prebuilt library is linked at install time against the `modules.c` generated for the user's game (`--runtime-lib`), so the layout must come from `rt_layout`, never from `layout.h` | no |
| `tests\jumptables_check.py` | `recomp/jumptables.py` against a Unicorn oracle; must report 0 disagreements, on 1.4.3 too | yes |

Runtime probes, each a mode of `dkb.exe` (the list is at the top of `runtime/main.c`): `--probe-kernel`,
`--probe-vkexec`, `--probe-nvn-tex` and `--probe-shader` cover most runtime changes. `--probe-shader` and the draw
part of `--probe-vkexec` translate shaders of the census below: they look for `build/<ver>/shaders/jobs.json` of the
exe's own version first, then of the other one. On macOS a probe that opens a window needs a desktop session, because
the SDL video driver initialises on the process's main thread.

Shaders: `.venv-py314\Scripts\python tools\shader_census.py --version <ver> --translate` extracts every Maxwell shader
to `build\<ver>\shaders\` and runs it through the translator and `spirv-val`; failure groups go to `failures.txt`.
`tools\xlate_smoke.py` checks the translator alone, without game files.

## Reverse engineering (optional)

- Ghidra 12.1.2 with Adubbz's Ghidra-Switch-Loader in `toolchain\ghidra\` (JDK 21) opens the game modules (NSO).
- `tools\fetch_refs.sh` clones the upstream projects this port builds on into `refs\`, read-only.
