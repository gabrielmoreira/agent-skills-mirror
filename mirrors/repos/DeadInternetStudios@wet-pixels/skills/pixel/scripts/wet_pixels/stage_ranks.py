"""Pack coplanar actors into shared lighting surfaces while retaining every actor's registration."""

from __future__ import annotations

from collections import defaultdict
from math import ceil

from . import stage_parts
from .brush import integer
from .stage_paint import _source, infer_contact, number, registration

MAX_PATCHES = 162
EXCLUDE = {"attach", "drift", "footsteps", "fabric", "drape"}


def still(base, spec, atlas):
    """Treat a binary still as one complete arrangement in its original cell."""
    doc = _source(base, spec)
    reason = None
    if doc.count != 1:
        reason = "a rank still needs one cel"
    elif max(doc.size) > 510:
        reason = "the cell exceeds 510 × 510 pixels"
    elif spec.keys() & {"normal", "response"} or any(layer.role != "paint" for layer in doc.layers):
        reason = "the still has a separate map"
    elif number(spec.get("relief", 0), 0, 1, "relief"):
        reason = "relief depends on the finished silhouette"
    else:
        paint = doc.flatten()
        if any(paint.getchannel("A").histogram()[1:255]):
            reason = "the still has soft alpha"
    if reason:
        if spec.get("compose") == "require":
            raise stage_parts.Bake(f"{spec['name']}: {reason}")
        atlas.reasons[spec["name"]] = reason
        return atlas.add(base, spec, doc=doc)
    box = paint.getchannel("A").getbbox()
    if infer_contact(spec):
        doc.pivot = doc.width // 2, box[3] if box else doc.height
    flattened = len(doc.layers) > 1
    parts = []
    if box:
        name = "flattened" if flattened else doc.layers[0].name
        parts.append(stage_parts.Part(name, box[:2], paint.crop(box)))
    score = stage_parts.Score(doc.size, 1, 0, parts, [((0, 0),) * len(parts)], [0])
    hold = registration(doc.frames[0])
    return {
        "cell": list(doc.size),
        "pivot": list(doc.pivot),
        "loop": doc.loop,
        "frames": [hold],
        "score": {
            "schema": 1,
            "phases": 1,
            "levels": 0,
            "flattened": flattened,
            "hold_ms": hold["ms"],
            "pose": [0],
            "offsets": stage_parts.pack_offsets(score),
            **atlas.add_parts(spec, doc, score, flattened=flattened),
        },
    }


def _eligible(face):
    return (
        face["kind"] == "actor"
        and "score" in face
        and face.get("rank", True)
        and not EXCLUDE.intersection(face)
    )


def _bounds(face):
    x = face["left"]
    w, h = face["span"]
    bottom = face["depth"] - face["lift"]
    reverse = 0
    if "wind" in face and not face["wind"].get("signed"):
        # A directional bank reverses around its registered pivot, which need not be centered.
        reverse = (2 * face["pivot"][0] - face["cell"][0]) * face["scale"]
        if face["flip"]:
            reverse = -reverse
    return x + min(0, reverse), bottom - h, x + w + max(0, reverse), bottom


def _key(face):
    scale = face["scale"]
    x, y, _, _ = _bounds(face)
    return scale, face["casts"], face.get("snow_catch", 1), x % scale, y % scale


def _depths(faces, snap):
    """Greedy sorted clusters of diameter at most twice the allowed displacement."""
    classes = defaultdict(set)
    for face in faces:
        if _eligible(face):
            classes[_key(face)].add(face["depth"])
    result = {}
    for key, values in classes.items():
        pending = sorted(values, reverse=True)
        while pending:
            first = pending.pop()
            rows = [first]
            while pending and pending[-1] <= first + 2 * snap:
                rows.append(pending.pop())
            center = (first + rows[-1]) // 2
            for depth in rows:
                result[key, depth] = center
    return result


