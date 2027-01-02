"""Sparse, exact storage for existing cels. Each cel keeps its own timing and registration."""

from __future__ import annotations

from . import stage_parts
from .stage_paint import _source, align_marks, alignment, infer_contact, number, registration
from .vault import canonical


def _action(entry, doc):
    pivot = list(doc.pivot)
    if infer_contact(entry):
        bounds = [doc.flatten(i).getchannel("A").getbbox() for i in range(doc.count)]
        pivot = [doc.width // 2, max((b[3] for b in bounds if b), default=doc.height)]
    return {
        "cell": list(doc.size),
        "pivot": pivot,
        "loop": doc.loop,
        "frames": [registration(frame) for frame in doc.frames],
    }


def _eligible(entry):
    if entry.get("fabric", False) is not False:
        raise stage_parts.Bake("fabric dye depends on the finished silhouette")
    for key in ("normal", "response", "drape", "drift"):
        if key in entry:
            raise stage_parts.Bake(f"{key} needs a finished cel")
    if number(entry.get("relief", 0), 0, 1, "relief"):
        raise stage_parts.Bake("relief needs a finished cel")


def _store(entries, documents, scores, actions, atlas):
    cell, pivot = alignment(actions)
    if max(cell) > 510:
        raise stage_parts.Bake("the aligned cell exceeds 510 × 510 pixels")
    known, records, uses, offsets, starts = {}, [], [], [], []
    count = 0
    for entry, doc, score, action in zip(entries, documents, scores, actions, strict=True):
        x, y = align_marks(action, pivot)
        settings = canonical({k: entry[k] for k in ("material", "swap", "inks") if k in entry})
        new = []
        mapping = []
        for part in score.parts:
            key = part.name, part.crop, settings, part.paint.size, part.paint.tobytes()
            if key not in known:
                known[key] = len(known)
                new.append(stage_parts.Part(part.name, (0, 0), part.paint, part.crop))
            mapping.append(known[key])
        subset = stage_parts.Score(tuple(cell), 1, 0, new, [], [])
        records.extend(atlas.add_parts(entry, doc, subset)["parts"])
        for i, active in enumerate(score.parts_of):
            starts.append(count)
            uses.append([mapping[p] for p in active])
            offsets.append(tuple((x + u, y + v) for _, _, (u, v), _, _ in score.layers(i)))
            count += len(active)
    bank = stage_parts.Score(tuple(cell), 1, 0, [], offsets, list(range(len(uses))), parts_of=uses)
    return {
        "schema": 1,
        "parts": records,
        "parts_of": uses,
        "starts": starts,
        "offsets": stage_parts.pack_offsets(bank),
        "pose": bank.pose,
        "levels": 0,
        "phases": 1,
    }


def add(base, actor, entries, atlas):
    """Prepare an entire clip set before allocating an atlas rectangle on either path."""
    mode = actor.get("compose", "auto" if "fixes" in actor else "never")
    if mode == "never" and "fixes" not in actor:
        return [atlas.add(base, entry) for entry in entries], None
    documents = [_source(base, entry) for entry in entries]
    corrected = False
    try:
        if "drape" in actor:
            raise stage_parts.Bake("drape needs a finished cel")
        for entry in entries:
            _eligible(entry)
        scores = [stage_parts.compile_clip(doc) for doc in documents]
        if "fixes" in actor:
            from . import fixes

            sources = [(base / e["source"]).resolve() if "source" in e else None for e in entries]
            path, record = fixes.actor_history(base, actor, atlas, sources)
            applied, skipped = fixes.apply_clip(scores, sources, path, atlas.allow_stale, record=record)
            atlas.corrections[actor["name"]] = [item["id"] for item in applied]
            atlas.skipped.extend({"actor": actor["name"], **item} for item in skipped)
            corrected = True
        if mode != "never":
            actions = [_action(e, d) for e, d in zip(entries, documents, strict=True)]
            data = _store(entries, documents, scores, actions, atlas)
            return actions, data
    except stage_parts.Bake as reason:
        if mode == "require" or ("fixes" in actor and not corrected):
            raise stage_parts.Bake(f"{actor['name']}: {reason}") from reason
        atlas.reasons[actor["name"]] = str(reason)
    if corrected:
        for doc, score in zip(documents, scores, strict=True):
            for i in range(doc.count):
                for _, part, at, _, _ in score.layers(i):
                    doc.layer(part.name).images[i].paste(part.paint, at)
    return [atlas.add(base, entry, doc=doc) for entry, doc in zip(entries, documents, strict=True)], None
