"""Compile a small, ordered data flow into an editable local HyperFrames project."""

import argparse
from html import escape
import json
import math
import os
from pathlib import Path
import re
import shutil
from string import Template
import subprocess
import xml.etree.ElementTree as ET


ASSETS = Path(__file__).resolve().parents[1] / "assets"
HYPERFRAMES = "hyperframes@0.10.18"
COLORS = ("#a799ff", "#ff927f", "#ffcb71", "#66e4c6", "#70c4ff", "#e2a2fc")
# Functional symbols, never replacement logos for branded services.
GLYPHS = {
    "@route": "M2 9h6v6H2zM16 2h6v6h-6zM16 16h6v6h-6zM8 12h4m4-7h-4v14h4",
    "@search": "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
    "@file": "M5 2.5h9l5 5v14H5zM14 3v5h5M9 12h6m-6 4h5",
    "@data": "M4 6a8 3.5 0 1 0 16 0 8 3.5 0 1 0-16 0Zm0 0v12a8 3.5 0 1 0 16 0V6M4 12a8 3.5 0 1 0 16 0",
    "@code": "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
    "@chat": "M6 18H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4zM7 9h10M7 13h6",
}


def text(value, field):
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"Expected non-empty text for {field}")
    return escape(value.strip())


def icon(name, root, files):
    if not isinstance(name, str):
        raise ValueError("An icon must be a file name or a glyph")
    if name in GLYPHS:
        return (f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
                f'stroke-linecap="round" stroke-linejoin="round"><path d="{GLYPHS[name]}"/></svg>')
    if not re.fullmatch(r"[\w./ -]+\.(svg|png)", name, re.I) or name.startswith("/") or ".." in Path(name).parts:
        raise ValueError(f"Expected a local SVG, PNG or known glyph: {name!r}")
    path = (root / name).resolve(strict=True)
    if not path.is_relative_to(root):
        raise ValueError(f"Icon outside the asset directory: {name}")
    if path not in files:
        data = path.read_bytes()
        if path.suffix.lower() == ".svg":
            svg = ET.fromstring(data)
            if svg.tag != "{http://www.w3.org/2000/svg}svg" or re.search(
                r"<(?:\w+:)?(?:script|foreignObject|animate\w*|set)\b|\bon\w+\s*=|href=\"(?!#)|url\((?!#)|@import",
                ET.tostring(svg, encoding="unicode"), re.I
            ):
                raise ValueError(f"Expected a static, self-contained SVG: {name}")
        elif not data.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError(f"Invalid PNG: {name}")
        files[path] = f"assets/icon-{len(files)}{path.suffix.lower()}"
    return f'<img src="{files[path]}" alt="">'


