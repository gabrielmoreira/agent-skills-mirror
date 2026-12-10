#!/usr/bin/env python3
"""Check a Steam release before uploading: SteamPipe build scripts, the files each depot
ships, and store/library artwork. Standard library only. Uploads nothing.

Checks:
  * app_build / depot_build .vdf files: syntax, AppID, ContentRoot, depots, missing depot
    scripts, SetLive "default" (not allowed), Preview/Local builds, BuildOutput inside ContentRoot
  * FileMapping entries that match nothing, files in ContentRoot no depot uploads
    (Recursive is off unless set), missing InstallScript files
  * shipped files that shouldn't ship: steam_appid.txt, debug symbols (.pdb, .dSYM, .debug),
    Unity *_DoNotShip / *_ButDontShipItWithYourGame folders, logs and OS junk
  * no executable in any depot
  * --assets DIR: capsule, library, screenshot and icon sizes and formats, old pre-2024 capsule
    sizes Steam no longer accepts, a library logo without transparency, missing required art

Usage:
  python steam_check.py SCRIPTS [SCRIPTS ...] [--assets DIR] [--json] [--max N]
  python steam_check.py --build DIR [--assets DIR]
SCRIPTS is an app_build_*.vdf file or a folder that contains them.
Exit code: 0 = no errors, 1 = errors, 2 = nothing to check.
"""
from __future__ import annotations

import argparse
import fnmatch
import json
import os
import re
import struct
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

EXE_EXT = {".exe", ".x86_64", ".x86_32", ".x86", ".arm64", ".sh", ".bat"}
EXE_MAGIC = (b"\x7fELF", b"\xcf\xfa\xed\xfe", b"\xce\xfa\xed\xfe", b"\xfe\xed\xfa\xcf", b"\xca\xfe\xba\xbe")
DEBUG_EXT = {".pdb", ".debug", ".sym", ".dsym"}
JUNK_NAMES = {".ds_store", "thumbs.db", "desktop.ini"}
JUNK_EXT = {".log", ".tmp", ".bak"}
JUNK_DIRS = {".git", ".svn", "__macosx", ".vs", ".idea"}
DO_NOT_SHIP = re.compile(r"(_BurstDebugInformation_DoNotShip|_BackUpThisFolder_ButDontShipItWithYourGame)$", re.I)

