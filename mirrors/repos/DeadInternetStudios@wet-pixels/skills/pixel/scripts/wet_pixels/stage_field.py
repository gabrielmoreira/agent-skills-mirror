"""Finite travelling gusts. A delayed spring lookup has no playback or seek history."""

from __future__ import annotations

from bisect import bisect_right
from hashlib import sha256
from itertools import accumulate
from math import atan2, ceil, cos, exp, floor, hypot, isfinite, pi, sin, sqrt, tau

from .brush import integer
from .stage_paint import number

STEP_MS = 1000 / 30
DEFAULT = (500, 600, 1400)
ZERO = (0.0, 0.0)


def _finite(value, label):
    if type(value) not in (int, float) or not isfinite(value):
        raise ValueError(f"{label} must be a finite number")
    return float(value)


def bend(settings):
    if not isinstance(settings, dict) or settings.keys() != {"hz", "damping"}:
        raise ValueError("Give wind.bend both hz and damping")
    hz = _finite(settings["hz"], "wind.bend.hz")
    if hz <= 0:
        raise ValueError("wind.bend.hz must be positive")
    return {"hz": hz, "damping": number(settings["damping"], 0.05, 0.99, "wind.bend.damping")}


def _gust(data, cycle, shapes):
    if not isinstance(data, dict) or data.keys() - {
        "at_ms",
        "from_x",
        "speed",
        "gain",
        "rise_ms",
        "hold_ms",
        "fall_ms",
        "slant",
    }:
        raise ValueError("Give each gust its time, origin, speed, gain, shape and optional slant")
    shape = tuple(
        integer(data.get(key), low, 86400000, label="gust." + key)
        for key, low in [("rise_ms", 1), ("hold_ms", 0), ("fall_ms", 1)]
    )
    shapes.setdefault(shape, len(shapes))
    speed = _finite(data.get("speed"), "gust.speed")
    if not speed:
        raise ValueError("gust.speed must be nonzero")
    return {
        "shape": shapes[shape],
        "at_ms": integer(data.get("at_ms"), 0, cycle - 1 if cycle else 2**53 - 1, label="gust.at_ms"),
        "from_x": _finite(data.get("from_x"), "gust.from_x"),
        "speed": speed,
        "gain": _finite(data.get("gain"), "gust.gain"),
        "slant": _finite(data.get("slant", 0), "gust.slant"),
    }


def envelope(shape, ms):
    rise, hold, fall = shape
    return max(0.0, min(ms / rise, 1.0, (rise + hold + fall - ms) / fall))


def curve(shape, hz, damping):
    """Exact damped response to each held midpoint input. The zero state at t=0 is implicit."""
    w, h = tau * hz, STEP_MS / 1000
    a, wd = damping * w, w * sqrt(1 - damping**2)
    if not isfinite(w * w) or wd == 0:
        raise ValueError("Choose a representable wind.bend.hz")
    decay = exp(-a * h)
    c, s = cos(wd * h), sin(wd * h) / wd
    x = v = 0.0
    states = []
    end = sum(shape)
    while True:
        t = len(states) * STEP_MS
        u = envelope(shape, t + STEP_MS / 2)
        x, v = (
            u + decay * ((c + a * s) * (x - u) + s * v),
            decay * (-w * w * s * (x - u) + (c - a * s) * v),
        )
        states.append([round(x, 6), round(v, 6)])
        if len(states) * STEP_MS >= end and abs(x) < 0.001:
            # After the envelope, extrema decay monotonically. Bound the very next extremum
            # before stopping so a crossing of zero cannot truncate the next swing.
            b = (v + a * x) / wd
            next_peak = ((atan2(b, x) - atan2(a, wd)) % pi) / wd
            if exp(-a * next_peak) * hypot(x, b) * (wd / w) < 0.001:
                return states
        if len(states) >= 86400 * 30:
            raise ValueError("Reduce the gust tail to fit a 24-hour stage")


def sample(states, ms):
    if ms <= 0 or ms >= len(states) * STEP_MS:
        return 0.0
    value = ms / STEP_MS
    i = floor(value)
    if i >= len(states):
        return 0.0
    t = value - i
    x, v = states[i - 1] if i else ZERO
    y, u = states[i]
    return x + t * t * (3 - 2 * t) * (y - x) + t * (1 - t) * ((1 - t) * v - t * u) / 30


def _check_tail(length, cycle):
    if cycle and length > cycle:
        raise ValueError(f"Gust tail is {ceil(length)} ms, longer than the {cycle} ms cycle")


