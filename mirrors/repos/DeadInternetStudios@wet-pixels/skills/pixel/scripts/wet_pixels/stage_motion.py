"""Wind poses, moving attachments and seekable moisture for the pixel stage."""

from __future__ import annotations

from base64 import b64encode
from bisect import bisect_left, bisect_right
from math import ceil, expm1, floor, sin

from . import stage_parts, wind
from .brush import integer
from .stage_paint import _source, cutout, infer_contact, number, registration
from .vault import slug

# Match the Godot Vector3 round trip at a half step between two drawings.
# One part in ten million is below the resolution of the stage's pose bank.
WIND_EPSILON = 1e-7


def _score(doc, motion, spec, corrected=None):
    if spec.get("compose") == "never":
        raise stage_parts.Bake("composition disabled")
    if spec.get("fabric", False) is not False:
        raise stage_parts.Bake("fabric dye depends on the finished silhouette")
    if "drape" in spec:
        raise stage_parts.Bake("drape shifts rows of a finished cel")
    if "drift" in spec:
        raise stage_parts.Bake("drift uses a resting cel")
    for key in ("normal", "response"):
        if key in spec:
            raise stage_parts.Bake(f"the {key} map describes a finished cel")
    if number(spec.get("relief", 0), 0, 1, "relief"):
        raise stage_parts.Bake("relief depends on the finished silhouette")
    score = corrected or stage_parts.compile_score(doc, motion["tracks"], levels=motion.get("levels", 3))
    sockets = wind.cluster_sockets(doc, motion["tracks"], motion.get("sockets"))
    if set(sockets.values()) - {part.name for part in score.parts}:
        raise stage_parts.Bake("a moving socket belongs to an empty layer")
    return score, sockets


def add_motion(base, spec, atlas):
    """A signed track bank has the same clock, marks and pose indices on both storage paths."""
    if not isinstance(spec["motion"], str) or not spec["motion"] or "source" not in spec:
        raise ValueError("Give motion a local cluster JSON file and a source drawing")
    ms = integer(spec.get("ms", 100), 1, 600000, label="hold (ms)")
    doc = _source(base, spec)
    if doc.count != 1:
        raise ValueError("Motion tracks need one source cel. Omit motion for a hand-drawn clip.")
    motion = wind.read_motion(base / spec["motion"])
    corrected = None
    if "fixes" in spec:
        from . import fixes

        path, record = fixes.actor_history(base, spec, atlas, [base / spec["source"]])
        corrected, entries, skipped = fixes.apply(
            doc, spec["source"], path, motion, allow_stale=atlas.allow_stale, record=record
        )
        atlas.skipped.extend({"actor": spec["name"], **item} for item in skipped)
        atlas.corrections[spec["name"]] = [entry["id"] for entry in entries]
    try:
        score, sockets = _score(doc, motion, spec, corrected)
    except stage_parts.Bake as reason:
        if spec.get("compose") == "require":
            raise stage_parts.Bake(f"{spec['name']}: {reason}") from reason
        atlas.reasons[spec["name"]] = str(reason)
        bank = wind.clusters(doc, ms=ms, **motion)
        if corrected and corrected.stamps:
            fixes.bake_stamps(bank, corrected)
        phases = bank.count // (2 * motion.get("levels", 3) + 1)
        return atlas.add(base, spec, doc=bank), phases

    frames = []
    names = [part.name for part in score.parts]
    for offsets in score.arrangements:
        hold = wind.cluster_hold(doc, ms, sockets, dict(zip(names, offsets, strict=True)))
        frames.append(registration(hold))
    if infer_contact(spec):
        baseline = max(
            (
                p.at[1] + p.paint.height + dy
                for a in score.arrangements
                for p, (_, dy) in zip(score.parts, a, strict=True)
            ),
            default=doc.height,
        )
        doc.pivot = doc.width // 2, baseline
    data = {
        "cell": list(doc.size),
        "pivot": list(doc.pivot),
        "loop": True,
        "frames": frames,
        "score": {
            "schema": 1,
            "hold_ms": ms,
            "phases": score.phases,
            "levels": score.levels,
            **atlas.add_parts(spec, doc, score),
            "pose": score.pose,
            "offsets": stage_parts.pack_offsets(score),
        },
    }
    return data, score.phases


