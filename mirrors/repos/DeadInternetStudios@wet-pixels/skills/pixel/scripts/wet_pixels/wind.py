"""Draw editable wind poses from a tied strip or independently painted clusters."""

from __future__ import annotations

from copy import deepcopy
from math import acos, ceil, cos, floor, hypot, pi, sin, tau
from pathlib import Path

from . import files
from .brush import integer, point
from .drawing import Drawing
from .stage_paint import MAX_AREA, cutout
from .vault import read_json, write_json


def _path(w, h, strength, phase):
    # One unit of arc length per painted column. Tension at the knot damps
    # the traveling wave. Wide bands need a larger minimum radius of bend.
    amplitude = min(0.54, 0.125 * w / h) * strength
    rest = acos(0.986 * strength)
    points = [(0.0, 0.0)]
    tangents = []
    x = y = 0.0
    for i in range(w):
        u = (i + 0.5) / w
        wave = sin(tau * (phase - 0.87 * u)) + 0.22 * sin(tau * (2 * phase - 1.65 * u + 0.18))
        angle = rest + strength * 0.18 * (u - 0.5) + amplitude * (0.25 + 0.75 * u) * wave
        dx, dy = (0.0, 1.0) if angle >= pi * 0.5 else (cos(angle), sin(angle))
        tangents.append((dx, dy))
        x, y = x + dx, y + dy
        points.append((x, y))
    # Adjacent columns share their complete cross-section. Bisecting the
    # angle keeps the painted hem continuous at a bend.
    edges = []
    for i, (x, y) in enumerate(points):
        a, b = tangents[max(0, i - 1)]
        c, d = tangents[min(i, w - 1)]
        length = hypot(a + c, b + d)
        nx, ny = -(b + d) / length, (a + c) / length
        # The tie is a grid boundary. An odd strip needs one more pixel
        # below it or a quarter turn would duplicate one of the painted rows.
        upper, lower = h // 2, h - h // 2
        edges.append(((x - nx * upper, y - ny * upper), (x + nx * lower, y + ny * lower)))
    return points, tangents, edges


def _pixels(quad):
    # Scan at texel centers. Half-open intervals assign every shared edge
    # to exactly one column, including the straight vertical rest pose.
    ys = [y for _, y in quad]
    for j in range(ceil(min(ys) - 0.5), ceil(max(ys) - 0.5)):
        y = j + 0.5
        hits = []
        for i, (x0, y0) in enumerate(quad):
            x1, y1 = quad[i - 1]
            if (y0 <= y) != (y1 <= y):
                hits.append(x0 + (y - y0) * (x1 - x0) / (y1 - y0))
        hits.sort()
        for a, b in zip(hits[::2], hits[1::2]):
            for x in range(ceil(a - 0.5), ceil(b - 0.5)):
                yield x, j


def _normal(color, c, s):
    # Tangent green points up, while the painting's y coordinate points down.
    x, y, blue, alpha = color
    if not alpha:
        return color
    x, y = x - 128, y - 128
    red = max(0, min(255, 128 + round(x * c + y * s)))
    green = max(0, min(255, 128 + round(y * c - x * s)))
    return red, green, blue, alpha


def _thread(points, tangents):
    """Pick a continuous distinct texel for every column of a one-pixel cord."""
    # The nearest two rows and columns form a narrow corridor around the
    # curve. A least-error chain avoids dropping stripes near 45 degrees.
    scores = {}
    back = []
    for (x, y), (c, s) in zip(points, tangents):
        x += 0.5 * c - 0.5
        y += 0.5 * s - 0.5
        costs, links = {}, {}
        for u in (floor(x), floor(x) + 1):
            for v in (floor(y), floor(y) + 1):
                cost = (u - x) ** 2 + (v - y) ** 2
                if scores:
                    choices = [
                        (value, p)
                        for p, value in scores.items()
                        if 0 <= u - p[0] <= 1 and abs(v - p[1]) <= 1 and (u - p[0]) * c + (v - p[1]) * s > 0
                    ]
                    if not choices:
                        continue
                    prev, links[u, v] = min(choices)
                    cost += prev
                costs[u, v] = cost
        scores = costs
        back.append(links)
    last = min(scores, key=scores.get)
    path = [last]
    for links in reversed(back[1:]):
        path.append(links[path[-1]])
    return list(reversed(path))


