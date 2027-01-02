"""Export the generated standalone stage with Godot's single-threaded Web template."""

import os
from pathlib import Path
import shutil
import sys
from typing import Mapping
from zipfile import is_zipfile

from . import godot
from .stage import compiled_files

_ADDON = Path("addons/wet_pixels")
_RUNTIME_SUFFIXES = {".gd", ".gdshader", ".gdshaderinc"}
_TEMPLATE_VERSION = "4.8.stable"
_TEMPLATE_ARCHIVE = "web_nothreads_release.zip"
_TEMPLATE_SETTING = "WET_PIXELS_GODOT_TEMPLATES"
_NOTICES_SCRIPT = Path(__file__).resolve().with_name("screen") / "web_notices.gd"
_SPRITE_FUSION_NOTICE = Path(__file__).resolve().parent / _ADDON / "SPRITE_FUSION_LICENSE.txt"
_PRESET = """[preset.0]
name="Web"
platform="Web"
runnable=true
advanced_options=true
export_filter="all_resources"
include_filter=""
exclude_filter="*.json, *.md"
export_path=""
script_export_mode=2

[preset.0.options]
variant/extensions_support=false
variant/thread_support=false
vram_texture_compression/for_desktop=true
vram_texture_compression/for_mobile=false
html/export_icon=false
html/canvas_resize_policy=0
html/focus_canvas_on_start=true
html/experimental_virtual_keyboard=false
progressive_web_app/enabled=false
progressive_web_app/ensure_cross_origin_isolation_headers=false
"""


def _standard_templates(home: Path, env: Mapping[str, str]) -> Path:
    if sys.platform == "darwin":
        data = home / "Library/Application Support/Godot"
    elif sys.platform == "win32":
        data = Path(env.get("APPDATA") or home / "AppData/Roaming") / "Godot"
    else:
        xdg_data = Path(env.get("XDG_DATA_HOME", ""))
        data = (xdg_data if xdg_data.is_absolute() else home / ".local/share") / "godot"
    return data / "export_templates" / _TEMPLATE_VERSION


def _find_templates(templates: Path | str | None) -> Path:
    setting = templates if templates is not None else os.environ.get(_TEMPLATE_SETTING)
    folder = Path(setting).expanduser() if setting else _standard_templates(Path.home(), os.environ)
    folder = folder.resolve()
    archive = folder / _TEMPLATE_ARCHIVE
    version = folder / "version.txt"
    if not (archive.is_file() and version.is_file()):
        raise ValueError(
            f"Godot 4.8 stable Web templates are missing from {folder}. "
            f"Install them from the Godot editor or set {_TEMPLATE_SETTING} to the directory "
            f"containing {_TEMPLATE_ARCHIVE} and version.txt."
        )
    if version.read_text(encoding="utf-8").strip() != _TEMPLATE_VERSION or not is_zipfile(archive):
        raise ValueError(f"Expected the Godot {_TEMPLATE_VERSION} Web release template at {archive}")
    return folder


def _copy_runtime(project: Path, game: Path) -> None:
    addon = project / _ADDON
    for folder in (addon.parent, addon):
        if folder.is_symlink() or not folder.is_dir():
            raise ValueError(f"Missing or unsafe stage runtime directory: {folder.relative_to(project)}")
    scripts = sorted(p for p in addon.glob("stage*") if p.suffix in _RUNTIME_SUFFIXES)
    if addon / "stage.gd" not in scripts:
        raise ValueError("Missing stage runtime script: addons/wet_pixels/stage.gd")
    names = ("project.godot", *compiled_files(project))
    paths = [project / name for name in names] + scripts
    for path in paths:
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Missing or unsafe stage runtime file: {path.relative_to(project)}")

    game.mkdir()
    (game / _ADDON).mkdir(parents=True)
    for path in paths:
        shutil.copyfile(path, game / path.relative_to(project))


def _export_file(output: Path, name: str, signature: bytes = b"") -> Path:
    path = output / name
    if path.is_symlink() or not path.is_file() or path.stat().st_size <= len(signature):
        raise ValueError(f"Missing or incomplete Godot Web output: {name}")
    if signature:
        with path.open("rb") as stream:
            if stream.read(len(signature)) != signature:
                raise ValueError(f"Invalid Godot Web output: {name}")
    return path


def _validate_export(output: Path, project: Path, work: Path) -> None:
    _export_file(output, "index.wasm", b"\x00asm\x01\x00\x00\x00")
    _export_file(output, "index.audio.worklet.js")
    _export_file(output, "index.audio.position.worklet.js")
    engine = _export_file(output, "index.js").read_bytes()
    if b"godot.web.template_release.wasm32.nothreads.wasm" not in engine:
        raise ValueError("Expected the standard single-threaded Godot Web release in index.js")

    notices = _export_file(output, "notices.txt").read_text(encoding="utf-8")
    if not notices.startswith("Godot Engine 4.8-stable") or "Permission is hereby granted" not in notices:
        raise ValueError("Godot Web output is missing the runtime license notices")

    pack = _export_file(output, "index.pck", b"GDPC").read_bytes()
    private = (
        b"sources.json",
        b"stage.json",
        os.fsencode(project.as_posix()),
        os.fsencode(work.as_posix()),
    )
    if any(entry in pack for entry in private):
        raise ValueError("Godot Web pack contains authoring metadata or a build path")


def export(
    project: Path,
    work: Path,
    *,
    executable: Path | str | None = None,
    templates: Path | str | None = None,
) -> Path:
    """Export a new stage.create() project inside an existing empty scratch directory."""
    project, work = Path(project), Path(work)
    if project.is_symlink() or work.is_symlink():
        raise ValueError("Use direct paths to the compiled stage and Web export scratch directory")
    project, work = project.resolve(), work.resolve()
    if work.is_relative_to(project) or project.is_relative_to(work):
        raise ValueError("Build Web output in a separate scratch directory")
    if not work.is_dir() or any(work.iterdir()):
        raise ValueError("Build Web output in an empty scratch directory")

    template = _find_templates(templates)
    game = work / "game"
    _copy_runtime(project, game)
    (game / "export_presets.cfg").write_text(_PRESET, encoding="utf-8")

    home = work / "home"
    env = godot._isolated(home)
    binary = godot._engine(executable, env)
    isolated_templates = _standard_templates(home, env)
    isolated_templates.mkdir(parents=True)
    for name in (_TEMPLATE_ARCHIVE, "version.txt"):
        shutil.copyfile(template / name, isolated_templates / name)

    output = work / "export"
    output.mkdir()
    steps = (
        ("import", ["--import"]),
        ("export", ["--export-release", "Web", output / "index.html"]),
        ("notices", ["--script", _NOTICES_SCRIPT, "--", output / "notices.txt"]),
    )
    for label, flags in steps:
        try:
            report = godot._run([binary, "--headless", "--path", game, *flags], env, timeout=240)
            (work / f"{label}.log").write_text(report, encoding="utf-8")
            godot._errors(report)
        except ValueError as exc:
            raise ValueError(f"Godot Web {label} failed. {exc}") from exc

    _validate_export(output, project, work)
    if (game / "vfx.png").is_file():
        with (output / "notices.txt").open("ab") as stream:
            stream.write(b"\n\n" + _SPRITE_FUSION_NOTICE.read_bytes())
    return output