def logical_frames(actor):
    if "score" in actor:
        return [actor["frames"][i] for i in actor["score"]["pose"]]
    return actor["frames"]


def wind_bank(value, actor, *, motion_phases=None):
    if not isinstance(value, dict) or value.keys() - {
        "phases",
        "direction",
        "gain",
        "wet_weight",
        "response_ms",
        "signed",
        "bend",
        "stagger",
    }:
        raise ValueError(
            "Use phases, direction, signed, gain, wet_weight, response_ms, bend and stagger for wind"
        )
    if "clips" in actor:
        raise ValueError("Use one sheet of wind poses, separate from the actor's action clips")
    frames = logical_frames(actor)
    phases = integer(value.get("phases", motion_phases or 1), 1, 4096, label="wind.phases")
    if motion_phases and phases != motion_phases:
        raise ValueError(f"wind.phases is {phases}, but the motion tracks have {motion_phases} phases")
    groups, remainder = divmod(len(frames), phases)
    if remainder or groups < 2:
        raise ValueError("Wind needs at least two complete groups with the same number of phases")
    signed = value.get("signed", motion_phases is not None)
    if type(signed) is not bool:
        raise ValueError("wind.signed must be true or false")
    if signed and ("direction" in value or groups % 2 == 0):
        raise ValueError("Signed wind needs odd groups from left through calm to right. Omit direction.")
    if any(f["ms"] != frames[i % phases]["ms"] for i, f in enumerate(frames)):
        raise ValueError("Wind groups must share the same frame timing")
    extra = {}
    if "bend" in value:
        from .stage_field import bend

        extra["bend"] = bend(value["bend"])
    if type(value.get("stagger", False)) is not bool:
        raise ValueError("wind.stagger must be true or false")
    if value.get("stagger"):
        extra["stagger"] = True
    return {
        **extra,
        "phases": phases,
        "groups": groups,
        **({"signed": True} if signed else {}),
        "period_ms": sum(f["ms"] for f in frames[:phases]),
        "direction": integer(value.get("direction", 1), -1, 1, label="wind.direction"),
        "gain": number(value.get("gain", 1), 0, 16, "wind.gain"),
        "wet_weight": number(value.get("wet_weight", 0.44), 0, 1, "wind.wet_weight"),
        "response_ms": integer(value.get("response_ms", 180), 0, 600000, label="wind.response_ms"),
    }


def drape(source, actor):
    """A hanging panel bends beneath a fixed seam, in source pixels."""
    value = source["drape"]
    if "wind" in source or "drift" in source:
        raise ValueError("Choose one of drape, wind or drift for an actor")
    if not isinstance(value, dict) or value.keys() - {"pin", "reach", "response_ms", "wet_weight"}:
        raise ValueError("drape accepts pin, reach, response_ms and wet_weight")
    height = actor["cell"][1]
    pin = integer(value.get("pin", 1), 1, height - 1, label="drape.pin")
    if not 0 <= actor["pivot"][1] <= pin:
        raise ValueError("Put the panel pivot in the fixed rows at the top of the drape")
    limit = min(32, height - pin)
    return {
        "pin": pin,
        "reach": integer(value.get("reach", min(4, limit)), 1, limit, label="drape.reach"),
        "wet_weight": number(value.get("wet_weight", 0.5), 0, 1, "drape.wet_weight"),
        "response_ms": integer(value.get("response_ms", 170), 0, 600000, label="drape.response_ms"),
    }


