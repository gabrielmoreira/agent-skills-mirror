# Mods

DKB Recomp reads mods from the `mods` folder next to `dkb.exe`, which the game creates at its first start and RecompLauncher's Open Mods Folder button opens (`DKB_ROMFS_MODS`, or `romfs_mods` in `dkb.ini`, names
another folder; `DKB_ROMFS_MODS=0` turns mods off). A mod replaces files of the game's RomFS or adds new ones. Nothing
from a mod goes in the repository: mods are yours, the game is yours, and the repository holds neither.

## Folders

Every folder directly under `mods` is one mod. The exception is a folder named like a top-level folder of the game's
RomFS: it and any plain file lying in `mods` itself form the "loose files" mod, so installs from before the mod manager
(`mods/Sound/Resource/Foo.bwav` replacing `Sound/Resource/Foo.bwav`) keep working. The loose mod always has the lowest
priority and cannot be switched off.

Inside a mod folder the RomFS root is the first of these that exists:

1. `<mod>/romfs/` (the layout Eden and yuzu use in `load/<title id>/<mod>/romfs`);
2. `<mod>/atmosphere/contents/<title id>/romfs/`;
3. `<mod>/contents/<title id>/romfs/`;
4. the mod folder itself, its files mirroring the RomFS root (`mod.toml` and an `exefs` folder there are not RomFS files).

A file's path below the root is its RomFS path. A path the RomFS has is replaced, one it lacks is added. Compressed
files (`.zs` and the like) must keep the game's own format: the game opens them as it always does, so a replacement has
to be compressed the same way. Files are not checked against anything; a mod that breaks the game is the mod's problem.

A folder with a `manifest.tsv` in `mods` itself is still read as a checked overlay (`romfs.c`, "Overlays") and not as mods.

## mod.toml

Optional, in the mod folder. Plain `key = "value"` lines; `name`, `author`, `version` and `description` are read and
anything else is ignored (it is not parsed as full TOML). The name shown defaults to the folder's name.

```
name = "Gold Banana"
author = "someone"
version = "1.0"
description = "Banana models in gold."
```

## Priority and conflicts

`mods_order` in `dkb.ini` lists folder names, comma-separated, highest priority first. Mods not listed follow
alphabetically, and the loose mod is last. `mods_disabled` lists folders that stay off. For each path the enabled mod of
the highest priority wins. The log has a line per mod (`RomFS mods: <name> (<folder>): N files (R replace, A add), C
overridden by higher mods`) and the first 16 conflicts (`RomFS mods: conflict <path>: <winner> over <loser>`).

## The menu

F1 > Mods lists the mods in priority order. Click a mod or press A to switch it on or off; the left and right arrows (the
D-pad too) move it up or down in the order. Each row says the author, the version, the number of files, the conflicts
and, for a mod with code patches, that setup applies them. Changes apply at the next start. "Open mods folder" creates
the folder when it is missing and shows it.

## Code patches (exefs)

A mod can patch the game's code in the formats Switch emulators use. Patches are not applied at run time (the game is
recompiled C): setup applies them to a copy of the ExeFS before it generates the C, then builds the game from that. The
log says `mods: <mod> has code patches (exefs); setup applies them`.

Where the files go (any of these, in each mod):

