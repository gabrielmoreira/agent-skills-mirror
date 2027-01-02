"""Translate edits on a finished pose back to their original layer and cell coordinates."""

from __future__ import annotations

from collections import Counter
from hashlib import sha256
from pathlib import Path
from math import ceil, sqrt

from PIL import Image, ImageDraw

from . import files, review, stage_parts, wind
from .board import _font
from .brush import hex_color, integer, rgba
from .drawing import read_png
from .vault import canonical, read_json, write_json

RING = ((0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1))
SCOPES = ("ink", "overlap", "arrangement", "pose")


def pixel(image, x, y):
    if 0 <= x < image.width and 0 <= y < image.height:
        color = image.getpixel((x, y))
        return hex_color(color) if color[3] else None
    return None


def ring(image, x, y):
    return [pixel(image, x + dx, y + dy) for dx, dy in RING]


def _offsets(offsets):
    return [list(p) for p in offsets]


def _difference(a, b):
    return [a[0] - b[0], a[1] - b[1]]


def _matches(entry, score, indices, k):
    key = entry["scope"]
    offsets = score.arrangements[k]
    if key == "overlap":
        p, q = indices[entry["over"]], indices[entry["under"]]
        return _difference(offsets[p], offsets[q]) == entry["delta"]
    if key == "arrangement":
        return entry.get("parts", list(indices)) == list(indices) and _offsets(offsets) == entry["offsets"]
    if key == "pose":
        return (
            entry["row"] <= 2 * score.levels
            and entry["phase"] < score.phases
            and score.pose[entry["row"] * score.phases + entry["phase"]] == k
        )
    return True


def _cell(entry, offsets, index):
    x, y = entry["at"]
    if entry["scope"] in ("ink", "overlap"):
        dx, dy = offsets[index]
        return x + dx, y + dy
    return x, y


def _stamp(score, entry, private, index, matches):
    if entry["scope"] == "pose":
        pose = entry["row"] * score.phases + entry["phase"]
        if pose not in private:
            old = score.pose[pose]
            new = len(score.arrangements)
            score.arrangements.append(score.arrangements[old])
            score.stamps_of[new] = list(score.stamps_of.get(old, ()))
            score.pose[pose] = new
            private.add(pose)
        matches = [score.pose[pose]]
    erase = entry["after"] is None
    # Erasures still need an opaque stencil. They copy empty addresses through it.
    mask = Image.new("RGBA", (1, 1), (0, 0, 0, 255) if erase else rgba(entry["after"]))
    part = stage_parts.Part(entry["part"], tuple(entry["at"]), mask)
    relative = entry["scope"] == "overlap"
    for k in matches:
        score.stamps_of.setdefault(k, []).append(len(score.stamps))
    score.stamps.append(
        stage_parts.Stamp(part, index, relative, erase, entry["id"], entry["scope"], entry.get("under"))
    )


def _guard(image, x, y, entry):
    """Report a better location, never silently move a correction to it."""

    def decode(text):
        return tuple(bytes.fromhex(text[1:])) + (255,) if text else None

    w, h = image.size
    colors = decode(entry["before"]), decode(entry["after"])
    neighbors = list(map(decode, entry["ring"]))
    pixels = image.load()

    def at(u, v):
        if 0 <= u < w and 0 <= v < h:
            c = pixels[u, v]
            if c[3]:
                return c
        return None

    def strength(u, v):
        return 4 * (at(u, v) in colors) + sum(
            at(u + dx, v + dy) == c for (dx, dy), c in zip(RING, neighbors)
        )

    here = strength(x, y)
    if here == 12:
        return None
    best, count, suggestion = -1, 0, None
    for v in range(max(y - 6, 0), min(h, y + 7)):
        for u in range(max(x - 6, 0), min(w, x + 7)):
            if (u, v) == (x, y):
                continue
            value = strength(u, v)
            if value > best:
                best, count, suggestion = value, 1, [u, v]
            elif value == best:
                count += 1
    if here >= 9 and here >= best:
        return None
    if best >= 11 and count == 1:
        return {"status": "moved", "suggested": suggestion}
    return {"status": "conflict"}