def _draw(source, result, index, path, height):
    points, tangents, edges = path
    px, py = result.pivot
    frame = result.frames[index]
    frame.sockets["tie"] = (px, py)
    frame.sockets["tip"] = (px + round(points[-1][0]), py + round(points[-1][1]))
    layers = [
        (image.load(), dst.images[index].load(), dst.role == "normal")
        for image, dst in zip(source, result.layers)
    ]
    thread = _thread(points, tangents) if height == 1 else None
    for i, (c, s) in enumerate(tangents):
        x0, y0 = points[i]
        upper, lower = edges[i]
        top, bottom = edges[i + 1]
        pixels = [thread[i]] if thread else _pixels((upper, top, bottom, lower))
        for x, y in pixels:
            offset = (y + 0.5 - y0) * c - (x + 0.5 - x0) * s
            row = max(0, min(height - 1, floor(offset + height // 2)))
            for src, dst, normal in layers:
                color = src[i, row]
                dst[px + x, py + y] = _normal(color, c, s) if normal else color


def poses(source: Drawing, *, groups=9, phases=8, ms=80):
    """Return one editable drawing. Paint left to right with the tied end first."""
    integer(groups, 2, 64, label="wind groups")
    integer(phases, 1, 64, label="wind phases")
    integer(ms, 1, 600000, label="hold (ms)")
    if source.count != 1:
        raise ValueError("Use one horizontal strip, at least two columns wide, tied on the left")
    bounds = cutout(source.flatten()).getbbox()
    if bounds is None or bounds[2] - bounds[0] < 2:
        raise ValueError("Paint at least two visible columns of the strip before making wind poses")
    w, h = bounds[2] - bounds[0], bounds[3] - bounds[1]
    if h > w:
        raise ValueError("Lay the strip out horizontally, with its tied end on the left")
    images = [layer.images[0].crop(bounds) for layer in source.layers]
    count = groups * phases
    if w * w * count > 2 * MAX_AREA:
        raise ValueError("Use a shorter strip or fewer poses for the stage atlas")
    paths = [_path(w, h, k / (groups - 1), j / phases) for k in range(groups) for j in range(phases)]
    # One shared registration for every strength and phase.
    corners = [p for _, _, edges in paths for pair in edges for p in pair]
    left = floor(min(x for x, _ in corners)) - 1
    top = floor(min(y for _, y in corners)) - 1
    width = ceil(max(x for x, _ in corners)) + 1 - left
    height = ceil(max(y for _, y in corners)) + 1 - top
    if (4096 // width) * (4096 // height) < count:
        raise ValueError("Use a shorter strip or fewer poses for the stage atlas")
    result = Drawing(
        width, height, count=count, ms=ms, pivot=(-left, -top), palette=source.palette, clip="wind"
    )
    result.layers.clear()
    for layer in source.layers:
        result.add_layer(layer.name, layer.role)
    for i, path in enumerate(paths):
        _draw(images, result, i, path, h)
    return result


def fits_track(size, bounds, path):
    """Every occupied pixel must stay in the cell at both extremes of the signed bank."""
    x0, y0, x1, y1 = bounds
    side = min(x0, size[0] - x1)
    return all(abs(dx) <= side and -y0 <= dy <= size[1] - y1 for dx, dy in path)


def cluster_tracks(source: Drawing, tracks, levels):
    """Validate full-strength travel and return integer paths with their common phase count."""
    integer(levels, 1, 31, label="wind levels per side")
    if source.count != 1 or not isinstance(tracks, dict) or not tracks:
        raise ValueError("Give one layered cel and a motion track for each moving layer")
    paths = {}
    phases = None
    for name, path in tracks.items():
        layer = source.layer(name)
        if not isinstance(path, (tuple, list)) or not path or (phases and len(path) != phases):
            raise ValueError("Every cluster needs the same positive number of phases")
        phases = len(path)
        if phases * (2 * levels + 1) > 4096:
            raise ValueError("Use fewer wind phases or levels")
        paths[name] = [point(offset) for offset in path]
        ink = layer.images[0].getchannel("A").getbbox()
        if ink and not fits_track(source.size, ink, paths[name]):
            raise ValueError(f"Leave room around {name} for the full travel in both directions")
    return paths, phases


def cluster_sockets(source, paths, sockets):
    sockets = {} if sockets is None else sockets
    if not isinstance(sockets, dict) or any(
        mark not in source.frames[0].sockets or not isinstance(name, str) or name not in paths
        for mark, name in sockets.items()
    ):
        raise ValueError("Map each moving socket to a layer with a motion track")
    return sockets


def cluster_hold(source, ms, sockets, offsets):
    """Keep authored registration intact, moving only marks tied to a track."""
    hold = deepcopy(source.frames[0])
    hold.ms = ms
    for mark, name in sockets.items():
        x, y = hold.sockets[mark]
        dx, dy = offsets[name]
        hold.sockets[mark] = point((x + dx, y + dy))
    return hold


def clusters(source: Drawing, tracks, *, levels=3, ms=100, sockets=None):
    """Make signed wind poses from rigid pixel clusters on separate layers.

    Give each moving layer a cycle of (dx, dy) pixel offsets at full right
    wind. Left gusts reverse dx alone. Each cluster carries its original ink,
    holes and optional sockets. Unlisted layers and the root stay fixed.
    """
    integer(ms, 1, 600000, label="hold (ms)")
    paths, phases = cluster_tracks(source, tracks, levels)
    sockets = cluster_sockets(source, paths, sockets)
    count = phases * (2 * levels + 1)
    if source.width * source.height * count > MAX_AREA:
        raise ValueError("Use a smaller cluster bank to fit the stage atlas")
    result = Drawing(
        *source.size, count=count, ms=ms, pivot=source.pivot, palette=source.palette, clip="wind"
    )
    result.layers.clear()
    for layer in source.layers:
        result.add_layer(layer.name, layer.role)
    for i in range(count):
        group, phase = divmod(i, phases)
        force = (group - levels) / levels
        offsets = {}
        for name, path in paths.items():
            dx, dy = path[phase]
            offsets[name] = round(dx * force), round(dy * abs(force))
        for src, dst in zip(source.layers, result.layers, strict=True):
            dst.images[i].paste(src.images[0], offsets.get(src.name, (0, 0)))
        result.frames[i] = cluster_hold(source, ms, sockets, offsets)
    return result


def write(source, output, *, groups=9, phases=8, ms=80):
    """Save new drawing sources and a portable editable plan, without launching Godot."""
    output = files.require_new(output)
    doc = poses(files.open_art(Path(source)), groups=groups, phases=phases, ms=ms)
    width, height = max(96, 2 * doc.width + 20), max(64, doc.height + 24)
    if width > 4096 or height > 2160:
        raise ValueError("Use a shorter strip to fit the stage viewport")
    actor = {
        "name": "strip",
        "source": "strip",
        "at": [width // 2, height - 10],
        "lift": height - 20 - doc.pivot[1],
        "wind": {"phases": phases},
        "fabric": True,
    }
    weather = [(0, 0), (0.9, 0), (1, 0.95), (0.25, 0.9), (-0.75, 0.3), (-1, 0), (-0.5, 0), (0, 0)]
    plan = {"size": [width, height], "horizon": height // 2, "actors": [actor]}
    return _publish(output, doc, plan, weather)


def read_motion(motion):
    spec = read_json(Path(motion))
    if not isinstance(spec, dict) or "tracks" not in spec or spec.keys() - {"tracks", "levels", "sockets"}:
        raise ValueError("Cluster JSON needs tracks and may also specify levels and sockets")
    if "sockets" in spec and not isinstance(spec["sockets"], dict):
        raise ValueError("Map each moving socket to a layer")
    return spec


def write_clusters(source, motion, output, *, ms=100):
    """Make a portable, unlit wind study with still holds and both gust directions."""
    output = files.require_new(output)
    spec = read_motion(motion)
    doc = clusters(files.open_art(Path(source)), ms=ms, **spec)
    phases = len(next(iter(spec["tracks"].values())))
    width = max(96, doc.width + 24)
    height = max(64, min(2160, 2 * doc.height + 24))
    if width > 4096 or doc.height + 24 > height:
        raise ValueError("Use a smaller layered drawing to fit the stage viewport")
    actor = {
        "name": "clusters",
        "source": "clusters",
        "at": [(width - doc.width) // 2 + doc.pivot[0], max(height // 2 + 4, doc.height + 12)],
        "lift": doc.height - doc.pivot[1],
        "wind": {"signed": True, "phases": phases},
    }
    plan = {
        "size": [width, height],
        "horizon": height // 2,
        "actors": [actor],
        "lights": [],
        "view": "paint",
        "hour": 13,
    }
    return _publish(output, doc, plan, [(v, 0) for v in (0, -1, -1, 0, 0, 1, 1, 0)])


def _publish(output, doc, plan, weather):
    actor = plan["actors"][0]
    phases = actor["wind"]["phases"]
    period = doc.frames[0].ms * phases
    cycle = max(1, ceil(7200 / period)) * period
    if cycle > 86400000:
        raise ValueError("Use fewer or shorter phases for a preview cycle of at most 24 hours")
    plan.update(
        {
            "cycle_ms": cycle,
            "keys": [
                {"ms": i * cycle // len(weather), "wind": v, "rain": r} for i, (v, r) in enumerate(weather)
            ],
        }
    )
    with files.publish(output) as folder:
        doc.save(folder / actor["source"])
        write_json(folder / "plan.json", plan)
    return {
        "drawing": str(output / actor["source"]),
        "plan": str(output / "plan.json"),
        "frames": doc.count,
        "groups": doc.count // phases,
        "phases": phases,
        "duration_ms": period,
        "pivot": list(doc.pivot),
    }