def _anchor(ref, faces, default):
    name, socket = slug(ref["actor"]), slug(ref["socket"])
    for parent in faces:
        if parent["name"] != name or parent["kind"] != "actor":
            continue
        for frame in parent["frames"]:
            if socket not in frame.get("sockets", {}):
                raise ValueError(f"{name} needs socket {socket} on every frame")
        return {
            "actor": name,
            "socket": socket,
            "depth": integer(ref.get("depth", default), -256, 256, label="attachment depth"),
        }
    raise ValueError(f"The attachment needs an earlier actor named {name}")


def lamp_mount(light, faces):
    ref = light["attach"]
    if not isinstance(ref, dict) or not {"actor", "socket"} <= ref.keys() <= {"actor", "socket", "depth"}:
        raise ValueError("A light attachment needs actor, socket and optional depth")
    if light.keys() & {"at", "height", "orbit", "phase", "period_ms"} or light.get("draggable", False):
        raise ValueError("A mounted lamp follows its socket. Omit position, orbit and dragging.")
    return _anchor(ref, faces, 1)


def attach(obj, faces):
    ref = obj["attach"]
    keys = {"actor", "socket", "depth", "follow_flip"}
    if not isinstance(ref, dict) or not {"actor", "socket"} <= ref.keys() <= keys:
        raise ValueError("attach needs actor, socket and optional depth or follow_flip")
    if type(ref.get("follow_flip", False)) is not bool:
        raise ValueError("attach.follow_flip must be true or false")
    if "at" in obj or "lift" in obj:
        raise ValueError("An attached actor takes its position from the socket. Omit at and lift.")
    mount = _anchor(ref, faces[:-1], -1)
    if ref.get("follow_flip"):
        mount["follow_flip"] = True
    return mount


def _coefficients(face, rain, wind):
    # Constant rain gives an exponential approach to the balance of absorption
    # and evaporation. The deeper folds take up and release water more slowly.
    cloth = face.get("fabric")
    if cloth:
        soak, dry = 3.0 * rain / cloth["soak_ms"], 3.0 * (1 - rain) / cloth["dry_ms"]
        rates = (soak + dry, 0.44 * soak + 0.50 * dry)
        targets = (soak / rates[0], 0.44 * soak / rates[1])
    else:
        rates = targets = (0.0, 0.0)
    lag = face.get("wind", face.get("drape", {})).get("response_ms", 0)
    return (*rates, 1.0 / lag if lag else 0.0), (*targets, wind)


def _advance(values, rates, targets, dt):
    return [v + (t - v) * -expm1(-r * dt) for v, r, t in zip(values, rates, targets)]


def _cover_edges(owner, roofs):
    """Wind intervals for which the rain ray hits an opaque texel above the pivot."""
    px, py = owner["pivot"]
    x = owner["left"] + (owner["cell"][0] - px if owner["flip"] else px) * owner["scale"]
    y = owner["lift"] + owner["span"][1] - py * owner["scale"]
    intervals = []
    for roof, mask in roofs:
        width, depth = roof["span"]
        v = owner["depth"] - roof["depth"] + depth
        reach = 0.48 * (roof["lift"] - y)
        dx = x - roof["left"]
        if reach <= 0 or not 0 <= v < depth or dx + reach < 0 or dx - reach >= width:
            continue
        # The projected coordinate is dx - wind * reach. A solid run [a,b)
        # therefore casts a rain shadow on ((dx-b)/reach, (dx-a)/reach].
        if mask is None:
            intervals.append(((dx - width) / reach, dx / reach))
        else:
            row = v % mask.height
            first = None
            for u in range(width + 1):
                if u < width and mask.getpixel((u % mask.width, row)):
                    if first is None:
                        first = u
                elif first is not None:
                    intervals.append(((dx - u) / reach, (dx - first) / reach))
                    first = None
    edges = []
    for lo, hi in sorted(intervals):
        if hi < -1 or lo >= 1:
            continue
        if edges and lo <= edges[-1]:
            edges[-1] = max(edges[-1], hi)
        else:
            edges.extend((lo, hi))
    return edges