def _inside(cell, point):
    return 0 <= point[0] < cell[0] and 0 <= point[1] < cell[1]


def _witness(entry, score, indices):
    """Check a stamp where it was authored, or a matching relation after retiming."""
    if entry["part"] not in indices or (
        entry["scope"] == "overlap" and (entry["over"] != entry["part"] or entry["under"] not in indices)
    ):
        return None
    index = indices[entry["part"]]
    matches = [k for k in range(len(score.arrangements)) if _matches(entry, score, indices, k)]
    if not matches or any(
        not _inside(score.cell, _cell(entry, score.arrangements[k], index)) for k in matches
    ):
        return None
    k = next((k for k in matches if _offsets(score.arrangements[k]) == entry.get("context")), matches[0])
    point = _cell(entry, score.arrangements[k], index)
    return index, matches, k, point


def _issue(entry, at, failure=None, *, k=None):
    item = {key: entry[key] for key in ("id", "part", "scope", "at")}
    item.update(failure or {"status": "conflict"})
    if k is not None:
        item.update(arrangement=k, cell=list(at))
    return item


def actor_history(base, actor, atlas, sources):
    """Read one consistent snapshot per ledger. Repeated actors must name the same source."""
    from . import ledger

    if not isinstance(actor["fixes"], str) or not actor["fixes"]:
        raise ValueError("Give fixes a local correction ledger")
    path = base / actor["fixes"]
    key = path.resolve()
    if key not in atlas.histories:
        atlas.histories[key] = ledger.load(path), set()
    record, selected = atlas.histories[key]
    for source in sources:
        if source is not None and source.name == record["source"]:
            selected.add(source.resolve())
    if len(selected) > 1:
        raise ValueError(f"Correction source {record['source']} is ambiguous in this stage")
    return path, record


def _guarded(record):
    """Undo a predecessor without invalidating the guard of its replacement."""
    from . import ledger

    active = ledger.active(record)
    if len(record["entries"]) == len(active):
        return active
    live = {entry["id"] for entry in active}
    previous = {}
    resolved = []
    for entry in record["entries"]:
        if entry["op"] != "set":
            continue
        prior = previous.get(entry.get("replaces"))
        if prior and prior["id"] not in live:
            entry = {**entry, "before": prior["before"]}
        previous[entry["id"]] = entry
        if entry["id"] in live:
            resolved.append(entry)
    return resolved


def apply(doc, source, path, motion, *, allow_stale=False, record=None):
    """Resolve fixes on the compiler's private drawing, before publishing any output."""
    from . import ledger

    if record is None:
        record = ledger.load(path)
    if record["source"] != Path(source).name:
        raise ValueError(f"{path} belongs to {record['source']}, not {Path(source).name}")
    entries = _guarded(record)
    if any("crop" in e for e in entries):
        raise ValueError("A drawn clip correction needs its original cels. Omit motion or --clusters.")
    layers = {layer.name: layer.images[0] for layer in doc.layers if layer.role == "paint"}
    applied, skipped = [], []
    paths = None
    for entry in entries:
        if entry["scope"] != "ink":
            continue
        image = layers.get(entry["part"])
        at = entry["at"]
        if image is None or not _inside(doc.size, at):
            skipped.append(_issue(entry, at))
        elif failure := _guard(image, *at, entry):
            skipped.append(_issue(entry, at, failure))
        else:
            if entry["after"] is not None and pixel(image, *at) is None:
                if paths is None:
                    paths, _ = wind.cluster_tracks(doc, motion["tracks"], motion.get("levels", 3))
                x, y = at
                if not wind.fits_track(doc.size, (x, y, x + 1, y + 1), paths.get(entry["part"], ())):
                    skipped.append(_issue(entry, at, {"status": "conflict", "reason": "outside travel"}))
                    continue
            image.putpixel(at, rgba(entry["after"]))
            applied.append(entry)

    score = stage_parts.compile_score(doc, motion["tracks"], levels=motion.get("levels", 3))
    indices = {part.name: i for i, part in enumerate(score.parts)}
    private = set()
    for scope in ("overlap", "arrangement", "pose"):
        for entry in entries:
            if entry["scope"] != scope:
                continue
            witness = _witness(entry, score, indices)
            if witness is None:
                skipped.append(_issue(entry, entry["at"]))
                continue
            index, matches, k, at = witness
            image, owners = picture(score, k)
            if owners.getpixel(at) > index + 1:
                skipped.append(_issue(entry, at, k=k))
                continue
            if failure := _guard(image, *at, entry):
                skipped.append(_issue(entry, at, failure, k=k))
                continue
            _stamp(score, entry, private, index, matches)
            applied.append(entry)
    if skipped and not allow_stale:
        lines = []
        for item in skipped:
            pos = tuple(item.get("cell", item["at"]))
            line = f"{item['id']} {item['status']}   {item['part']} {pos}"
            if "reason" in item:
                line += " " + item["reason"]
            if "suggested" in item:
                line += f" looks like {tuple(item['suggested'])} now"
            lines.append(line)
        lines.append(f"Run pixel fix review {source} --fixes {path} --clusters MOTION -o review.png")
        raise ValueError("\n".join(lines))
    return score, applied, skipped