# Store and library artwork, from partner.steamgames.com/doc/store/assets (sizes since August 2024).
ART = {
    (920, 430): "header capsule",
    (462, 174): "small capsule",
    (1232, 706): "main capsule",
    (748, 896): "vertical capsule",
    (1438, 810): "page background",
    (600, 900): "library capsule",
    (3840, 1240): "library hero",
    (184, 184): "app icon",
}
# The pre-August-2024 capsule sizes were exactly half; Steam no longer accepts them.
OLD_ART = {(w // 2, h // 2): (w, h) for (w, h), name in ART.items()
           if name in ("header capsule", "small capsule", "main capsule", "vertical capsule")}
REQUIRED_ART = ["header capsule", "small capsule", "main capsule", "vertical capsule", "library capsule",
                "library hero", "library logo", "app icon", "shortcut icon"]
MIN_SCREENSHOTS = 5


@dataclass
class Finding:
    severity: str
    code: str
    path: str
    message: str
    line: int | None = None
    depot: str | None = None


@dataclass
class Depot:
    id: str
    script: str
    root: Path
    files: dict[str, Path] = field(default_factory=dict)   # depot path -> local file
    excluded: set[Path] = field(default_factory=set)        # matched by a mapping, dropped by FileExclusion

    @property
    def label(self) -> str:
        return f"Depot {self.id}" if self.id.isdigit() else "The build folder"


# ---------------------------------------------------------------- VDF (KeyValues text)

class VdfError(Exception):
    def __init__(self, msg: str, line: int):
        super().__init__(msg)
        self.line = line


def vdf_tokens(text: str):
    """Yield (kind, value, line). Quoted strings have no escapes: SteamPipe paths end in '\\"'."""
    i, n, line = 0, len(text), 1
    while i < n:
        c = text[i]
        if c == "\n":
            line += 1
            i += 1
        elif c.isspace():
            i += 1
        elif text.startswith("//", i):
            j = text.find("\n", i)
            i = n if j < 0 else j
        elif c in "{}":
            yield c, c, line
            i += 1
        elif c == '"':
            j = text.find('"', i + 1)
            if j < 0:
                raise VdfError("unterminated quoted string", line)
            yield "str", text[i + 1:j], line
            line += text.count("\n", i, j)
            i = j + 1
        elif c == "[":  # platform conditional like [$WIN32]
            j = text.find("]", i)
            i = n if j < 0 else j + 1
        else:
            j = i
            while j < n and not text[j].isspace() and text[j] not in '{}"':
                j += 1
            yield "str", text[i:j], line
            i = j


def vdf_parse(text: str) -> list:
    """Parse to nested lists of (key, value, line); value is a str or a list."""
    root: list = []
    stack = [root]
    key = None
    for kind, val, line in vdf_tokens(text):
        if kind == "}":
            if key is not None:
                raise VdfError(f"key '{key[0]}' has no value", key[1])
            if len(stack) == 1:
                raise VdfError("unexpected '}'", line)
            stack.pop()
        elif key is None:
            if kind == "{":
                raise VdfError("'{' without a key", line)
            key = (val, line)
        elif kind == "{":
            block: list = []
            stack[-1].append((key[0], block, key[1]))
            stack.append(block)
            key = None
        else:
            stack[-1].append((key[0], val, key[1]))
            key = None
    if key is not None:
        raise VdfError(f"key '{key[0]}' has no value", key[1])
    if len(stack) > 1:
        raise VdfError("missing '}' at end of file", text.count("\n") + 1)
    return root


def kv_get(block: list, key: str, default=None):
    return next((v for k, v, _ in block if k.lower() == key.lower()), default)


def kv_all(block: list, key: str) -> list:
    return [(v, ln) for k, v, ln in block if k.lower() == key.lower()]


def kv_line(block: list, key: str) -> int | None:
    return next((ln for k, _, ln in block if k.lower() == key.lower()), None)


def script_path(base: Path, value: str) -> Path:
    """Resolve a path written in a build script (Windows backslashes) relative to base."""
    v = value.strip().replace("\\", "/")
    p = Path(v)
    if re.match(r"^[A-Za-z]:/", v) and os.name != "nt":
        return p  # a Windows drive path on another OS: report it as written
    return (p if p.is_absolute() else base / v).resolve()


# ---------------------------------------------------------------- file mapping

def all_files(root: Path) -> list[Path]:
    out = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames.sort()
        out += [Path(dirpath) / f for f in sorted(filenames)]
    return out


def mapping_files(root: Path, local: str, recursive: bool) -> list[Path]:
    pat = local.replace("\\", "/").strip().strip("/")
    if pat in ("", "."):
        pat = "*"
    dir_part, _, name_pat = pat.rpartition("/")
    if any(ch in dir_part for ch in "*?"):
        rx = pat.lower()
        return [f for f in all_files(root) if fnmatch.fnmatchcase(f.relative_to(root).as_posix().lower(), rx)]
    base = root / dir_part if dir_part else root
    if not base.is_dir():
        return []
    if not any(ch in name_pat for ch in "*?") and (base / name_pat).is_dir():
        return all_files(base / name_pat)  # a folder named without a wildcard
    if recursive:
        cands = all_files(base)
    else:
        cands = sorted(p for p in base.iterdir() if p.is_file())
    return [f for f in cands if fnmatch.fnmatchcase(f.name.lower(), name_pat.lower())]


def excluded(rel: str, patterns: list[str]) -> bool:
    rel_l = rel.lower()
    for p in patterns:
        p = p.replace("\\", "/").strip().strip("/").lower()
        target = rel_l if "/" in p else rel_l.rsplit("/", 1)[-1]
        # A wildcard also spans folders, so "*_DoNotShip*" excludes everything inside such a folder.
        if fnmatch.fnmatchcase(target, p) or fnmatch.fnmatchcase(rel_l, p):
            return True
    return False


def is_executable(path: Path) -> bool:
    if path.suffix.lower() in EXE_EXT or ".app/contents/macos/" in path.as_posix().lower():
        return True
    try:
        with path.open("rb") as fh:
            return fh.read(4) in EXE_MAGIC
    except OSError:
        return False


# ---------------------------------------------------------------- build scripts

def load_vdf(path: Path, rel, findings: list[Finding]) -> list | None:
    try:
        return vdf_parse(path.read_text(encoding="utf-8-sig", errors="replace"))
    except VdfError as e:
        findings.append(Finding("error", "vdf-syntax", rel(path), f"{e}. steamcmd can't read this script.", e.line))
    except OSError as e:
        findings.append(Finding("error", "vdf-syntax", rel(path), str(e)))
    return None


def build_depot(depot_id: str, block: list, script: Path, default_root: Path, rel,
                findings: list[Finding]) -> Depot | None:
    sp = rel(script)
    root = script_path(script.parent, kv_get(block, "ContentRoot")) if isinstance(kv_get(block, "ContentRoot"), str) else default_root
    depot = Depot(depot_id, sp, root)
    if not root.is_dir():
        findings.append(Finding("error", "content-root-missing", sp, f"Depot ContentRoot {rel(root)} doesn't exist.",
                                kv_line(block, "ContentRoot"), depot_id))
        return depot
    mappings = [m for m, _ in kv_all(block, "FileMapping") if isinstance(m, list)]
    if not mappings:
        findings.append(Finding("error", "no-file-mapping", sp, "Depot has no FileMapping, so it uploads nothing.",
                                None, depot_id))
        return depot
    exclusions = [v for v, _ in kv_all(block, "FileExclusion") if isinstance(v, str)]
    for m, line in kv_all(block, "FileMapping"):
        if not isinstance(m, list):
            continue
        local = kv_get(m, "LocalPath", "")
        dpath = (kv_get(m, "DepotPath", ".") or ".").replace("\\", "/").strip("/")
        recursive = str(kv_get(m, "Recursive", "0")).strip() == "1"
        matched = mapping_files(root, local, recursive)
        if not matched:
            findings.append(Finding("error", "mapping-matches-nothing", sp,
                                    f"FileMapping LocalPath '{local}' matches no files under {rel(root)}.", line, depot_id))
        pat_dir = local.replace("\\", "/").strip().strip("/").rpartition("/")[0]
        base = root / pat_dir if pat_dir and not any(ch in pat_dir for ch in "*?") else root
        for f in matched:
            rel_root = f.relative_to(root).as_posix()
            if excluded(rel_root, exclusions):
                depot.excluded.add(f.resolve())
                continue
            sub = f.relative_to(base).as_posix() if f.is_relative_to(base) else rel_root
            dp = sub if dpath in ("", ".") else f"{dpath}/{sub}"
            depot.files.setdefault(dp, f)
    inst = kv_get(block, "InstallScript")
    if isinstance(inst, str) and inst.strip() and not script_path(root, inst).is_file():
        findings.append(Finding("error", "installscript-missing", sp, f"InstallScript '{inst}' doesn't exist under ContentRoot.",
                                kv_line(block, "InstallScript"), depot_id))
    for fp, line in kv_all(block, "FileProperties"):
        if isinstance(fp, list):
            lp = kv_get(fp, "LocalPath", "")
            if lp and not mapping_files(root, lp, True):
                findings.append(Finding("warning", "fileproperties-matches-nothing", sp,
                                        f"FileProperties LocalPath '{lp}' matches no files.", line, depot_id))
    return depot


def check_app_script(path: Path, rel, findings: list[Finding]) -> tuple[dict, list[Depot]]:
    sp = rel(path)
    tree = load_vdf(path, rel, findings)
    info = {"script": sp, "app_id": None, "content_root": None, "set_live": None}
    if tree is None:
        return info, []
    app = kv_get(tree, "AppBuild")
    if not isinstance(app, list):
        findings.append(Finding("error", "not-app-build", sp, "No \"AppBuild\" block. Pass the app_build script to steamcmd, not a depot script."))
        return info, []
    app_id = kv_get(app, "AppID")
    info["app_id"] = app_id
    if not isinstance(app_id, str) or not app_id.strip().isdigit():
        findings.append(Finding("error", "bad-appid", sp, f"AppID is {app_id!r}; it must be your app's number.", kv_line(app, "AppID")))
    cr = kv_get(app, "ContentRoot")
    root = script_path(path.parent, cr) if isinstance(cr, str) and cr.strip() else path.parent
    info["content_root"] = rel(root)
    if not isinstance(cr, str) or not cr.strip():
        findings.append(Finding("warning", "no-content-root", sp, "No ContentRoot; paths resolve from the script's folder. "
                                "Set it explicitly (absolute, or relative to this script)."))
    elif not root.is_dir():
        findings.append(Finding("error", "content-root-missing", sp,
                                f"ContentRoot '{cr}' resolves to {rel(root)}, which doesn't exist. It is relative to the script file.",
                                kv_line(app, "ContentRoot")))
    out = kv_get(app, "BuildOutput")
    out_path = script_path(path.parent, out) if isinstance(out, str) and out.strip() else None
    if out_path and root.is_dir() and out_path.is_relative_to(root.resolve()):
        findings.append(Finding("warning", "output-inside-content", sp,
                                "BuildOutput is inside ContentRoot, so logs, manifests and chunk caches can end up in the next upload. "
                                "Move it outside the content folder.", kv_line(app, "BuildOutput")))
    live = kv_get(app, "SetLive")
    info["set_live"] = live
    if isinstance(live, str) and live.strip().lower() == "default":
        findings.append(Finding("error", "setlive-default", sp,
                                "SetLive is \"default\". SteamPipe can't set the default branch live automatically; set a beta "
                                "branch here and make the build live on default in the App Admin panel.", kv_line(app, "SetLive")))
    if str(kv_get(app, "Preview", "0")).strip() == "1":
        findings.append(Finding("info", "preview-build", sp, "Preview is 1: steamcmd only writes logs and a manifest, nothing is uploaded.",
                                kv_line(app, "Preview")))
    if isinstance(kv_get(app, "Local"), str) and kv_get(app, "Local").strip():
        findings.append(Finding("info", "local-content-server", sp, "Local is set: the build goes to a local content server, not Steam.",
                                kv_line(app, "Local")))

    depots_block = kv_get(app, "Depots")
    depots: list[Depot] = []
    if not isinstance(depots_block, list) or not depots_block:
        findings.append(Finding("error", "no-depots", sp, "No Depots block: nothing to upload.", kv_line(app, "Depots")))
        return info, depots
    for did, val, line in depots_block:
        if not did.strip().isdigit():
            findings.append(Finding("error", "bad-depot-id", sp, f"Depot key '{did}' is not a depot ID number.", line))
            continue
        if isinstance(val, list):
            d = build_depot(did, val, path, root, rel, findings)
        else:
            dpath = script_path(path.parent, val)
            if not dpath.is_file():
                findings.append(Finding("error", "depot-script-missing", sp, f"Depot {did} points to '{val}', which doesn't exist.", line, did))
                continue
            dtree = load_vdf(dpath, rel, findings)
            cfg = kv_get(dtree, "DepotBuildConfig") if dtree is not None else None
            if not isinstance(cfg, list):
                if dtree is not None:
                    findings.append(Finding("error", "not-depot-build", rel(dpath), "No \"DepotBuildConfig\" block.", None, did))
                continue
            inner = kv_get(cfg, "DepotID")
            if isinstance(inner, str) and inner.strip() != did:
                findings.append(Finding("warning", "depot-id-mismatch", rel(dpath),
                                        f"DepotID is {inner} but the app script lists it as depot {did}.", kv_line(cfg, "DepotID"), did))
            d = build_depot(did, cfg, dpath, root, rel, findings)
        if d:
            depots.append(d)
    return info, depots


# ---------------------------------------------------------------- shipped files

def is_game_binary(depot_path: str, local: Path) -> bool:
    """The game's own launch binary: an executable at the top of the depot or inside a .app bundle. Shared libraries
    (UnityPlayer.so, .dylib), launch scripts and installers in subfolders (_CommonRedist/vcredist_x64.exe) don't count:
    two depots can legitimately carry those."""
    name = local.name.lower()
    if name.endswith((".so", ".dylib", ".sh", ".bat")) or ".so." in name:
        return False
    top = "/" not in depot_path or ".app/contents/macos/" in depot_path.lower()
    return top and is_executable(local)


def check_depot_overlap(depots: list[Depot], findings: list[Finding], rel) -> None:
    """Depots of one app that upload the same local files: usually a depot script copied from another platform's
    and still pointing at that platform's build. Shared content belongs in one depot that both platforms get."""
    resolved = [{f.resolve(): dp for dp, f in d.files.items()} for d in depots]
    for i, a in enumerate(depots):
        for j in range(i + 1, len(depots)):
            b = depots[j]
            shared = resolved[i].keys() & resolved[j].keys()
            if not shared:
                continue
            exe = sorted(f for f in shared if is_game_binary(resolved[i][f], f) or is_game_binary(resolved[j][f], f))
            what = (f"the same {len(shared)} files from {rel(Path(os.path.commonpath(list(shared))))}" if len(shared) > 1
                    else rel(next(iter(shared))))
            if exe:
                findings.append(Finding("error", "depots-share-files", b.script,
                                        f"Depots {a.id} and {b.id} both upload {what}"
                                        f"{', including ' + rel(exe[0]) if len(shared) > 1 else ''}, the game's own executable, "
                                        "so both ship one platform's build. Check ContentRoot and LocalPath in each depot's "
                                        "script.", None, b.id))
            else:
                findings.append(Finding("warning", "depots-share-files", b.script,
                                        f"Depots {a.id} and {b.id} both upload {what}. Players who get both download it "
                                        "twice; put shared files in one depot instead.", None, b.id))


def check_shipped(depots: list[Depot], findings: list[Finding], out_dirs: list[Path], rel) -> None:
    for d in depots:
        appid_files, debug, junk, dont_ship = [], [], [], set()
        for dp, f in d.files.items():
            parts = dp.split("/")
            name = parts[-1].lower()
            if name == "steam_appid.txt":
                appid_files.append(dp)
            for i, part in enumerate(parts[:-1]):
                if DO_NOT_SHIP.search(part):
                    dont_ship.add("/".join(parts[: i + 1]))
            if f.suffix.lower() in DEBUG_EXT or any(p.lower().endswith(".dsym") for p in parts[:-1]):
                debug.append(dp)
            elif (name in JUNK_NAMES or f.suffix.lower() in JUNK_EXT
                  or any(p.lower() in JUNK_DIRS for p in parts[:-1])):
                junk.append(dp)
        for dp in appid_files:
            findings.append(Finding("error", "ships-steam-appid", d.script,
                                    f"{d.label} uploads {dp}. Valve: don't ship steam_appid.txt; it overrides the App ID Steam "
                                    "provides. Add FileExclusion \"steam_appid.txt\".", None, d.id))
        for folder in sorted(dont_ship):
            findings.append(Finding("error", "ships-do-not-ship-folder", d.script,
                                    f"{d.label} uploads {folder}/. Unity names this folder so you don't ship it (debug info and "
                                    "backups for crash symbolication). Exclude it and keep it in your own archive.", None, d.id))
        for code, items, what in (("ships-debug-symbols", debug, "debug symbol files (bigger downloads; keep them for crash reports)"),
                                  ("ships-junk", junk, "logs, temp or OS/VCS junk files")):
            if items:
                sample = ", ".join(items[:5]) + (" ..." if len(items) > 5 else "")
                findings.append(Finding("warning", code, d.script,
                                        f"{d.label} uploads {len(items)} {what}: {sample}. Add a FileExclusion.", None, d.id))
        if not d.files and d.root.is_dir():
            findings.append(Finding("error", "empty-depot", d.script, f"{d.label} ends up with no files after exclusions.", None, d.id))

    by_root: dict[Path, list[Depot]] = {}
    for d in depots:
        if d.root.is_dir():
            by_root.setdefault(d.root.resolve(), []).append(d)
    for root, ds in by_root.items():
        reached = {f.resolve() for d in ds for f in d.files.values()} | {f for d in ds for f in d.excluded}
        skip = [o for o in out_dirs if o.is_relative_to(root)]
        unmapped = [f for f in all_files(root) if f.resolve() not in reached
                    and not any(f.resolve().is_relative_to(o) for o in skip)
                    and f.name.lower() not in JUNK_NAMES]
        if unmapped:
            tops = sorted({f.relative_to(root).parts[0] + ("/" if len(f.relative_to(root).parts) > 1 else "") for f in unmapped})
            findings.append(Finding("warning", "unmapped-files", ds[0].script,
                                    f"{len(unmapped)} files in {rel(root)} are uploaded by no depot: {', '.join(tops[:8])}"
                                    f"{' ...' if len(tops) > 8 else ''}. If they belong in the game, add a FileMapping (Recursive "
                                    "is off unless set to \"1\"); otherwise move them out of ContentRoot."))
    if depots and not any(is_executable(f) for d in depots for f in d.files.values()):
        findings.append(Finding("warning", "no-executable", depots[0].script,
                                "No depot contains an executable (.exe, Linux/macOS binary, .app bundle). Check the mappings and the "
                                "launch options in Steamworks > Installation > General."))


# ---------------------------------------------------------------- artwork

def image_info(path: Path) -> dict | None:
    """Width, height, format and alpha from the file header, without decoding pixels."""
    try:
        with path.open("rb") as fh:
            head = fh.read(32)
            if head.startswith(b"\x89PNG\r\n\x1a\n") and head[12:16] == b"IHDR":
                w, h = struct.unpack(">II", head[16:24])
                alpha = head[25] in (4, 6)
                fh.seek(8)
                while not alpha:
                    hdr = fh.read(8)
                    if len(hdr) < 8:
                        break
                    length, ctype = struct.unpack(">I4s", hdr)
                    if ctype == b"tRNS":
                        alpha = True
                    if ctype in (b"IDAT", b"IEND"):
                        break
                    fh.seek(length + 4, 1)
                return {"format": "png", "width": w, "height": h, "alpha": alpha}
            if head.startswith(b"\xff\xd8"):
                fh.seek(2)
                while True:
                    b = fh.read(1)
                    while b and b != b"\xff":
                        b = fh.read(1)
                    while b == b"\xff":
                        b = fh.read(1)
                    if not b:
                        return None
                    marker = b[0]
                    if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
                        continue
                    seg = fh.read(2)
                    if len(seg) < 2:
                        return None
                    length = struct.unpack(">H", seg)[0]
                    if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
                        _, h, w = struct.unpack(">BHH", fh.read(5))
                        return {"format": "jpg", "width": w, "height": h, "alpha": False}
                    fh.seek(length - 2, 1)
            if head[:4] == b"\x00\x00\x01\x00":
                count = struct.unpack("<H", head[4:6])[0]
                fh.seek(6)
                sizes = []
                for _ in range(count):
                    e = fh.read(16)
                    if len(e) < 16:
                        break
                    sizes.append((e[0] or 256, e[1] or 256))
                return {"format": "ico", "sizes": sizes}
    except (OSError, struct.error):
        return None
    return None


def check_assets(folder: Path, findings: list[Finding], rel) -> dict:
    found: dict[str, list[str]] = {}
    screenshots = []
    for f in all_files(folder):
        if f.suffix.lower() not in (".png", ".jpg", ".jpeg", ".ico"):
            continue
        info = image_info(f)
        r = rel(f)
        if info is None:
            findings.append(Finding("warning", "unreadable-image", r, "Not a readable PNG, JPEG or ICO file."))
            continue
        if info["format"] == "ico":
            if any(s in ((256, 256), (512, 512)) for s in info["sizes"]):
                found.setdefault("shortcut icon", []).append(r)
            else:
                findings.append(Finding("warning", "icon-size", r,
                                        f"ICO sizes {info['sizes']}: the shortcut icon needs a 256x256 or 512x512 image."))
            continue
        w, h, fmt = info["width"], info["height"], info["format"]
        name = f.stem.lower()
        if "logo" in name:
            if fmt != "png" or not info["alpha"]:
                findings.append(Finding("error", "logo-not-transparent", r,
                                        "The library logo must be a PNG with a transparent background."))
            elif not ((w == 1280 and h <= 720) or (h == 720 and w <= 1280)):
                findings.append(Finding("warning", "logo-size", r, f"{w}x{h}: the library logo should be 1280 wide and/or 720 tall."))
            else:
                found.setdefault("library logo", []).append(r)
            continue
        if (w, h) in ART:
            kind = ART[(w, h)]
            if kind == "library hero" and fmt != "png":
                findings.append(Finding("warning", "hero-format", r, "Steam asks for the library hero as a PNG."))
            if kind == "app icon" and fmt != "jpg":
                findings.append(Finding("warning", "app-icon-format", r, "Steam asks for the 184x184 app icon as a JPG."))
            found.setdefault(kind, []).append(r)
            continue
        if fmt == "png" and (w, h) in ((256, 256), (512, 512)):
            found.setdefault("shortcut icon", []).append(r)
            continue
        if (w, h) in OLD_ART:
            nw, nh = OLD_ART[(w, h)]
            findings.append(Finding("error", "old-capsule-size", r,
                                    f"{w}x{h} is the old {ART[(nw, nh)]} size. Since August 2024 Steam only accepts {nw}x{nh}."))
            continue
        if w * 9 == h * 16:
            if w >= 1920:
                screenshots.append(r)
            else:
                findings.append(Finding("warning", "screenshot-too-small", r, f"{w}x{h}: screenshots must be at least 1920x1080."))
            continue
        near = next(((aw, ah, k) for (aw, ah), k in ART.items() if abs(w / h - aw / ah) < 0.01), None)
        if near:
            findings.append(Finding("warning", "wrong-size", r,
                                    f"{w}x{h} has the {near[2]} aspect ratio, but Steam needs exactly {near[0]}x{near[1]}."))
        else:
            findings.append(Finding("info", "unrecognized-image", r, f"{w}x{h} doesn't match any Steam store or library size."))
    if screenshots:
        found["screenshots"] = screenshots
    for kind in REQUIRED_ART:
        if kind not in found:
            findings.append(Finding("warning", "asset-missing", rel(folder), f"No {kind} found ({describe(kind)})."))
    if len(screenshots) < MIN_SCREENSHOTS:
        findings.append(Finding("warning", "asset-missing", rel(folder),
                                f"{len(screenshots)} screenshots; Steam wants at least {MIN_SCREENSHOTS} at 1920x1080 or larger, 16:9."))
    return found


def describe(kind: str) -> str:
    sizes = {k: f"{w}x{h}" for (w, h), k in ART.items()}
    return {"library logo": "PNG with transparency, 1280 wide and/or 720 tall, 'logo' in the file name",
            "shortcut icon": "256x256 or 512x512 PNG or ICO"}.get(kind, sizes.get(kind, ""))


# ---------------------------------------------------------------- main

def check(scripts: list[Path], builds: list[Path] | None = None, assets: Path | None = None) -> dict:
    builds = builds or []
    findings: list[Finding] = []
    roots = [p.resolve() if p.is_dir() else p.resolve().parent for p in scripts + builds + ([assets] if assets else [])]
    try:
        base = Path(os.path.commonpath(roots)) if roots else Path.cwd()
    except ValueError:
        base = roots[0]

    def rel(p: Path) -> str:
        p = p.resolve()
        if p == base:
            return p.name or p.as_posix()
        try:
            return Path(os.path.relpath(p, base)).as_posix()
        except ValueError:  # another drive on Windows
            return p.as_posix()

    app_scripts = []
    for s in scripts:
        if s.is_file():
            app_scripts.append(s)
        elif s.is_dir():
            app_scripts += sorted(p for p in s.iterdir() if p.is_file() and re.match(r"app_build.*\.vdf$", p.name, re.I))
        else:
            raise FileNotFoundError(f"not found: {s}")
    if not app_scripts and not builds and assets is None:
        raise FileNotFoundError("no app_build*.vdf script found (pass a script, a folder with one, --build or --assets)")
    for b in builds:
        if not b.is_dir():
            raise FileNotFoundError(f"build folder not found: {b}")
    if assets is not None and not assets.is_dir():
        raise FileNotFoundError(f"assets folder not found: {assets}")

    apps, depots, out_dirs = [], [], []
    for s in app_scripts:
        info, ds = check_app_script(s, rel, findings)
        apps.append(info)
        check_depot_overlap(ds, findings, rel)
        depots += ds
        tree = None
        try:
            tree = vdf_parse(s.read_text(encoding="utf-8-sig", errors="replace"))
        except VdfError:
            pass
        app = kv_get(tree, "AppBuild") if tree else None
        out = kv_get(app, "BuildOutput") if isinstance(app, list) else None
        if isinstance(out, str) and out.strip():
            out_dirs.append(script_path(s.parent, out))
    for b in builds:
        d = Depot("build", rel(b), b.resolve())
        for f in all_files(b):
            d.files[f.relative_to(b).as_posix()] = f
        depots.append(d)
    check_shipped(depots, findings, out_dirs, rel)
    art = check_assets(assets, findings, rel) if assets is not None else None

    order = {"error": 0, "warning": 1, "info": 2}
    findings.sort(key=lambda f: (order[f.severity], f.path, f.line or 0, f.code))
    summary = {s: sum(1 for f in findings if f.severity == s) for s in ("error", "warning", "info")}
    return {
        "base": str(base), "apps": apps,
        "depots": [{"id": d.id, "script": d.script, "content_root": rel(d.root), "files": len(d.files),
                    "bytes": sum(f.stat().st_size for f in d.files.values() if f.exists())} for d in depots],
        "assets": art, "summary": summary, "findings": [asdict(f) for f in findings],
    }


def human(n: int) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.1f} {unit}"
        n /= 1024
    return str(n)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("scripts", nargs="*", help="app_build*.vdf files or folders containing them")
    ap.add_argument("--build", action="append", default=[], help="check a build folder as if it were one depot")
    ap.add_argument("--assets", help="folder with store/library artwork to check")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--max", type=int, default=200)
    a = ap.parse_args(argv)
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="backslashreplace")
    try:
        rep = check([Path(p) for p in a.scripts], [Path(b) for b in a.build], Path(a.assets) if a.assets else None)
    except FileNotFoundError as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    if a.json:
        print(json.dumps(rep, indent=1, ensure_ascii=False))
    else:
        for app in rep["apps"]:
            print(f"{app['script']}: AppID {app['app_id'] or '?'}, ContentRoot {app['content_root'] or '?'}"
                  + (f", SetLive {app['set_live']}" if app["set_live"] else ""))
        for d in rep["depots"]:
            print(f"  depot {d['id']}: {d['files']} files, {human(d['bytes'])}")
        if rep["assets"] is not None:
            for kind, files in rep["assets"].items():
                print(f"  art: {kind}: {', '.join(files[:3])}{' ...' if len(files) > 3 else ''}")
        s = rep["summary"]
        print(f"{s['error']} errors, {s['warning']} warnings, {s['info']} notes")
        for f in rep["findings"][: a.max]:
            loc = f"{f['path']}:{f['line']}" if f["line"] else f["path"]
            print(f"  [{f['severity']}] {f['code']}: {loc} - {f['message']}")
        if len(rep["findings"]) > a.max:
            print(f"  ... {len(rep['findings']) - a.max} more (use --json)")
    return 1 if rep["summary"]["error"] else 0


if __name__ == "__main__":
    sys.exit(main())
