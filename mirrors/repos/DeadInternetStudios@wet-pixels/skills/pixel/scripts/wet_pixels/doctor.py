"""Read-only checks for a Wet Pixels installation and an optional Godot project."""

from pathlib import Path
from platform import python_version
import sys
from tempfile import TemporaryDirectory

from PIL import __version__ as pillow_version

from . import __version__, godot
from .install import _check_parents, _project_root, _read_existing


_ADDON = "addons/wet_pixels"
# Inventory the files that must be present in both portable ZIPs and wheels.
_ADDON_FILES = (
    "capture.gd",
    "catchlight.gd",
    "catchlight.gdshader",
    "drift.gdshader",
    "eaves.gd",
    "folio.gd",
    "hinge.gd",
    "hinge.gdshader",
    "landscape/airborne.gdshader",
    "landscape/blocking.gd",
    "landscape/book.gd",
    "landscape/bounce.gdshader",
    "landscape/brim.gdshaderinc",
    "landscape/buoy.gd",
    "landscape/carrier.gd",
    "landscape/chorus.gd",
    "landscape/chorus.gdshader",
    "landscape/climate.gd",
    "landscape/draped.gdshader",
    "landscape/estuary.gdshader",
    "landscape/exposures.gd",
    "landscape/fan.gd",
    "landscape/fan.gdshader",
    "landscape/flight.gd",
    "landscape/landscape.gd",
    "landscape/light.gdshader",
    "landscape/matter.gdshader",
    "landscape/pass.gd",
    "landscape/pigment.gdshader",
    "landscape/pigment_pass.gd",
    "landscape/plumes.gd",
    "landscape/precipitation.gd",
    "landscape/precipitation.gdshaderinc",
    "landscape/receiver.gdshader",
    "landscape/runoff.gd",
    "landscape/season.gdshaderinc",
    "landscape/silk.gd",
    "landscape/silt.gdshader",
    "landscape/surf.gdshaderinc",
    "landscape/tempera.gdshader",
    "landscape/varnish.gdshader",
    "landscape/vista.gd",
    "landscape/volume.gdshader",
    "landscape/water.gd",
    "live.gd",
    "live.tscn",
    "palette.gdshader",
    "pavement.gd",
    "pavement.gdshader",
    "plugin.cfg",
    "plugin.gd",
    "registration.gd",
    "stage.gd",
    "stage.gdshader",
    "stage.gdshaderinc",
    "stage_compose.gd",
    "stage_drape.gd",
    "stage_drift.gd",
    "stage_fabric.gd",
    "stage_field.gd",
    "stage_journal.gd",
    "stage_pose.gd",
    "stage_shallows.gd",
    "stage_surface.gd",
    "stage_transfer.gdshader",
    "stage_vfx.gd",
    "stage_vfx.gdshaderinc",
    "stage_weather.gdshaderinc",
    "SPRITE_FUSION_LICENSE.txt",
    "wick.gdshader",
)
_SCREEN_FILES = (
    "screen/ballot.css",
    "screen/ballot.html",
    "screen/ballot.js",
    "screen/ghost.png",
    "screen/reel.css",
    "screen/reel.html",
    "screen/reel.js",
    "screen/web.html",
    "screen/web_boot.js",
    "screen/web_notices.gd",
)


def _read_files(root, names):
    files = {}
    missing = []
    errors = []
    for name in names:
        path = root / name
        try:
            _check_parents(path, root)
            data = _read_existing(path)
        except (OSError, ValueError) as error:
            errors.append(str(error))
            continue
        if data is None:
            missing.append(name)
        else:
            files[name] = data
    return files, missing, errors


def _project_status(project, bundled):
    path = Path(project).absolute()
    status = {
        "path": str(path),
        "has_project": False,
        "addon_matches": False,
        "addon_missing": [],
        "addon_different": [],
        "errors": [],
    }
    try:
        root = _project_root(path)
        status["has_project"] = True
        destination = root / _ADDON
        _check_parents(destination / "plugin.cfg", root)
    except (OSError, ValueError) as error:
        status["errors"].append(str(error))
        return status

    installed, missing, errors = _read_files(destination, _ADDON_FILES)
    different = [name for name, data in installed.items() if name in bundled and data != bundled[name]]
    status.update(
        path=str(root),
        addon_matches=len(bundled) == len(_ADDON_FILES) and not (missing or different or errors),
        addon_missing=missing,
        addon_different=different,
        errors=errors,
    )
    return status


