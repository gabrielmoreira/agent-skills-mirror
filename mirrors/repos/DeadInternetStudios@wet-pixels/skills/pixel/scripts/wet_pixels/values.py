"""Audit readable silhouettes against their actual neighbors in the rendered stage."""

from __future__ import annotations

import json
from math import isfinite, log2
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory

from PIL import Image, ImageChops, ImageDraw, ImageFilter

from . import files, godot, stage, stage_preview
from .brush import integer
from .stage_paint import number
from .tone import luma
from .vault import read_json

WEATHER = {
    "clear": {"rain": 0, "snow": 0, "wet": 0, "cover": 0},
    "rain": {"rain": 1, "snow": 0, "wet": 1, "cover": 0},
    "snow": {"rain": 0, "snow": 1, "wet": 0, "cover": 1},
}


def cases(hours, weather):
    if not hours or not weather:
        raise ValueError("Choose at least one hour and weather condition")
    for h in hours:
        number(h, 0, 24, "hour")
    if any(w not in WEATHER for w in weather):
        raise ValueError("Choose clear, rain or snow")
    frames = [
        {"weather": w, "hour": h, "test": "normal"}
        for w in dict.fromkeys(weather)
        for h in dict.fromkeys(h % 24 for h in hours)
    ]
    frames.append({"weather": "clear", "hour": 0, "test": "lamps-off"})
    frames.append({"weather": "clear", "hour": 12, "test": "eclipse"})
    return frames


def condition(plan, weather, test="normal"):
    """Build the same weather history for the audit and its single-pixel reproducer."""
    spec = dict(plan)
    if weather is not None:
        if weather not in WEATHER:
            raise ValueError("Choose clear, rain or snow")
        spec.update(WEATHER[weather])
        if "keys" in plan:
            spec["keys"] = [{**key, **WEATHER[weather]} for key in plan["keys"]]
    if test == "lamps-off":
        spec["lights"] = []
    elif test == "eclipse":
        spec["environment"] = {
            **plan.get("environment", {}),
            "sun_energy": 0.05,
            "sky_energy": [0.12, 0.14, 0.2],
        }
    elif test != "normal":
        raise ValueError("Choose normal, lamps-off or eclipse")
    return spec


def _mask(owners, index):
    # Work in 32 bits up to the last comparison. Ranked actors can have indices above 255.
    positive = owners.point(lambda v: v - index).convert("L")
    negative = owners.point(lambda v: index - v).convert("L")
    return ImageChops.add(positive, negative).point([255] + [0] * 255)


def bands(owners, over, under):
    """Expand a shared visible edge by one more pixel on each side, stopping at other objects."""
    first, second = _mask(owners, over), _mask(owners, under)
    grow = ImageFilter.MaxFilter(3)

    def edge(a, b):
        contact = ImageChops.multiply(a, b.filter(grow))
        return ImageChops.multiply(a, contact.filter(grow))

    return edge(first, second), edge(second, first)


def _samples(image, mask):
    box = mask.getbbox()
    if not box:
        return
    pixels = image.load()
    width = box[2] - box[0]
    for i, value in enumerate(mask.crop(box).tobytes()):
        if value:
            x, y = box[0] + i % width, box[1] + i // width
            v = luma([(c / 255) ** 2 for c in pixels[x, y][:3]])
            yield log2(max(1e-6, v)), x, y


def measure(image, pair):
    medians = []
    for mask in pair:
        samples = [v for v, _, _ in _samples(image, mask)]
        if not samples:
            return None
        medians.append(median(samples))
    inside, outside = medians
    _, x, y = min(_samples(image, pair[0]), key=lambda item: abs(item[0] - inside))
    delta = inside - outside
    return {
        "inside": round(inside, 6),
        "outside": round(outside, 6),
        "stops": round(abs(delta), 6),
        "delta": round(delta, 6),
        "pixel": [x, y],
    }