def apply_clip(scores, sources, path, allow_stale=False, *, record=None):
    """Apply an ink edit only to the exact original layer crop, across all of its occurrences."""
    from . import ledger

    if record is None:
        record = ledger.load(path)
    selected = {s for s in sources if s is not None and Path(s).name == record["source"]}
    if not selected:
        raise ValueError(f"{path} belongs to {record['source']}, outside this clip set")
    if len(selected) > 1:
        raise ValueError(f"Correction source {record['source']} is ambiguous in this clip set")
    parts = {}
    for source, score in zip(sources, scores, strict=True):
        if source not in selected:
            continue
        for part in score.parts:
            parts.setdefault((part.name, part.crop), []).append(part.paint)
    applied, skipped = [], []
    for entry in _guarded(record):
        if "crop" not in entry:
            raise ValueError("A wind correction needs motion or --clusters")
        targets = parts.get((entry["part"], entry["crop"]), [])
        at = tuple(entry["at"])
        if not targets or not _inside(targets[0].size, at):
            skipped.append(_issue(entry, at))
        elif conflict := _guard(targets[0], *at, entry):
            skipped.append(_issue(entry, at, conflict))
        else:
            for image in targets:
                image.putpixel(at, rgba(entry["after"]))
            applied.append(entry)
    if skipped and not allow_stale:
        ids = ", ".join(item["id"] for item in skipped)
        raise ValueError(f"Review {ids} in {path}. The original drawn crop or its ink has changed.")
    return applied, skipped


def bake_stamps(bank, score):
    """Resolve conditional edits into ordinary cels, keeping the bank's holds and sockets intact."""
    for pose, k in enumerate(score.pose):
        if k not in score.stamps_of:
            continue
        bank.layers[0].images[pose] = picture(score, k)[0]
        for layer in bank.layers[1:]:
            layer.images[pose] = Image.new("RGBA", score.cell)


def load(source, clusters, fixes=None, *, record=None):
    doc = files.open_art(source)
    if clusters is None:
        score = stage_parts.compile_clip(doc)
        if fixes is not None:
            apply_clip([score], [Path(source).name], fixes, record=record)
        return doc, score
    motion = wind.read_motion(clusters)
    if fixes is not None:
        score, _, _ = apply(doc, source, fixes, motion, record=record)
    else:
        score = stage_parts.compile_score(doc, motion["tracks"], levels=motion.get("levels", 3))
    wind.cluster_sockets(doc, motion["tracks"], motion.get("sockets"))
    return doc, score