def configure(spec, scene, atlas):
    from .stage_motion import logical_frames

    raw = spec.get("gusts", [])
    if not isinstance(raw, list):
        raise ValueError("Give gusts a list of travelling fronts")
    cycle = scene["cycle_ms"]
    shapes = {}
    gusts = [_gust(item, cycle, shapes) for item in raw]
    if not shapes:
        shapes[DEFAULT] = 0  # Shape zero is available to a host even without a scripted gust.
    if gusts:
        for shape in shapes:
            _check_tail(sum(shape), cycle)
    curves, lookup = [], {}
    for face in scene["surfaces"]:
        bank = face.get("wind")
        if not bank:
            continue
        period = bank["period_ms"]
        if cycle and cycle % period:
            atlas.warnings.append(
                f"{face['name']}: cycle_ms {cycle} is not a multiple of the {period} ms wind period"
            )
        if "bend" not in bank and not bank.get("stagger"):
            continue
        holds = [f["ms"] for f in logical_frames(face)[: bank["phases"]]]
        if bank.get("stagger"):
            count = ceil(min(holds) * 60 / 1000)
            if round((count - 1) * 1000 / 60) >= min(holds):
                count -= 1
            seed = int.from_bytes(sha256(face["name"].encode()).digest()[:4], "big")
            face["offset_ms"] += round((seed % count) * 1000 / 60)
        if "bend" not in bank:
            continue
        settings = bank["bend"]
        if len(set(holds)) == 1:
            settings["hold_ms"] = holds[0]
        else:
            settings["starts"] = list(accumulate([0, *holds[:-1]]))
        indices = []
        for shape in shapes:
            key = (shape, settings["hz"], settings["damping"])
            if key not in lookup:
                states = curve(*key)
                if gusts:
                    _check_tail(len(states) * STEP_MS, cycle)
                lookup[key] = len(curves)
                curves.append(states)
            indices.append(lookup[key])
        settings["curves"] = indices
    scene["field"] = {
        "schema": 1,
        "step_ms": STEP_MS,
        "shapes": [list(shape) for shape in shapes],
        "curves": curves,
        "gusts": gusts,
    }
    if any("drip" in actor for actor in scene["surfaces"]):
        scene["field"]["drops_move_water"] = spec.get("drops_move_water", False)


def clock(face, ms):
    bank = face["wind"]
    settings = bank["bend"]
    t = ms + face["offset_ms"]
    if "hold_ms" in settings:
        return t - t % settings["hold_ms"]
    local = t % bank["period_ms"]
    starts = settings["starts"]
    return t - local + starts[bisect_right(starts, local) - 1]


def _wind(scene, point, ms, base, settings=None):
    field = scene["field"]
    x, z = point
    for gust in field["gusts"]:
        speed = gust["speed"]
        delay = (x - gust["from_x"]) / speed + gust["slant"] * (z - scene["horizon"]) / abs(speed)
        if delay < 0:
            continue
        age = ms - gust["at_ms"] - 1000 * delay
        if not isfinite(age):
            continue
        # A long transit can span many cycles. The tail check permits at most one active copy.
        if scene["cycle_ms"]:
            age %= scene["cycle_ms"]
        i = gust["shape"]
        if settings is None:
            value = envelope(field["shapes"][i], age)
        else:
            value = sample(field["curves"][settings["curves"][i]], age)
        base += gust["gain"] * value
    return max(-1.0, min(base, 1.0))


def wind_at(scene, point, ms):
    """Unfiltered field at a point in the plan. Roof and cloth queries keep using climate."""
    base = scene["wind"]
    if keys := scene["keys"]:
        t = ms % scene["cycle_ms"]
        i = bisect_right(keys, t, key=lambda row: row["ms"]) - 1
        a, b = keys[i], keys[(i + 1) % len(keys)]
        span = (b["ms"] or scene["cycle_ms"]) - a["ms"]
        base = a["wind"] + (b["wind"] - a["wind"]) * (t - a["ms"]) / span
    return _wind(scene, point, ms, base) if "field" in scene else base


def contact(face):
    x = face["cell"][0] - face["pivot"][0] if face["flip"] else face["pivot"][0]
    return face["left"] + x * face["scale"], face["depth"]


def response(scene, face, ms, *, at=None):
    from .stage_motion import _breeze

    bank = face["wind"]
    t = clock(face, ms)
    base, water = _breeze(scene, face, t, bank)
    if "fabric" in face:
        # Moisture is still a function of actual rain time, independent of the gust hold.
        _, water = _breeze(scene, face, ms, bank)
    return _wind(scene, at or contact(face), t, base, bank["bend"]), water


def bend_of(scene, face, ms):
    return response(scene, face, ms)[0]


RING_MS = 800
MAX_DRIPS = 16


