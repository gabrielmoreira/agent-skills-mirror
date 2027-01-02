"""Explicit Godot 4.8 capture and native round-trip checks. No engine on import."""

from __future__ import annotations

import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from PIL import Image

from .brush import integer
from .drawing import read_png
from .export import export
from .files import publish
from .install import install
from .retouch import difference
from .vault import read_json, slug, write_json

_MACOS = "/Applications/Godot 4.8.app/Contents/MacOS/Godot"
_PROJECT = """config_version=5
[application]
config/name="Wet Pixels Check"
config/features=PackedStringArray("4.8", "GL Compatibility")
[display]
window/size/viewport_width=160
window/size/viewport_height=90
[rendering]
renderer/rendering_method="gl_compatibility"
textures/canvas_textures/default_texture_filter=0
[editor_plugins]
enabled=PackedStringArray("res://addons/wet_pixels/plugin.cfg")
"""


def _run(args, env, timeout=180):
    try:
        job = subprocess.run(
            args,
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            timeout=timeout,
            encoding="utf-8",
            errors="replace",
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise ValueError(f"Godot did not finish in {timeout}s") from exc
    if job.returncode:
        raise ValueError(f"Godot exited with {job.returncode}\n{job.stdout[-1800:]}")
    return job.stdout


def _engine(executable, env):
    options = [executable] if executable else [os.getenv("WET_PIXELS_GODOT"), _MACOS, "godot4", "godot"]
    for cmd in options:
        path = shutil.which(str(cmd)) if cmd else None
        if not path:
            continue
        version = _run([path, "--version"], env, 15).strip()
        if re.match(r"^4\.8(?:\.\d+)?\.stable(?:\.|$)", version):
            return Path(path).resolve()
        raise ValueError(f"Use Godot 4.8 stable. Found {version} at {path}")
    raise ValueError("Provide --bin /path/to/godot or set WET_PIXELS_GODOT to a 4.8 stable executable")


def _isolated(home):
    home.mkdir()
    return dict(
        os.environ,
        HOME=str(home),
        CFFIXED_USER_HOME=str(home),
        XDG_DATA_HOME=str(home / "data"),
        XDG_CONFIG_HOME=str(home / "config"),
        XDG_CACHE_HOME=str(home / "cache"),
        APPDATA=str(home / "data"),
        LOCALAPPDATA=str(home / "local"),
        USERPROFILE=str(home),
    )


def _errors(text):
    lines = text.splitlines()
    errors = []
    for i, line in enumerate(lines):
        if "ERROR:" not in line and "Parse Error:" not in line:
            continue
        if i + 1 < len(lines) and "res://" in lines[i + 1]:
            line += " " + lines[i + 1].strip()
        errors.append(line)
    if errors:
        raise ValueError("Godot reported errors\n" + "\n".join(errors[:8]))


def _hidden_app(binary):
    return sys.platform == "darwin" and len(binary.parents) > 2 and binary.parents[2].suffix == ".app"


def _background(binary, args, env, scratch):
    """Start an isolated real renderer without taking focus on macOS."""
    if _hidden_app(binary):
        # A separate, hidden app instance uses a real renderer, even with no visible windows.
        command = [
            "/usr/bin/open",
            "-Wngj",
            "-a",
            str(binary.parents[2]),
            "--env",
            "HOME=" + env["HOME"],
            "--env",
            "CFFIXED_USER_HOME=" + env["HOME"],
            "--stdout",
            str(scratch / "stdout.log"),
            "--stderr",
            str(scratch / "stderr.log"),
        ]
        command.extend(["--args", *args])
    else:
        command = [str(binary), *args]
    return command


def _capture_driver(binary, scratch):
    """Submit frames even when macOS suppresses automatic draws for a hidden window."""
    script = "res://addons/wet_pixels/capture.gd"
    if not _hidden_app(binary):
        return ["--script", script]
    # A fully hidden window can stop drawing while process ticks and --quit-after keep advancing.
    # Drive exactly one draw per tick. Inherit the project's capture code, including older viewers.
    driver = scratch / "background_capture.gd"
    driver.write_text(
        f'extends "{script}"\n\n'
        "func _process(_delta: float) -> bool:\n"
        "    RenderingServer.force_draw(false)\n"
        "    return false\n",
        encoding="utf-8",
    )
    return ["--disable-render-loop", "--script", str(driver)]


def _capture(
    project,
    root,
    scratch,
    *,
    scene,
    times,
    size=None,
    clip="",
    clips=None,
    transparent=False,
    executable=None,
    import_first=False,
):
    project = Path(project).resolve()
    if not (project / "project.godot").is_file():
        raise ValueError("Choose a local Godot project")
    if not (project / "addons/wet_pixels/capture.gd").is_file():
        raise ValueError("Install the Wet Pixels add-on files in the chosen project first")
    rel = str(scene).removeprefix("res://")
    target = (project / rel).resolve()
    if not target.is_relative_to(project) or target.suffix != ".tscn" or not target.is_file():
        raise ValueError("Supply the path to a .tscn inside the project")
    if size is not None:
        w, h = size
        size = [integer(v, 1, 8192, label="viewport dimension") for v in (w, h)]
    if not 1 <= len(times) <= 8192:
        raise ValueError("Capture 1 to 8192 frames at once")
    for ms in times:
        integer(ms, 0, 2**53 - 1, label="playback time")
    if clip:
        slug(clip)
    cfg = dict(
        scene="res://" + target.relative_to(project).as_posix(),
        times=times,
        size=size,
        clip=clip,
        output=str(root.resolve()),
        transparent=transparent,
    )
    if clips:
        cfg["clips"] = clips
    request = scratch / "capture-request.json"
    write_json(request, cfg)
    env = _isolated(scratch / "profile")
    binary = _engine(executable, env)
    if import_first:
        _errors(_run([binary, "--headless", "--path", project, "--import"], env))
    log = scratch / "engine.log"
    args = [
        "--path",
        str(project),
        "--log-file",
        str(log),
        "--audio-driver",
        "Dummy",
        "--resolution",
        "96x64",
        "--quit-after",
        str(180 + len(times) * 2),
        *_capture_driver(binary, scratch),
        "--",
        str(request),
    ]
    command = _background(binary, args, env, scratch)
    stdout = _run(command, env, timeout=90 + len(times))
    _errors(stdout)
    if log.is_file():
        _errors(log.read_text(encoding="utf-8", errors="replace"))
    report = root / "capture.json"
    if not report.is_file():
        details = []
        for filename in ("stderr.log", "stdout.log", "engine.log"):
            record = scratch / filename
            if record.is_file():
                details.extend(
                    record.read_text(encoding="utf-8", errors="replace").strip().splitlines()[-4:]
                )
        count = len(list(root.glob("*.png")))
        tail = "\n".join(dict.fromkeys(details))[-1200:]
        raise ValueError(
            f"No viewport report. Received {count}/{len(times)} frames. "
            "Use a graphical session with a rendering device." + ("\n" + tail if tail else "")
        )
    result = read_json(report)
    if len(result["shots"]) != len(times):
        raise ValueError("The engine returned an incomplete capture")
    for i, shot in enumerate(result["shots"]):
        name = f"{i:04d}.png"
        if shot["file"] != name or shot["ms"] != times[i] or not (root / name).is_file():
            raise ValueError(f"Incomplete capture for {name}")
    return result


def capture(project, folder, *, scene, times=(0,), **options):
    """Run a trusted project in an isolated profile. Import only with explicit opt-in."""
    with TemporaryDirectory() as work, publish(folder) as root:
        return _capture(project, root, Path(work).resolve(), scene=scene, times=times, **options)


def sync(project, name, drawings, *, columns=None, palette=None, dry_run=False):
    """Compile first, then update only managed files. This never launches the engine."""
    from .install import sync_asset

    slug(name)
    with TemporaryDirectory(prefix="wet-pixels-build-") as work:
        source = Path(work).resolve() / "actor"
        pack = export(drawings, source, columns=columns, palette=palette)
        report = sync_asset(project, name, source, dry_run=dry_run)
    return {
        **report,
        "scene": f"res://wet_pixels/{name}/actor.tscn",
        "clips": list(pack["clips"]),
        "pivot": pack["pivot"],
        "size": pack["size"],
    }


def sync_stage(project, name, plan, *, dry_run=False):
    """Rebuild from private sources, then deliver only the playable resources to a game."""
    from .stage import build
    from .install import sync_stage_files

    slug(name)
    path = Path(plan)
    spec = read_json(path)
    if not isinstance(spec, dict):
        raise ValueError("A stage plan must be a JSON object")
    spec.setdefault("interactive", False)
    with TemporaryDirectory(prefix="pixel-stage-sync-") as work:
        output = Path(work).resolve() / "stage"
        result = build(spec, output, root=path.parent)
        report = sync_stage_files(project, name, output, dry_run=dry_run)
    return {
        **report,
        "size": result["size"],
        "actors": result["actors"],
        "interactive": spec["interactive"],
    }


def _registration(doc, frame):
    px, py = doc.pivot
    result = {}
    for key in ("sockets", "contacts", "boxes"):
        result[key] = {
            name: [x - px, y - py, *other] for name, (x, y, *other) in getattr(frame, key).items()
        }
    return result


def check(drawings, folder, *, executable=None):
    """Compare every native viewport cel against the source in a fresh disposable project."""
    drawings = list(drawings)
    with TemporaryDirectory() as work, publish(folder) as root:
        scratch = Path(work).resolve()
        project = scratch / "stage"
        project.mkdir()
        (project / "project.godot").write_text(_PROJECT, encoding="utf-8")
        install(project)
        actor = export(drawings, project / "proof")
        expected = [
            (doc, i, row["at_ms"])
            for doc in drawings
            for i, row in enumerate(actor["clips"][doc.clip]["frames"])
        ]
        result = _capture(
            project,
            root,
            scratch,
            scene="proof/actor.tscn",
            times=[ms for _, _, ms in expected],
            clips=[d.clip for d, _, _ in expected],
            executable=executable,
            import_first=True,
        )
        mismatches = []
        if result["size"] != actor["size"]:
            raise ValueError("Engine viewport resolution differs from the native canvas")
        for (doc, i, _), shot in zip(expected, result["shots"]):
            frame = doc.frames[i]
            offset = tuple(v - p for v, p in zip(actor["pivot"], doc.pivot))
            art = Image.new("RGBA", tuple(actor["size"]))
            art.paste(doc.flatten(i), offset)
            image = read_png(root / shot["file"], art.size)
            delta = difference(art, image)
            issues = []
            if shot["clip"] != doc.clip or shot["frame"] != i:
                issues.append("cel")
            if not math.isclose(shot["ms_per_cel"], frame.ms, abs_tol=0.001) or shot["loops"] != doc.loop:
                issues.append("timing")
            if shot["events"] != frame.events:
                issues.append("events")
            issues.extend(key for key, data in _registration(doc, frame).items() if shot[key] != data)
            if delta.getbbox():
                issues.append("pixels")
                delta.save(root / shot["file"].replace(".png", ".difference.png"))
            if issues:
                mismatches.append(
                    dict(
                        clip=doc.clip,
                        frame=i,
                        issues=issues,
                        file=shot["file"],
                        different_pixels=delta.histogram()[255],
                        bounds=delta.getbbox(),
                    )
                )
        summary = dict(
            engine=result["engine"],
            gpu=result["gpu"],
            renderer=result["renderer"],
            frames=len(expected),
            passed=len(expected) - len(mismatches),
            differences=mismatches,
        )
        write_json(root / "check.json", summary)
        return summary