def picture(score, k):
    """Return original pigment and one-based layer indices for the selected arrangement."""
    image = Image.new("RGBA", score.cell)
    owners = Image.new("I", score.cell)
    for index, part, (x, y), erase, _ in score.layers(k):
        mask = part.paint.getchannel("A")
        box = (x, y, x + part.paint.width, y + part.paint.height)
        image.paste((0, 0, 0, 0) if erase else part.paint, box, mask)
        owners.paste(0 if erase else index + 1, box, mask)
    return image, owners


def _owner(owners, x, y):
    def get(u, v):
        return owners.getpixel((u, v)) if 0 <= u < owners.width and 0 <= v < owners.height else 0

    near = [get(x + dx, y + dy) for dx, dy in RING]
    top = get(x, y)
    anchor = top or max(near[::2]) or max(near)
    if not anchor:
        raise ValueError(f"Nothing here to attach to at ({x}, {y})")
    counts = Counter(index for index in near if index and index != anchor)
    other = min(counts, key=lambda i: (-counts[i], abs(anchor - i), -i), default=0)
    return anchor - 1, other - 1


def _stamp_at(score, k, x, y):
    """The last painter may be an erasing stamp, even when the visible address is empty."""
    if k not in score.stamps_of:
        return None
    for _, part, (u, v), _, rect in reversed(list(score.layers(k))):
        if pixel(part.paint, x - u, y - v) is not None:
            return score.stamps[rect - len(score.parts)] if rect >= len(score.parts) else None
    return None


def _choices(doc, score, pose, image, owners, x, y, after):
    k = score.pose[pose]
    offsets = score.arrangements[k]
    stamp = _stamp_at(score, k, x, y)
    if stamp:
        index = stamp.after_part
        other = next((i for i, p in enumerate(score.parts) if p.name == stamp.under), -1)
    else:
        index, other = _owner(owners, x, y)
    part = score.parts[index]
    if score.parts_of is not None:
        dx, dy = offsets[score.parts_of[k].index(index)]
        u, v = x - part.at[0] - dx, y - part.at[1] - dy
        if not _inside(part.paint.size, (u, v)):
            raise ValueError(f"Edit the source layer to expand the crop of {part.name} at {(x, y)}")
        ink = {
            "part": part.name,
            "crop": part.crop,
            "at": [u, v],
            "before": pixel(part.paint, u, v),
            "ring": ring(part.paint, u, v),
            "after": after,
            "cel": pose,
            "origin": [x - u, y - v],
        }
        return {"cell": [x, y], "proposed": "ink", "choices": {"ink": ink}}
    dx, dy = offsets[index]
    sx, sy = x - dx, y - dy
    original = doc.layer(part.name).images[0]
    common = {"part": part.name, "after": after}
    choices = {}
    if 0 <= sx < doc.width and 0 <= sy < doc.height:
        choices["ink"] = {
            **common,
            "at": [sx, sy],
            "before": pixel(original, sx, sy),
            "ring": ring(original, sx, sy),
        }
    conditional = {**common, "before": pixel(image, x, y), "ring": ring(image, x, y)}
    if other >= 0:
        choices["overlap"] = {
            **conditional,
            "at": [sx, sy],
            "over": part.name,
            "under": score.parts[other].name,
            "delta": _difference(offsets[index], offsets[other]),
            "context": _offsets(offsets),
        }
    choices["arrangement"] = {
        **conditional,
        "at": [x, y],
        "offsets": _offsets(offsets),
        "parts": [p.name for p in score.parts],
    }
    row, phase = divmod(pose, score.phases)
    choices["pose"] = {**conditional, "at": [x, y], "row": row, "phase": phase}
    proposed = "overlap" if other >= 0 else "ink" if "ink" in choices else "arrangement"
    if stamp:
        # Preserve the artist's previous scope. A broader correction would be hidden under it.
        proposed = stamp.scope
        choices = {s: choices[s] for s in SCOPES[SCOPES.index(proposed) :] if s in choices}
    return {"cell": [x, y], "proposed": proposed, "choices": choices}