def _timer(face, spec, cycle):
    name = face["name"]
    if not isinstance(spec, dict) or spec.keys() - {"socket", "start_ms", "interval_ms", "drop"}:
        raise ValueError(f"{name}: drip accepts socket, interval_ms, start_ms and drop")
    if "score" not in face or "attach" in face:
        raise ValueError(f"{name}: drip needs a composed actor with its own contact")
    socket = spec.get("socket")
    if not isinstance(socket, str) or not socket:
        raise ValueError(f"{name}: give drip a socket")
    if "wind" in face and not face["wind"].get("signed"):
        raise ValueError(f"{name}: use a signed wind bank for a fixed drip socket")
    period = integer(spec.get("interval_ms"), 1, 86400000, label="drip.interval_ms")
    start = integer(spec.get("start_ms", 0), 0, cycle - 1 if cycle else 2**53 - 1, label="drip.start_ms")
    size = _finite(spec.get("drop", 1.5), "drip.drop")
    if size <= 0:
        raise ValueError("drip.drop must be positive")
    top = face["lift"] + face["span"][1]
    heights = []
    for frame in face["frames"]:
        if socket not in frame.get("sockets", {}):
            raise ValueError(f"{name}: drip needs socket {socket} on every pose")
        x, y = frame["sockets"][socket]
        height = top - y * face["scale"]
        if height <= 0 or y < 0 or not 0 <= x <= face["cell"][0]:
            raise ValueError(f"{name}: keep drip socket {socket} inside the cell and above ground")
        heights.append(height)
    times = range(start, cycle, period) if cycle else [start]
    if len(times) > 8192:
        raise ValueError(f"{name}: limit the timer to 8192 releases per cycle")
    return {
        "socket": socket,
        "size": size,
        "release_ms": list(times),
        "interval_ms": period,
        "max_fall_ms": ceil(1000 * sqrt(max(heights) / 150)),
    }


def timers(plan, faces, atlas):
    """Timer trial only. Reserve the complete fall before allocating ranks or spare pages."""
    actors = [f for f in faces if f["kind"] == "actor"]
    pending = []
    for i, (face, actor) in enumerate(zip(actors, plan["actors"], strict=True)):
        if "drip" in actor:
            timer = _timer(face, actor["drip"], plan.get("cycle_ms", 0))
            pending.append((face["depth"], i, timer))
    stamp = atlas.drop_stamp()
    for j, (_, i, timer) in enumerate(sorted(pending, reverse=True)):
        face = actors[i]
        if j >= MAX_DRIPS:
            warning = f"{face['name']}: only the nearest {MAX_DRIPS} actors can drip"
            if warning not in atlas.warnings:
                atlas.warnings.append(warning)
            continue
        extra = ceil(max(0, face["lift"]) / face["scale"])
        if face["cell"][1] + extra > 1022:
            raise ValueError(f"{face['name']}: the lifted drip needs a page taller than 1022 pixels")
        face["cell"][1] += extra
        face["span"][1] += extra * face["scale"]
        face["lift"] -= extra * face["scale"]
        face["drip"] = {**timer, "stamp": stamp}


def releases(drip, cycle, after, through):
    """Visit releases in (after, through], newest first, including across the loop seam."""
    times = drip["release_ms"]
    if not cycle:
        last = times[0] + (floor(through) - times[0]) // drip["interval_ms"] * drip["interval_ms"]
        yield from range(last, max(floor(after), times[0] - 1), -drip["interval_ms"])
        return
    base = floor(through / cycle) * cycle
    i = bisect_right(times, through - base)
    while True:
        if not i:
            base -= cycle
            i = len(times)
        i -= 1
        t = base + times[i]
        if t <= after:
            break
        yield t


def _flights(scene, face, ms, tail=0):
    from . import stage_motion, stage_preview

    drip = face["drip"]
    scale = face["scale"]
    top = face["lift"] + face["span"][1]
    width = face["cell"][0]
    for release in releases(drip, scene["cycle_ms"], ms - drip["max_fall_ms"] - tail, ms):
        start = stage_motion.wind_pose(scene, face, release)[0] if "wind" in face else 0
        frame = stage_preview._cel(face, release, start)
        x, y = frame["sockets"][drip["socket"]]
        # Sockets are grid intersections. Stamp the pixel to the right in screen space.
        x = max(0, min(width - 1, x - int(face["flip"])))
        height = top - y * scale
        elapsed = ms - release
        yield x, y, elapsed, elapsed - 1000 * sqrt(height / 150)


def drops(scene, face, ms):
    """Top of each visible two-texel stamp in the actor's unmirrored cell."""
    return [
        (x, y + floor(150 * (elapsed / 1000) ** 2 / face["scale"]))
        for x, y, elapsed, age in _flights(scene, face, ms)
        if age < 0
    ]


def rings(scene, ms):
    """Newest landings, in stage pixels and milliseconds, independent of rain and live water."""
    result = []
    for face in scene["surfaces"]:
        if "drip" not in face:
            continue
        for x, _, _, age in _flights(scene, face, ms, RING_MS):
            if 0 <= age < RING_MS:
                u = face["cell"][0] - 1 - x if face["flip"] else x
                result.append((face["left"] + u * face["scale"], face["depth"], age, face["drip"]["size"]))
    return sorted(result, key=lambda row: row[2])[:8]