- `<mod>/exefs/`, also `<mod>/atmosphere/contents/<title id>/exefs/` and `<mod>/contents/<title id>/exefs/`;
- `<mod>/atmosphere/exefs_patches/<patch name>/` (Atmosphère's layout).

Formats:

- IPS (`PATCH` ... `EOF`) and IPS32 (`IPS32` ... `EEOF`), named `<build id>.ips`: the build id of the module the patch is
  for, in hex. The name may leave off the trailing zero digits, as the emulators allow.
- IPSwitch text patches (`.pchtxt`): `@nsobid-<build id>`, `@enabled` and `@disabled` blocks, `@flag offset_shift`,
  `@stop`, lines `OFFSET VALUE` with hex bytes (in the order written) or a quoted string, `//` and `#` comments.

Offsets are Eden's: they count from the start of the NSO, whose header is 0x100 bytes, so code at module offset `X`
is at `X + 0x100` in an IPS file (a `.pchtxt` usually says `@flag offset_shift 0x100` and lists module offsets).

How setup applies them:

- The enabled mods apply from the lowest priority to the highest, so the highest wins where bytes overlap. Turn a patch
  off by disabling its mod (F1 > Mods, or `mods_disabled`) and running setup again. Setup remembers the patch set (file
  names, contents, order); when it changes, setup generates the C and builds the game again, which takes the whole
  build time. An unchanged set keeps the build.
- The installed ExeFS is never changed; the patched copy lives in setup's work folder.
- A patch file that cannot apply is skipped with a warning, and the rest still apply (a file never half applies):
  a build id that matches no module of this game version, a module setup does not compile (only `main`, `sdk` and, with `mod_code`, the mods' `subsdk`s), a
  broken file or one over 16 MiB, a write outside the module image or in a gap or `.bss`, a write across two segments,
  or a write that changes an instruction the game's own patch table (`recomp/patches-*.txt`) patches, since the
  generator checks those words. A whole replacement `main` or `sdk` in an `exefs` folder is not supported either (the
  setup says so).
- Writes into `.text`, `.rodata` and `.data` all work: setup gives the lifter the patched code, and bakes every write
  into the game, which copies them into the module's memory right after it loads the original ExeFS (the log says
  `loader: N mod patch writes applied to <module>`). That is how a patch that changes a constant the code loads, a
  string or a table takes effect. A write onto a slot that has a relocation is overwritten by the relocation.
- Setup logs each applied file with its number of writes and bytes.
- A patch cannot grow the module: the size is fixed.
- A patch inside an `sdk` function the runtime replaces with its own (`runtime/hostfn.c`, `HOST_OVERRIDE`) does nothing:
  the call never reaches the game's code.
- `mods_order` and `mods_disabled` are read as the game reads them: the environment (`DKB_MODS_ORDER`,
  `DKB_MODS_DISABLED`) first, then `dkb.ini`, where the last line of a key wins.
- A zip with patches is unpacked first (see below), so its patches count in the same run.

## Added modules (subsdk)

A mod may ship `subsdk0` to `subsdk9` NSO files in any of the `exefs` folders above. They run only with `mod_code = 1`
in `dkb.ini` (or `DKB_MOD_CODE=1`), off by default: set it, then run setup again. Without it setup skips them with a
warning, and a build that has them does not load them. With it, setup copies them to
`mod-exefs/` in the install folder, compiles them into the game and loads them between `main` and `sdk`. Their
`DT_INIT` runs before `main`'s, which makes the vtables read-only, so a mod can still hook them. Two mods with the same name: the higher priority wins. Patches apply to them by build id.
Adding, changing or disabling one takes another setup run. A module that cannot be read, or takes more than
16 MiB of memory, is skipped with a warning.

`main`'s data also stays writable while such a module is loaded, for hooks written during play.

**Code hooks do not work.** The game is compiled ahead of time, so a module that rewrites `main`'s or `sdk`'s code while
it runs (exlaunch and Skyline style mods) has no effect on what executes, and may stop the game at start when it asks
the kernel for something the runtime lacks.

## Zip files

Mod sites ship .zip files and the game has no inflate, so setup unpacks them. Drop the zip in `mods/` and run setup (or the launcher's update), or run `python -m installer --dest <install folder> --add-mod Foo.zip` (repeatable), which copies the zip into `mods/` and unpacks it without rebuilding anything.

- `mods/Foo.zip` becomes `mods/Foo/`. When every entry sits under one top-level folder other than `romfs`, `exefs`, `atmosphere` or `contents`, that folder is stripped (`Foo/romfs/...` becomes `mods/Foo/romfs/...`).
- It is unpacked into a temporary folder inside `mods/` and renamed at the end, so an error leaves no half folder.
- The zip then moves to `mods/.zips/`: it is kept, and not unpacked again.
- A zip is refused (and stays in `mods/`, with a warning in the setup log) when an entry has an absolute path, a drive letter, a `..` part or is a symlink, when it holds more than 200,000 entries or 8 GiB unpacked, or when it is empty or broken.
- When `mods/<zip name>/` already exists the zip is skipped with a warning; delete the folder to unpack again.