def _groups(pixels):
    """Connected edits share a line only when their suggested anchors agree."""
    by_cell = {tuple(p["cell"]): p for p in pixels}
    groups = []
    for xy in list(by_cell):
        if xy not in by_cell:
            continue
        lead = by_cell.pop(xy)
        members = [lead]
        key = _group_key(lead)
        for item in members:
            x, y = item["cell"]
            for dx, dy in RING:
                neighbor = x + dx, y + dy
                if neighbor in by_cell and _group_key(by_cell[neighbor]) == key:
                    members.append(by_cell.pop(neighbor))
        groups.append({"line": len(groups) + 1, "proposed": lead["proposed"], "edits": members})
    return groups


def _group_key(edit):
    scope = edit["proposed"]
    entry = edit["choices"][scope]
    return scope, entry["part"], entry.get("under"), entry.get("delta")


def _revealed(score, k, p, x, y):
    """An ink erasure reveals lower ink, while a stamp erasure clears the address."""
    result = None
    for i, part, (left, top), erase, _ in score.layers(k):
        if i >= p:
            break
        if color := pixel(part.paint, x - left, y - top):
            result = None if erase else color
    return result


def _affected(score, groups):
    """Count visible logical poses and mark each affected arrangement once."""
    if score.parts_of is not None:
        return _clip_affected(score, groups)
    uses = Counter(score.pose)
    marked = {}
    indices = {part.name: i for i, part in enumerate(score.parts)}
    for group in groups:
        group["reach"] = dict.fromkeys(group["edits"][0]["choices"], 0)
    for k, offsets in enumerate(score.arrangements):
        if not uses[k]:
            continue
        image, owners = picture(score, k)
        points = []
        for group in groups:
            for scope in list(group["reach"]):
                visible = False
                for edit in group["edits"]:
                    if scope not in edit["choices"]:
                        del group["reach"][scope]
                        break
                    entry = {**edit["choices"][scope], "scope": scope}
                    if not _matches(entry, score, indices, k):
                        continue
                    p = indices[entry["part"]]
                    x, y = _cell(entry, offsets, p)
                    if not (0 <= x < image.width and 0 <= y < image.height):
                        if scope == group["proposed"]:
                            raise ValueError(f"Leave room around {entry['part']} for the full travel")
                        del group["reach"][scope]
                        break
                    prior = _stamp_at(score, k, x, y)
                    if prior and (
                        prior.after_part > p
                        or (prior.after_part == p and SCOPES.index(prior.scope) > SCOPES.index(scope))
                    ):
                        continue
                    if owners.getpixel((x, y)) <= p + 1:
                        visible = True
                        if scope == group["proposed"]:
                            color = entry["after"]
                            if scope == "ink" and color is None:
                                color = _revealed(score, k, p, x, y)
                            points.append((x, y, color))
                if visible and scope in group["reach"]:
                    group["reach"][scope] += 1 if scope == "pose" else uses[k]
        if points:
            marked[k] = points
    return marked


def _clip_affected(score, groups):
    marked = {}
    for group in groups:
        group["reach"] = {"ink": 0}
    for k in score.pose:
        _, owners = picture(score, k)
        present = {(p.name, p.crop): (i, xy) for i, p, xy, _, _ in score.layers(k)}
        for group in groups:
            visible = False
            for edit in group["edits"]:
                ink = edit["choices"]["ink"]
                match = present.get((ink["part"], ink["crop"]))
                if match is None:
                    continue
                index, (left, top) = match
                x, y = left + ink["at"][0], top + ink["at"][1]
                if owners.getpixel((x, y)) > index + 1:
                    continue
                visible = True
                color = ink["after"] or _revealed(score, k, index, x, y)
                marked.setdefault(k, []).append((x, y, color))
            group["reach"]["ink"] += int(visible)
    return marked