def diagnose(*, executable=None, project=None, require_web=False):
    """Return a JSON-serializable installation report.

    `ok` covers the supported Python and Pillow versions and the bundled runtime.
    `python`, `pillow`, and `wet_pixels` give the versions in use. `bundle`
    lists missing runtime files relative to the package and any read errors.
    `godot_ready` records the isolated Godot 4.8 stable version probe, with
    the executable or failure in `godot`.
    With `require_web`, `web_ready` requires both Godot and the Web template.
    `web` gives the template directory or the error from checking it.
    `project` is None or the result of checking a directory for project.godot
    and comparing its add-on runtime files byte for byte. `addon_missing` and
    `addon_different` are relative to the add-on. `remedies` lists suggested fixes.
    """
    remedies = []
    python_ok = sys.version_info >= (3, 10)
    pillow_major = pillow_version.partition(".")[0]
    pillow_ok = pillow_major.isdecimal() and int(pillow_major) >= 10
    if not python_ok:
        remedies.append("Run Wet Pixels with Python 3.10 or later.")
    if not pillow_ok:
        remedies.append('Run python -m pip install "Pillow>=10" in this Python environment.')

    root = Path(__file__).parent
    addon_paths = tuple(f"{_ADDON}/{name}" for name in _ADDON_FILES)
    bundled, missing, errors = _read_files(root, addon_paths + _SCREEN_FILES)
    errors.extend(f"Empty runtime file at {root / name}" for name, data in bundled.items() if not data)
    bundle_ok = not (missing or errors)
    if not bundle_ok:
        remedies.append("Re-extract the complete Wet Pixels program ZIP or reinstall the Wet Pixels wheel.")

    engine = {
        "requested": str(executable) if executable is not None else None,
        "executable": None,
        "error": None,
    }
    try:
        with TemporaryDirectory(prefix="wet-pixels-doctor-") as work:
            profile = godot._isolated(Path(work).resolve() / "profile")
            binary = godot._engine(executable, profile)
    except (OSError, ValueError) as error:
        engine["error"] = str(error)
        if not str(error).startswith("Provide --bin "):
            remedies.append(
                "For Godot commands, pass --bin /path/to/godot or set WET_PIXELS_GODOT to a 4.8 stable executable."
            )
    else:
        engine["executable"] = str(binary)

    addon = {name: bundled[path] for name, path in zip(_ADDON_FILES, addon_paths) if bundled.get(path)}
    target = _project_status(project, addon) if project is not None else None
    if target is not None:
        if not target["has_project"]:
            remedies.append("Pass --project with the directory that contains project.godot.")
        elif not target["addon_matches"] and len(addon) == len(_ADDON_FILES):
            remedies.append(
                "Run Wet Pixels with godot install --project <directory> --dry-run to preview add-on changes."
            )

    report = {
        "ok": python_ok and pillow_ok and bundle_ok,
        "python": python_version(),
        "pillow": pillow_version,
        "wet_pixels": __version__,
        "bundle": {"path": str(root), "ok": bundle_ok, "missing": missing, "errors": errors},
        "godot_ready": engine["executable"] is not None,
        "godot": engine,
        "project": target,
        "remedies": remedies,
    }
    if require_web:
        web = {"templates": None, "error": None}
        try:
            from .web_export import _find_templates

            web["templates"] = str(_find_templates(None))
        except ImportError as error:
            web["error"] = str(error)
            remedies.append("Reinstall Wet Pixels to restore its Web export module.")
        except (OSError, RuntimeError, ValueError) as error:
            web["error"] = str(error)
            remedies.append(
                "Install the 4.8.stable export templates in Godot under Editor > Manage Export Templates, "
                "or set WET_PIXELS_GODOT_TEMPLATES to the directory containing the matching "
                "web_nothreads_release.zip and version.txt files."
            )
        report["web_ready"] = report["godot_ready"] and web["templates"] is not None
        report["web"] = web
    return report


def summary(report):
    """Format the installation checks and remedies for the terminal."""
    bundle = report["bundle"]
    lines = [
        f"Wet Pixels {report['wet_pixels']} | Python {report['python']} | Pillow {report['pillow']}",
        f"Core {'ready' if report['ok'] else 'needs attention'}",
        f"Bundled runtime {'complete' if bundle['ok'] else 'incomplete'}",
    ]
    if bundle["missing"]:
        lines.append("Missing runtime files " + ", ".join(bundle["missing"]))
    lines.extend(bundle["errors"])

    engine = report["godot"]
    web = report.get("web")
    if report["godot_ready"]:
        lines.append(f"Godot 4.8 stable version check passed ({engine['executable']})")
    else:
        requested = f" for {engine['requested']}" if engine["requested"] is not None else ""
        requirement = "Required" if web is not None else "Optional"
        lines.append(f"{requirement} Godot 4.8 stable version check failed{requested} ({engine['error']})")

    if web is not None:
        if web["templates"] is not None:
            lines.append(f"Godot 4.8.stable Web template found ({web['templates']})")
        else:
            lines.append(f"Godot 4.8.stable Web template check failed ({web['error']})")

    project = report["project"]
    if project is not None:
        if project["addon_matches"]:
            detail = "matching add-on"
        elif project["errors"]:
            detail = project["errors"][0]
        elif project["addon_missing"] or project["addon_different"]:
            missing = len(project["addon_missing"])
            different = len(project["addon_different"])
            detail = f"{missing} missing and {different} different add-on files"
        else:
            detail = "add-on match unverified"
        lines.append(f"Project {project['path']} ({detail})")
    lines.extend(report["remedies"])
    return "\n".join(lines)