def bake_weather(scene, atlas):
    faces = scene["surfaces"]
    roofs = []
    fixed = scene.get("environment", {}).get("shelter") == "fixed"
    if "interaction" in scene or any("fabric" in face for face in faces):
        images = {id(frame): cel for frame, cel, _, _ in atlas.items}
        for top in faces:
            if top["kind"] == "top":
                alpha = cutout(images[id(top["frames"][0])])
                mask = alpha.convert("1") if alpha.getextrema()[0] == 0 else None
                if mask is not None:
                    top["shelter"] = b64encode(mask.tobytes()).decode("ascii")
                roofs.append((top, mask))
    # A garment and all its accessories share the wearer's rain shadow.
    # A knot changing position between drawings must not restart absorption.
    owners = {}
    for face in faces:
        if face["kind"] != "actor":
            continue
        owner = owners[face["attach"]["actor"]] if "attach" in face else face
        owners[face["name"]] = owner
        if "fabric" in face or "wind" in face or "drape" in face:
            edges = _cover_edges(owner, roofs) if "fabric" in face else []
            if fixed:
                edges = [-2.0, 2.0] if bisect_left(edges, 0.0) % 2 else []
            if edges:
                face["rain_shadow"] = True
            _track(face, scene, edges)


def _track(face, scene, edges):
    """Solve the periodic initial condition once, without simulating an entire day."""
    keys = scene["keys"]
    if not keys:
        if bisect_left(edges, scene["wind"]) % 2:
            face["sheltered"] = True
        return
    spans = []
    time_constants = [0.0, 0.0, 0.0]
    values = [0.0, 0.0, 0.0]
    for i, start in enumerate(keys):
        end = keys[(i + 1) % len(keys)]
        duration = (end["ms"] or scene["cycle_ms"]) - start["ms"]
        dr, dw = end["rain"] - start["rain"], end["wind"] - start["wind"]
        # Subdivide by the change in weather, independent of the movie frame rate.
        steps = min(duration, max(1, ceil(abs(dr) * 32), ceil(abs(dw) * 16)))
        cuts = {duration * j // steps for j in range(steps + 1)}
        # Add each actual crossing, even when the opening is a single pixel.
        if dw:
            for edge in edges:
                cross = round(duration * (edge - start["wind"]) / dw)
                if 0 < cross < duration:
                    cuts.add(cross)
        cuts = sorted(cuts)
        for a, b in zip(cuts, cuts[1:]):
            u = (a + b) * 0.5 / duration
            rain, wind = start["rain"] + dr * u, start["wind"] + dw * u
            if bisect_left(edges, wind) % 2:
                rain = 0.0
            rates, targets = _coefficients(face, rain, wind)
            spans.append((start["ms"] + a, b - a, rain, wind, rates, targets))
            values = _advance(values, rates, targets, b - a)
            for k, rate in enumerate(rates):
                time_constants[k] += rate * (b - a)
    # Each complete period maps x to A*x+B. Its fixed point is B/(1-A).
    values = [v / -expm1(-k) if k else 0.0 for v, k in zip(values, time_constants)]
    track = []
    for t, dt, rain, wind, rates, targets in spans:
        track.append([t, rain, wind, *values])
        values = _advance(values, rates, targets, dt)
    face["weather_track"] = track


def _smooth(a, b, t):
    v = min(1.0, max(0.0, (t - a) / (b - a)))
    return v * v * (3.0 - 2.0 * v)


def _breeze(scene, face, ms, bank):
    rain, wind = 0.0 if face.get("sheltered") else scene["rain"], scene["wind"]
    dt = max(0, ms)
    initial = [0.0, 0.0, wind]
    if track := face.get("weather_track"):
        t = ms % scene["cycle_ms"]
        start, rain, wind, *initial = track[bisect_right(track, t, key=lambda row: row[0]) - 1]
        dt = t - start
        if not bank["response_ms"]:
            keys = scene["keys"]
            i = bisect_right(keys, t, key=lambda k: k["ms"]) - 1
            a, b = keys[i], keys[(i + 1) % len(keys)]
            wind = a["wind"] + (b["wind"] - a["wind"]) * (t - a["ms"]) / (
                (b["ms"] or scene["cycle_ms"]) - a["ms"]
            )
    fast, _, filtered = _advance(initial, *_coefficients(face, rain, wind), dt)
    breeze = filtered if bank["response_ms"] else wind
    water = _smooth(0.08, 0.88, fast) * face.get("fabric", {}).get("strength", 0.0)
    return breeze, water


def wind_pose(scene, face, ms, *, flipped=None, at=None):
    bank = face["wind"]
    if "bend" in bank:
        from . import stage_field

        breeze, water = stage_field.response(scene, face, ms, at=at)
    else:
        breeze, water = _breeze(scene, face, ms, bank)
    pull = min(1.0, abs(breeze) * bank["gain"]) * (1.0 - bank["wet_weight"] * water)
    if bank.get("signed"):
        # A rooted object has distinct left and right poses. Its trunk never mirrors.
        center = bank["groups"] // 2
        step = int(0.5 + (pull + WIND_EPSILON) * center)
        mirror = face["flip"] if flipped is None else flipped
        row = center - step if (breeze < 0) != mirror else center + step
        return row * bank["phases"], False
    row = int(0.5 + (pull + WIND_EPSILON) * (bank["groups"] - 1))
    return row * bank["phases"], breeze * bank["direction"] < -WIND_EPSILON


def drape_rows(scene, face, ms):
    """Match the pinned silhouette sampled by the stage at an absolute time."""
    panel = face["drape"]
    breeze, water = _breeze(scene, face, ms, panel)
    pin = panel["pin"]
    length = face["cell"][1] - pin
    phase = (ms + face["offset_ms"]) // 60 * 0.54
    force = abs(breeze) * panel["reach"] * (1 - panel["wet_weight"] * water)
    result = [0] * pin
    for row in range(1, length + 1):
        u = row / length
        wave = 0.16 * sin(phase - 4.7 * u) + 0.085 * sin(phase * 1.7 - 7 * u)
        amount = floor(0.5 + force * u * (0.78 + 0.22 * u + wave) + WIND_EPSILON)
        goal = min(panel["reach"], amount) * (-1 if breeze < 0 else 1)
        result.append(max(result[-1] - 1, min(result[-1] + 1, goal)))
    return result


def facing(face, placed):
    flipped = face["flip"]
    if (mount := face.get("attach")) and mount.get("follow_flip"):
        parent, _, transform, _ = placed[mount["actor"]]
        if transform[3] != parent["flip"]:
            flipped = not flipped
    return flipped


def anchor(mount, placed):
    parent, pose, (left, z, height, mirrored), offsets = placed[mount["actor"]]
    sx, sy = pose["sockets"][mount["socket"]]
    if mirrored:
        sx = parent["cell"][0] - sx
    if offsets:
        sx += offsets[max(0, min(len(offsets) - 1, sy - 1))]
    return (
        left + sx * parent["scale"],
        z + mount["depth"],
        height + parent["span"][1] - sy * parent["scale"] + mount["depth"],
    )


def placement(face, frame, placed, reverse=False, rows=()):
    """Return left, depth, lift and facing. A socket is a point on the source cell grid."""
    scale = face["scale"]
    px, py = face["pivot"]
    flipped = facing(face, placed) != reverse
    x, depth, lift = face["left"], face["depth"], face["lift"]
    if mount := face.get("attach"):
        u, depth, v = anchor(mount, placed)
        x = u - (face["cell"][0] - px if flipped else px) * scale
        lift = v + py * scale - face["span"][1]
    elif reverse:
        x += (2 * px - face["cell"][0]) * scale * (1 if flipped else -1)
    if face["kind"] == "actor":
        placed[face["name"]] = (face, frame, (x, depth, lift, flipped), rows)
    return x, depth, lift, flipped