def _sheet(score, marked):
    w, h = score.cell
    scale = min(3, max(1, int(sqrt(22_000_000 / (w * h * max(1, len(marked)))))))
    stride, high = max(124, w * scale + 16), h * scale + 40
    columns = max(1, min(6, ceil(sqrt(len(marked) * high / stride))))
    result = review._board(max(400, 16 + columns * stride), 60 + ceil(len(marked) / columns) * high)
    pen = ImageDraw.Draw(result)
    pen.text((16, 12), "Proposed edits by arrangement", font=_font(18), fill=review.LIGHT)
    counts = Counter(score.pose)
    for i, (k, points) in enumerate(marked.items()):
        x, y = 16 + (i % columns) * stride, 50 + (i // columns) * high
        label = f"#{k}    {counts[k]} pose" + ("s" if counts[k] != 1 else "")
        pen.text((x, y), label, font=_font(13), fill=review.DIM)
        image, _ = picture(score, k)
        for u, v, color in points:
            image.putpixel((u, v), rgba(color))
        view = image.resize((w * scale, h * scale), Image.Resampling.NEAREST)
        result.paste(view, (x, y + 20), view)
        for u, v, _ in points:
            a, b = x + u * scale, y + 20 + v * scale
            pen.rectangle((a - 2, b - 2, a + scale + 1, b + scale + 1), outline=review.MINT)
    return result


def propose(source, clusters, pose, edited, out, *, fixes=None):
    from . import ledger

    current = ledger.load(fixes) if fixes is not None else None
    doc, score = load(source, clusters, fixes, record=current)
    integer(pose, 0, len(score.pose) - 1, label="pose")
    image, owners = picture(score, score.pose[pose])
    done = read_png(edited, doc.size)
    if any(done.getchannel("A").histogram()[1:255]):
        raise ValueError("The edited pose has soft alpha. Use transparent or opaque ink.")
    changes = []
    for y in range(doc.height):
        for x in range(doc.width):
            after = pixel(done, x, y)
            if pixel(image, x, y) != after:
                changes.append(_choices(doc, score, pose, image, owners, x, y, after))
    if not changes:
        raise ValueError("No visible change to the selected pose")
    groups = _groups(changes)
    marked = _affected(score, groups)
    proposal = {
        "schema": 1,
        "source": Path(source).name,
        "pose": pose,
        "poses": len(score.pose),
        "groups": groups,
    }
    if current is not None:
        proposal["basis"] = sha256(canonical(current)).hexdigest()
    with files.publish(out) as folder:
        write_json(folder / "proposal.json", proposal, expected=None)
        _sheet(score, marked).save(folder / "affected.png")
    return proposal


def _sequence_rings(entries, cells):
    """Snapshot the ring each guard will see after earlier edits in this batch."""
    layers, poses = {}, {}
    for scope in ("ink", "overlap", "arrangement", "pose"):
        for entry, (pose, cell) in zip(entries, cells, strict=True):
            if entry["scope"] != scope:
                continue
            if scope == "ink":
                previous = layers.setdefault((entry["part"], entry.get("crop")), {})
                x, y = entry["at"]
            else:
                previous = poses.setdefault(pose, {})
                x, y = cell
            entry["ring"] = [
                previous.get((x + dx, y + dy), old)
                for (dx, dy), old in zip(RING, entry["ring"], strict=True)
            ]
            if scope == "ink":
                previous[x, y] = entry["after"]
            poses.setdefault(pose, {})[tuple(cell)] = entry["after"]


def accept(folder, into, scopes, note):
    from . import ledger

    proposal = read_json(folder / "proposal.json")
    if proposal.get("schema") != 1 or not proposal.get("groups"):
        raise ValueError("Expected a Wet Pixels fix proposal")
    expected = ledger.load(into) if into.exists() else None
    if "basis" in proposal and proposal["basis"] != sha256(canonical(expected)).hexdigest():
        raise ValueError("The ledger changed. Export the pose and review a new proposal with --fixes.")
    previous = {ledger.location(e): e for e in ledger.active(expected)} if expected else {}
    selected = {}
    for value in scopes:
        line, _, scope = value.partition("=")
        if not line.isdecimal() or not 1 <= int(line) <= len(proposal["groups"]) or int(line) in selected:
            raise ValueError("Choose one scope per numbered line, for example --scope 2=arrangement")
        selected[int(line)] = scope
    entries, warnings, cells = [], [], []
    for group in proposal["groups"]:
        scope = selected.get(group["line"], group["proposed"])
        for edit in group["edits"]:
            if scope not in group["reach"] or scope not in edit["choices"]:
                raise ValueError(f"Scope {scope} is unavailable for line {group['line']}")
            entry = {**edit["choices"][scope], "scope": scope, "proposed": edit["proposed"]}
            if old := previous.get(ledger.location(entry)):
                warnings.append(f"Line {group['line']} replaces {old['id']}")
                entry["before"] = old["after"]
                entry["replaces"] = old["id"]
            entries.append(entry)
            cells.append((proposal["pose"], edit["cell"]))
    _sequence_rings(entries, cells)
    result = ledger.append(into, proposal["source"], entries, expected=expected, note=note)
    return {"added": [e["id"] for e in result["entries"][-len(entries) :]], "warnings": warnings}


def _review(source, clusters, path, output):
    if output.suffix.lower() != ".png":
        raise ValueError("Choose a .png output for correction review")
    doc = files.open_art(source)
    if clusters is None:
        from . import ledger

        score = stage_parts.compile_clip(doc)
        applied, skipped = apply_clip([score], [Path(source).name], path, True)
        by_id = {e["id"]: e for e in ledger.active(ledger.load(path))}
        for item in skipped:
            entry = by_id[item["id"]]
            item["arrangement"] = min(doc.count - 1, entry["cel"])
            for key in ("at", "suggested"):
                if key in item:
                    item[key] = [n + d for n, d in zip(item[key], entry["origin"], strict=True)]
    else:
        score, applied, skipped = apply(doc, source, path, wind.read_motion(clusters), allow_stale=True)
    if not skipped:
        return {"applied": len(applied), "skipped": []}
    w, h = doc.size
    rows = min(24, len(skipped))
    scale = max(1, min(5, 1440 // (3 * w + 8), 2048 // (rows * (h + 2))))
    sheet = review._board(3 * w + 8, rows * (h + 2))
    layers = {layer.name: layer.images[0] for layer in doc.layers}
    for row, item in enumerate(skipped[:rows]):
        if "arrangement" in item:
            plain = picture(score, item["arrangement"])[0]
        else:
            plain = layers.get(item["part"], doc.flatten(0))
        for col, at in enumerate((None, item.get("suggested"), item.get("cell", item["at"]))):
            view = plain.copy()
            if at is not None and _inside(doc.size, at):
                view.putpixel(at, (71, 255, 190, 255) if col == 1 else (255, 115, 74, 255))
            sheet.paste(view, (1 + (w + 3) * col, 1 + row * (h + 2)), view)
    with files.require_new(output).open("xb") as stream:
        sheet.resize((sheet.width * scale, sheet.height * scale), Image.Resampling.NEAREST).save(
            stream, "PNG"
        )
    return {"proof": str(output), "rows": rows, "applied": len(applied), "skipped": skipped}


def _migrate(record, bank, source, clusters, output):
    from . import ledger, retouch

    files.require_new(output)
    old = read_json(record)
    baked = files.open_art(bank)
    doc, score = load(source, clusters)
    motion = wind.read_motion(clusters)
    reference = wind.clusters(doc, ms=baked.frames[0].ms, **motion)
    if baked.fingerprint() != reference.fingerprint():
        raise ValueError("The bank does not match the given source and motion")
    edited, conflicts = retouch.apply(baked, old)
    if conflicts or old.get("source") != baked.fingerprint():
        raise ValueError("The retouch record conflicts with this bank. Review the old edits first.")
    changes, sites = [], {}
    for row in old["edits"]:
        pose = row["frame"]
        image, owners = picture(score, score.pose[pose])
        final = edited.flatten(pose)
        for x, y, _, chosen in row["pixels"]:
            if rgba(chosen)[3] not in (0, 255):
                raise ValueError("Soft alpha cannot be migrated to an ink correction")
            if pixel(image, x, y) == pixel(final, x, y):
                raise ValueError(
                    f"Hidden edit in pose {pose} at ({x}, {y}). Review its layer before migration."
                )
            # Retouches identify a layer. An erasure remains empty even over colored underpaint.
            layer = edited.layer(row["layer"]).images[pose]
            edit = _choices(doc, score, pose, image, owners, x, y, pixel(layer, x, y))
            ink = edit["choices"].get("ink")
            if ink is None or ink["part"] != row["layer"]:
                raise ValueError(f"Ambiguous source layer in pose {pose} at ({x}, {y})")
            site = ink["part"], tuple(ink["at"])
            if site in sites and sites[site][0] != ink["after"]:
                raise ValueError(f"Conflicting colors for {site[0]} {site[1]}")
            sites.setdefault(site, (ink["after"], set()))[1].add(pose)
            changes.append((pose, edit, site))
    entries, positions, seen, rows = [], [], {}, []
    for pose, edit, site in changes:
        scope = "ink" if len(sites[site][1]) > 1 else edit["proposed"]
        entry = {**edit["choices"][scope], "scope": scope, "proposed": edit["proposed"]}
        location = ledger.location(entry)
        if location not in seen:
            seen[location] = len(entries)
            entries.append(entry)
            positions.append((pose, edit["cell"]))
        rows.append({"pose": pose, "cell": edit["cell"], "scope": scope, "index": seen[location]})
    _sequence_rings(entries, positions)
    saved = ledger.prepare(
        Path(source).name, entries, expected=None, note=f"Migrated from {Path(record).name}"
    )
    # Validate travel and guards against the exact history we intend to write. A conditional
    # eraser clears the whole cell, so it cannot always represent a layer-only erasure.
    future, _, _ = apply(doc, source, output, motion, record=saved)
    for row in old["edits"]:
        pose = row["frame"]
        actual = picture(future, future.pose[pose])[0]
        final = edited.flatten(pose)
        for x, y, _, _ in row["pixels"]:
            if pixel(actual, x, y) != pixel(final, x, y):
                raise ValueError(f"Migration would change pose {pose} at ({x}, {y}). Review the layer.")
    write_json(output, saved, expected=None)
    for row in rows:
        row["id"] = saved["entries"][row.pop("index")]["id"]
    return {"ledger": str(output), "pixels": rows}


def command(args):
    action = args.fix_action
    if action == "review":
        return _review(args.source, args.clusters, args.fixes, args.out)
    if action == "migrate":
        return _migrate(args.record, args.bank, args.source, args.clusters, args.out)
    if action == "pose":
        _, score = load(args.source, args.clusters, args.fixes)
        integer(args.pose, 0, len(score.pose) - 1, label="pose")
        if args.out.suffix.lower() != ".png":
            raise ValueError("Choose a .png output for the pose")
        image, _ = picture(score, score.pose[args.pose])
        with files.require_new(args.out).open("xb") as stream:
            image.save(stream, "PNG")
        return {"pose": args.pose, "file": str(args.out)}
    if action == "propose":
        data = propose(args.source, args.clusters, args.pose, args.edited, args.out, fixes=args.fixes)
        lines = []
        for group in data["groups"]:
            choice = group["edits"][0]["choices"][group["proposed"]]
            lines.append(
                {
                    "line": group["line"],
                    "scope": group["proposed"],
                    "texels": len(group["edits"]),
                    "reach": group["reach"],
                    **{k: choice[k] for k in ("part", "at", "before", "after")},
                }
            )
        return {"poses": data["poses"], "lines": lines, "proof": str(args.out / "affected.png")}
    if action == "accept":
        return accept(args.proposal, args.into, args.scope, args.note)
    from . import ledger

    if action == "revert":
        return ledger.revert(args.ledger, args.target, batch=args.batch)
    record = ledger.load(args.ledger)
    return {**record, "active": [entry["id"] for entry in ledger.active(record)]}