def rules(data, scene):
    if (
        not isinstance(data, dict)
        or data.keys() != {"schema", "rules"}
        or type(data["schema"]) is not int
        or data["schema"] != 1
        or not isinstance(data["rules"], list)
        or not data["rules"]
    ):
        raise ValueError("Expected value schema 1 with a nonempty rules array")
    names = set()
    kinds = {s["name"]: s["kind"] for s in scene["surfaces"]}
    for item in data["rules"]:
        if not isinstance(item, dict) or item.keys() != {"name", "over", "under", "min_stops"}:
            raise ValueError("Each value rule needs name, over, under and min_stops")
        name, over, under = item["name"], item["over"], item["under"]
        if not isinstance(name, str) or not name.strip() or name in names:
            raise ValueError("Give each rule a unique name")
        names.add(name)
        if not isinstance(over, str) or kinds.get(over) != "actor":
            raise ValueError(f"{name} needs an actor for over")
        if not isinstance(under, str) or under not in kinds or under == over:
            raise ValueError(f"{name} needs a different visible surface for under")
        stops = item["min_stops"]
        if type(stops) not in (int, float) or stops < 0 or not isfinite(stops):
            raise ValueError(f"{name} needs a nonnegative min_stops")
    return data["rules"]


_PROBE = """extends Node3D
const CASES = @CASES@

func wet_pixels_seek(i: int) -> void:
    var stage = $Stage
    var sample: Array = CASES[i]
    stage.defer_updates = true
    stage.set_hour(sample[0])
    if sample[1] == "eclipse":
        stage.set_environment_light(.05,Vector3(.12,.14,.2))
    else:
        stage.restore_environment_light()
    for lamp: Dictionary in stage.recipe.lights:
        if sample[1] == "lamps-off":
            stage.set_light(lamp.name,Color.WHITE,0.,lamp.range,0.)
        else:
            stage.restore_light(lamp.name)
    stage.wet_pixels_seek(@MS@)
"""


def _render(project, shots, frames, ms, executable):
    from .explain import _SCENE
    from .install import install

    install(project)
    table = json.dumps([[frame["hour"], frame["test"]] for frame in frames])
    code = _PROBE.replace("@CASES@", table).replace("@MS@", str(ms))
    (project / "probe.gd").write_text(code, encoding="utf-8")
    (project / "probe.tscn").write_text(_SCENE, encoding="utf-8")
    return godot.capture(
        project,
        shots,
        scene="probe.tscn",
        times=list(range(len(frames))),
        executable=executable,
        import_first=True,
    )