def _rank(faces, members, depth, bounds):
    x, y, right, bottom = bounds
    first = faces[members[0]]
    scale = first["scale"]
    origins = []
    for i in members:
        _, top, _, _ = _bounds(faces[i])
        origins.append([(faces[i]["left"] - x) // scale, (top - y) // scale])
    span = [right - x, bottom - y]
    return {
        "kind": "actor",
        "name": f"@rank-{members[0]}",
        "members": members,
        "origins": origins,
        "left": x,
        "depth": depth,
        "lift": depth - bottom,
        "span": span,
        "cell": [n // scale for n in span],
        "scale": scale,
        "casts": first["casts"],
        "snow_catch": first.get("snow_catch", 1),
        "flip": False,
        "frames": [{"ms": 1}],
        "score": {"schema": 1},
    }


def _split_gaps(faces, members, depth, bounds):
    """Measure gaps in space, then restore plan order within each connected stretch."""
    current = []
    left, top, right, bottom = bounds[members[0]]
    for i in sorted(members, key=lambda j: bounds[j][0]):
        x, y, r, b = bounds[i]
        if current and x - right > 64:
            yield _rank(faces, sorted(current), depth, (left, top, right, bottom))
            current = []
        if not current:
            left, top, right, bottom = bounds[i]
        else:
            top, right, bottom = min(y, top), max(r, right), max(b, bottom)
        current.append(i)
    yield _rank(faces, sorted(current), depth, (left, top, right, bottom))


def group(faces: list[dict], *, snap: int = 0, width: int = 1022) -> list[dict]:
    """Group only compatible actors. Keep positions on the same cell grid in both axes."""
    integer(snap, 0, 2, label="rank_snap")
    integer(width, 1, 1022, label="rank width")
    depths = _depths(faces, snap)
    target = [depths[_key(f), f["depth"]] if _eligible(f) else f["depth"] for f in faces]
    bounds = [_bounds(f) for f in faces]
    batches = defaultdict(list)
    for i, face in enumerate(faces):
        if _eligible(face):
            batches[target[i], _key(face)].append(i)
    result = []
    for (depth, key), indices in batches.items():
        scale = key[0]
        members = []
        box = union = bounds[indices[0]]
        blocked = []
        for i in indices:
            x, t, r, b = bounds[i]
            if r - x > width * scale or b - t > 1022 * scale:
                raise ValueError(f"{faces[i]['name']} does not fit the rank page")
            if members:
                blocked.extend(bounds[j] for j in range(members[-1] + 1, i) if target[j] == depth)
                left, top, right, bottom = box
                union = min(x, left), min(t, top), max(r, right), max(b, bottom)
                # A non-member painted after this rank must not cover an actor painted after it.
                split = (
                    union[2] - union[0] > width * scale
                    or union[3] - union[1] > 1022 * scale
                    or any(a < r and c > x for a, _, c, _ in blocked)
                )
                if split:
                    result.extend(_split_gaps(faces, members, depth, bounds))
                    members = []
                    blocked = []
            box = union if members else bounds[i]
            members.append(i)
        if members:
            result.extend(_split_gaps(faces, members, depth, bounds))
    return sorted(result, key=lambda r: r["members"][0])


def _estimate(faces, rank, *, drawn=False):
    total = 0.0
    members = rank["members"]
    for i in members:
        face = faces[i]
        score = face["score"]
        if len(face["frames"]) == 1 or ("parts_of" in score) != drawn:
            continue
        x, y, r, b = _bounds(face)
        count = 0
        for j in members:
            left, top, right, bottom = _bounds(faces[j])
            if left < r and x < right and top < b and y < bottom:
                count += 1
        if drawn:
            parts = max(map(len, score["parts_of"]))
            hold = min(frame["ms"] for frame in face["frames"])
        else:
            parts = len(score["parts"]) + max(map(len, score.get("stamps_of", {}).values()), default=0)
            hold = score["hold_ms"]
        total += parts * count * (1000 / hold) * 0.00975 / 60
    return total


def _budget(faces, ranks, budget):
    """Adjust the authored clock deterministically, never queue per-frame work."""
    order = sorted(ranks, key=lambda item: item["depth"])
    costs = [_estimate(faces, r) for r in order]
    fixed = sum(_estimate(faces, r, drawn=True) for r in order)
    if fixed > budget:
        raise ValueError("Drawn clips exceed compose_budget_ms. Raise the budget or use rank: false.")
    adjustments = []
    while fixed + sum(costs) > budget:
        changed = False
        for i, rank in enumerate(order):
            if fixed + sum(costs) <= budget:
                break
            if not costs[i]:
                continue
            moving = [
                faces[j]
                for j in rank["members"]
                if len(faces[j]["frames"]) > 1 and "parts_of" not in faces[j]["score"]
            ]
            if any(f["score"]["hold_ms"] > 300000 for f in moving):
                continue
            for face in moving:
                face["score"]["hold_ms"] *= 2
                for frame in face["frames"]:
                    frame["ms"] *= 2
                if "wind" in face:
                    face["wind"]["period_ms"] *= 2
            costs[i] *= 0.5
            changed = True
            adjustments.append(
                {
                    "rank": rank["name"],
                    "depth": rank["depth"],
                    "actors": len(moving),
                    "hold_ms": [f["score"]["hold_ms"] for f in moving],
                }
            )
        if not changed:
            raise ValueError("The requested compose_budget_ms cannot be met with these holds")
    return fixed + sum(costs), adjustments


def _patch_columns(ranks, ordinary, spares):
    reserved = 42 + (ordinary - 2 + spares) * 4
    for rank in ranks:
        rank["columns"] = min(8, max(2, ceil(rank["span"][0] / 48)))
    while reserved + 2 * sum(r["columns"] for r in ranks) > MAX_PATCHES:
        widest = max((r for r in ranks if r["columns"] > 2), key=lambda r: r["span"][0])
        widest["columns"] -= 1


def configure(plan, scene, atlas, max_surfaces):
    snap = integer(plan.get("rank_snap", 0), 0, 2, label="rank_snap")
    reserve = integer(plan.get("spare_surfaces", 2), 0, max_surfaces - 2, label="spare_surfaces")
    budget = number(plan.get("compose_budget_ms", 2.0), 0.000001, 600000, "compose_budget_ms")
    faces = scene["surfaces"]
    ranks = group(faces, snap=snap)
    by_first = {r["members"][0]: r for r in ranks}
    members = {i for rank in ranks for i in rank["members"]}
    if not members:
        reserve = 0
    lights = [
        by_first[i] if i in by_first else {"source": i}
        for i in range(len(faces))
        if i not in members or i in by_first
    ]
    if len(lights) + reserve > max_surfaces:
        rows = len({faces[i]["depth"] for i in members})
        detail = f"{len(members)} actors in {rows} rows need {len(ranks)} ranks. "
        raise ValueError(
            detail + f"{len(lights)} lighting surfaces and {reserve} spares exceed "
            f"the {max_surfaces} surface limit. Try rank_snap up to 2 or fewer separate actors."
        )
    _patch_columns(ranks, len(lights) - len(ranks), reserve)
    estimated, changes = _budget(faces, ranks, budget)
    page_faces = [faces[i] for i in range(len(faces)) if i not in members] + ranks
    spares = []
    for j in range(reserve):
        cell = [max(faces[i]["cell"][axis] for i in members) for axis in range(2)]
        spares.append({"cell": cell, "name": f"@spare-{j}", "score": {}})
    layout = stage_parts.pages(page_faces + spares)
    if layout and layout["size"][0] ** 2 * layout["layers"] > 8 * 1024**2:
        raise ValueError("The ranks and spare surfaces exceed the pose page budget")
    if layout:
        scene["pages"] = layout
    scene["faces"] = lights
    scene["spares"] = [s["score"]["page"] for s in spares]
    atlas.rank_report = {
        "count": len(ranks),
        "actors": len(members),
        "surfaces": len(lights),
        "spares": reserve,
        "estimated_ms": round(estimated, 6),
        "compose_budget_ms": budget,
        "adjustments": changes,
    }
