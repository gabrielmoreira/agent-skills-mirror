"""Create an offline Chrome stage. Only compiled runtime files enter the export."""

from contextlib import suppress
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from . import files, stage, web_bundle, web_export


def write(source, output, *, executable=None, templates=None, **options):
    """Compile fresh data in isolation. Never import an existing game into the editor."""
    path = files.require_new(output)
    if path.suffix.lower() != ".html":
        raise ValueError("Choose a new .html file for an offline stage")
    if {"zoom", "fps", "duration_ms", "at_ms"} & options.keys():
        raise ValueError("Use timing and zoom options with a still or movie, not an interactive stage")
    with TemporaryDirectory(prefix="wet-pixels-web-") as tmp:
        project, work = Path(tmp) / "stage", Path(tmp) / "work"
        work.mkdir()
        result = stage.create(source, project, **options)
        export = web_export.export(project, work, executable=executable, templates=templates)
        width, height = result["size"]
        # The only substitutions are compiler-validated viewport dimensions.
        template = Path(__file__).with_name("screen") / "web.html"
        shell = template.read_text(encoding="utf-8")
        shell = shell.replace("{{width}}", str(width)).replace("{{height}}", str(height))
        page = web_bundle.assemble(export, shell)
    # Reserve the name only after the expensive work succeeds. A full disk
    # can fail on close. Remove a partial file only if it is still our inode.
    stream = path.open("x", encoding="utf-8", newline="\n")
    identity = os.fstat(stream.fileno())
    try:
        with stream:
            stream.write(page)
    except OSError:
        with suppress(OSError):
            if os.path.samestat(identity, path.lstat()):
                path.unlink()
        raise
    return {
        "file": str(path),
        "size": result["size"],
        "bytes": path.stat().st_size,
        "browser": "Chrome",
        **({"warnings": result["warnings"]} if "warnings" in result else {}),
        **({"skipped": result["skipped"]} if "skipped" in result else {}),
    }