def _crop(image, masks, point):
    w, h = min(image.width, 160), min(image.height, 96)
    x, y = point or (image.width // 2, image.height // 2)
    u = min(image.width - w, max(0, x - w // 2))
    v = min(image.height - h, max(0, y - h // 2))
    box = u, v, u + w, v + h
    tile = image.crop(box).convert("RGB").resize((w * 3, h * 3), Image.Resampling.NEAREST)
    draw = ImageDraw.Draw(tile)
    for mask, color in zip(masks, ("#76f8eb", "#ffba56")):
        for i, marked in enumerate(mask.crop(box).tobytes()):
            if marked:
                draw.point(((i % w) * 3, (i // w) * 3), color)
    if point:
        x, y = (x - u) * 3 + 1, (y - v) * 3 + 1
        draw.rectangle((x - 5, y - 5, x + 5, y + 5), outline="#ffffff")
    return tile


def _sheet(worst):
    cols = min(3, len(worst))
    width = max(328, worst[0][1].width + 12)
    height = worst[0][1].height + 44
    size = cols * width, ((len(worst) + cols - 1) // cols) * height + 34
    sheet = Image.new("RGB", size, "#161922")
    pen = ImageDraw.Draw(sheet)
    pen.text((6, 8), "Over", "#76f8eb")
    pen.text((58, 8), "Under", "#ffba56")
    pen.text((114, 8), "White box = inspect this pixel", "white")
    for i, (row, image) in enumerate(worst):
        x, y = (i % cols) * width + 6, (i // cols) * height + 34
        color = "#98eca9" if row["ok"] else "#ff988a"
        label = row["name"].encode("ascii", "replace").decode("ascii")[:26]
        status = "pass" if row["ok"] else "fail"
        text = f"{row['stops']:.2f} stops" if "stops" in row else "no contact"
        pen.text((x, y), f"{status}   {label}   {text}", color)
        point = row.get("pixel", "")
        caption = f"{row['hour']:g} h   {row['weather']}   {row['test']}   {point}"
        pen.text((x, y + 14), caption, "#d5d9e8")
        sheet.paste(image, (x, y + 30))
    return sheet


def _order(row):
    return row.get("margin", -float("inf"))


def audit(plan, rule_path, output, *, hours, weather, ms=0, executable=None):
    """Render one weather history per project. Keep only the twelve weakest examples in memory."""
    integer(ms, 0, 2147483647, label="time (ms)")
    frames = cases(hours, weather)
    if output.suffix.lower() != ".png":
        raise ValueError("Choose a new PNG for the value audit")
    files.require_new(output)
    data = read_json(rule_path)
    spec = read_json(plan)
    if not isinstance(spec, dict):
        raise ValueError("Expected a stage plan")
    results, worst, warnings = [], [], []
    for kind in dict.fromkeys(f["weather"] for f in frames):
        batch = [f for f in frames if f["weather"] == kind]
        with TemporaryDirectory(prefix="wet-pixels-values-") as work:
            folder, shots = Path(work) / "stage", Path(work) / "shots"
            settings = {**condition(spec, kind), "view": "lit"}
            report = stage.build(settings, folder, root=plan.parent)
            warnings.extend(report.get("warnings", []))
            scene = read_json(folder / "stage.json")
            checks = rules(data, scene)
            ids = {item["name"]: i for i, item in enumerate(scene["surfaces"])}
            rendered = _render(folder, shots, batch, ms, executable)
            with Image.open(folder / "paint.png") as atlas:
                owners = None
                for frame, shot in zip(batch, rendered["shots"], strict=True):
                    if owners is None or "day" in scene["surfaces"][0]:
                        scene["hour"] = frame["hour"]
                        for key in scene["keys"]:
                            key["hour"] = frame["hour"]
                        owners = stage_preview.layout(scene, atlas, ms, ownership=True)
                    with Image.open(shots / shot["file"]) as image:
                        for item in checks:
                            pair = bands(owners, ids[item["over"]], ids[item["under"]])
                            row = {**item, **frame, "ms": ms}
                            result = measure(image, pair)
                            if result is None:
                                row.update(ok=False, reason="No shared visible edge")
                            else:
                                margin = round(result["stops"] - item["min_stops"], 6)
                                row.update(result, ok=margin >= 0, margin=margin)
                                x, y = result["pixel"]
                                row["why"] = [
                                    "pixel",
                                    "why",
                                    str(plan),
                                    str(x),
                                    str(y),
                                    "--ms",
                                    str(ms),
                                    "--hour",
                                    str(frame["hour"]),
                                    "--weather",
                                    kind,
                                    "--test",
                                    frame["test"],
                                ]
                            results.append(row)
                            if len(worst) < 12 or _order(row) < _order(worst[-1][0]):
                                worst.append((row, _crop(image, pair, row.get("pixel"))))
                                worst.sort(key=lambda pair: _order(pair[0]))
                                del worst[12:]
    with output.open("xb") as stream:
        _sheet(worst).save(stream, "PNG")
    return {
        "ok": all(row["ok"] for row in results),
        "frames": len(frames),
        "proof": str(output),
        "engine": rendered["engine"],
        "warnings": list(dict.fromkeys(warnings)),
        "results": sorted(results, key=_order),
    }