def positions(grid, nodes, feed):
    if (not isinstance(grid, list) or not 1 <= len(grid) <= 2 or
            not all(isinstance(row, list) and len(row) == len(grid[0]) for row in grid) or
            not 2 <= len(grid[0]) <= 3):
        raise ValueError("Use a rectangular grid of 2-3 columns and 1-2 rows")
    ids = [key for row in grid for key in row if key is not None]
    if len(ids) != len(nodes) or set(ids) != set(nodes):
        raise ValueError("Each node must occur exactly once in the grid")
    if feed:
        grid = list(zip(*grid))
    width, height = (1080, 1350) if feed else (1920, 1080)
    margin, top, bottom = (56, 252, 1018) if feed else (104, 266, 786)
    cols, rows = len(grid[0]), len(grid)
    w = min(690 if cols == 1 else 518, (width - 2 * margin - (cols - 1) * (132 if feed else 190)) // cols)
    h = 312 if rows == 1 else (166 if feed else 184)
    dx = (width - 2 * margin - w) / (cols - 1) if cols > 1 else 0
    dy = (bottom - top - h) / (rows - 1) if rows > 1 else 0
    boxes = {}
    for row, keys in enumerate(grid):
        for col, key in enumerate(keys):
            if key is not None:
                x = width / 2 + (col - (cols - 1) / 2) * dx
                y = (top + bottom) / 2 + (row - (rows - 1) / 2) * dy
                boxes[key] = (x, y, w, h, col, row)
    return width, height, boxes


def lane(boxes, src, dst, paired):
    if src not in boxes or dst not in boxes:
        raise ValueError(f"Unknown endpoint: {src} -> {dst}")
    x, y, w, h, col, row = boxes[src]
    tx, ty, _, _, c, r = boxes[dst]
    u, v = c - col, r - row
    if abs(u) + abs(v) != 1:
        raise ValueError(f"Place {src} and {dst} in adjacent cells or split the view")
    # Offset to the left of the direction of travel: the reverse has its own rail.
    offset = (58 if v else 38) if paired else 0
    return x + u * w / 2 + v * offset, y + v * h / 2 - u * offset, tx - x - u * w, ty - y - v * h


def compose(spec, icons, feed):
    nodes, steps = spec["nodes"], spec["steps"]
    if not isinstance(nodes, dict) or not all(isinstance(node, dict) for node in nodes.values()):
        raise ValueError("Expected a dictionary of nodes")
    width, height, boxes = positions(spec["grid"], nodes, feed)
    if not isinstance(steps, list) or not steps or not all(isinstance(step["moves"], list) and step["moves"] for step in steps):
        raise ValueError("Each step needs at least one move")
    files, cards, rails, flights, captions = {}, [], [], [], []
    numbers = {key: i for i, key in enumerate(nodes)}
    for key, node in nodes.items():
        i = numbers[key]
        x, y, w, h, _, _ = boxes[key]
        color = node.get("color", COLORS[i % len(COLORS)])
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
            raise ValueError(f"Expected #RRGGBB for {key}")
        badge = f'<div class="badge">{icon(node["icon"], icons, files)}</div>' if "icon" in node else ""
        cards.append(f'<div class="card" id="node-{i}" style="--accent:{color};left:{x-w/2}px;top:{y-h/2}px;'
                     f'width:{w}px;height:{h}px"><div class="halo"></div>{badge}<div class="copy">'
                     f'<b>{text(node["title"], key)}</b><span>{text(node["sub"], key)}</span></div></div>')

    edges = {}
    for step in steps:
        for move in step["moves"]:
            pair = (move["from"], move["to"])
            reply = move.get("reply", False)
            if not isinstance(reply, bool) or edges.setdefault(pair, reply) != reply:
                raise ValueError(f"Inconsistent reply flag: {pair}")
    routes = {}
    for i, ((src, dst), reply) in enumerate(edges.items()):
        x, y, dx, dy = lane(boxes, src, dst, (dst, src) in edges)
        angle = math.degrees(math.atan2(dy, dx))
        kind = "reply" if reply else "request"
        rails.append(f'<div class="rail {kind}" id="rail-{i}" style="left:{x}px;top:{y}px;'
                     f'width:{abs(dx)+abs(dy)}px;transform:rotate({angle}deg)">'
                     '<div class="trace"></div><div class="dots"></div></div>')
        routes[src, dst] = (i, kind, x, y, dx, dy)

    start = 0
    for index, step in enumerate(steps, 1):
        seconds = step.get("seconds", 2.4)
        if (type(seconds) not in (int, float) or not 1.6 <= seconds <= 12 or
                not math.isclose(seconds * 2.5, round(seconds * 2.5)) or seconds * 2.5 < 2 * len(step["moves"])):
            raise ValueError(f"Step {index}: use 1.6-12 s in 0.4 s units, at least 0.8 s per move")
        detail = step["detail"]
        if isinstance(detail, dict):
            detail = json.dumps(detail, ensure_ascii=False, allow_nan=False)
        captions.append(f'<div class="cue" id="cue-{index}" data-at="{start}" data-span="{seconds}">'
                        f'<div class="count">{index:02}<small> / {len(steps):02}</small></div><div class="copy">'
                        f'<b>{text(step["caption"], "caption")}</b>'
                        f'<code>{text(detail, "detail")}</code></div></div>')
        span = seconds / len(step["moves"])
        for j, move in enumerate(step["moves"]):
            src, dst = move["from"], move["to"]
            i, kind, x, y, dx, dy = routes[src, dst]
            if ("icon" in move) == ("packet" in move):
                raise ValueError(f"{src} -> {dst}: specify either icon or packet")
            if "icon" in move:
                payload = icon(move["icon"], icons, files)
            else:
                payload = text(move["packet"], "packet")
                if len(move["packet"]) > 5:
                    raise ValueError("Move long payloads to detail; use at most five characters on a packet")
            flights.append(f'<div class="flight {kind}" id="flight-{len(flights)}" data-rail="{i}" '
                           f'data-src="{numbers[src]}" data-dst="{numbers[dst]}" data-dx="{dx}" data-dy="{dy}" '
                           f'data-at="{start+j*span:.6f}" data-span="{span:.6f}" style="left:{x}px;top:{y}px">'
                           f'<div class="packet">{payload}</div></div>')
        start = round(start + seconds, 2)

    logo = f'<div class="logo">{icon(spec["logo"], icons, files)}</div>' if "logo" in spec else ""
    if not isinstance(spec["legend"], list) or len(spec["legend"]) != 2:
        raise ValueError("Expected two labels for legend: request and reply")
    request, reply = spec["legend"]
    layout = "feed" if feed else "slides"
    if len(spec["grid"]) == 1:
        layout += " single"
    scene = Template((ASSETS / "scene.html").read_text(encoding="utf-8")).substitute(
        width=width, height=height, duration=start, layout=layout,
        title=text(spec["title"], "title"), brand=text(spec["brand"], "brand"), logo=logo,
        note=text(spec["note"], "note"), request=text(request, "legend"), reply=text(reply, "legend"),
        cards="\n".join(cards), rails="\n".join(rails), flights="\n".join(flights), captions="\n".join(captions))
    index = f"""<!doctype html>
<html><head><meta charset="utf-8"><title>{text(spec["title"], "title")}</title>
<style>body{{margin:0}}#main{{position:relative;width:{width}px;height:{height}px;overflow:hidden}}</style>
<script src="assets/gsap.min.js"></script></head><body>
<div id="main" data-composition-id="main" data-start="0" data-duration="{start}" data-width="{width}" data-height="{height}">
  <div id="flow" class="clip" data-composition-id="flow" data-composition-src="compositions/flow.html"
    data-track-index="1" data-track-kind="graphics" data-start="0" data-duration="{start}"
    data-width="{width}" data-height="{height}"></div>
</div>
<script>window.__timelines=window.__timelines||{{}};window.__timelines.main=gsap.timeline({{paused:true}});</script>
</body></html>
"""
    return index, scene, files


def build(args):
    spec = json.loads(args.flow.read_text(encoding="utf-8-sig"))
    index, scene, files = compose(spec, (args.assets or args.flow.parent).resolve(), args.format == "feed")
    project = args.project
    if not args.gsap.is_file():
        raise FileNotFoundError(f"Provide a local GSAP distribution with --gsap ({args.gsap} not found)")
    if project.exists() and any(p.name != ".hyperframes" for p in project.iterdir()):
        raise FileExistsError(f"Use a new project directory to preserve existing edits: {project}")
    (project / "assets").mkdir(parents=True)
    (project / "compositions").mkdir()
    shutil.copyfile(args.gsap, project / "assets" / "gsap.min.js")
    for path, filename in files.items():
        shutil.copyfile(path, project / filename)
    (project / "index.html").write_text(index, encoding="utf-8")
    (project / "compositions" / "flow.html").write_text(scene, encoding="utf-8")
    print(f"Project: {project.resolve()}")


def export(args):
    project = args.project.resolve(strict=True)
    npx = shutil.which("npx")
    if not npx or not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise RuntimeError("Node.js 22+, npx, FFmpeg and FFprobe are required")
    hf = [npx, "--offline", "--no-install", HYPERFRAMES]
    env = dict(os.environ, HYPERFRAMES_NO_TELEMETRY="1", HYPERFRAMES_NO_UPDATE_CHECK="1",
               HYPERFRAMES_SKIP_SKILLS="1")
    out = project / "renders"
    out.mkdir(exist_ok=True)
    video, gif = out / "flow.mp4", out / "flow.gif"
    if video.exists() or (args.gif and gif.exists()):
        raise FileExistsError(f"Move previous exports out of {out} before rendering")
    check = subprocess.run([*hf, "check", "--strict", "--samples", "21", "--json"],
                           cwd=project, env=env, stdout=subprocess.PIPE)
    if check.returncode:
        raise RuntimeError(check.stdout.decode("utf-8"))
    report = json.loads(check.stdout)
    if not report["ok"] or report.get("browserSkipped"):
        raise RuntimeError(check.stdout.decode("utf-8"))
    subprocess.run([*hf, "render", "--fps", "30", "--quality", "delivery", "--video-frame-format", "png",
                    "--strict", "--no-best-effort", "--output", str(video.relative_to(project))],
                   cwd=project, env=env, check=True)
    if args.gif:
        # One global palette and fixed dithering keep the static diagram still between frames.
        filters = ("fps=25/2,scale='min(1280,iw)':-2:flags=lanczos,split[a][b];"
                   "[a]palettegen=reserve_transparent=1[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle")
        subprocess.run(["ffmpeg", "-v", "error", "-n", "-i", video, "-filter_complex", filters,
                        "-loop", "0", gif], check=True)
    for path in [video, gif] if args.gif else [video]:
        subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                        "stream=codec_name,width,height,avg_frame_rate,duration:format=filename,size", path], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(required=True)
    create = commands.add_parser("build", help="write a new project, without network access")
    create.add_argument("flow", type=Path)
    create.add_argument("project", type=Path)
    create.add_argument("--assets", type=Path, help="icon root (default: directory of the JSON file)")
    create.add_argument("--gsap", type=Path, default=Path("node_modules/gsap/dist/gsap.min.js"))
    create.add_argument("--format", choices=("slides", "feed"), default="slides")
    create.set_defaults(run=build)
    render = commands.add_parser("export", help="check and render an existing project locally")
    render.add_argument("project", type=Path)
    render.add_argument("--gif", action="store_true", help="also derive an infinitely looping GIF")
    render.set_defaults(run=export)
    args = parser.parse_args()
    try:
        args.run(args)
    except (OSError, ValueError, KeyError, TypeError, ET.ParseError, RuntimeError, subprocess.CalledProcessError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
