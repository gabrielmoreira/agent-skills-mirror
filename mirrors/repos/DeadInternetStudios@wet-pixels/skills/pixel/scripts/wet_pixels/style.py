"""Parse project style documents and check static image data."""

import json
import re
from dataclasses import dataclass
from pathlib import Path

from PIL import Image


EDGE_AXIS = {"left": 0, "top": 1, "right": 0, "bottom": 1}
HEX_RGB = re.compile(r"#[0-9a-fA-F]{6}")
RGB = tuple[int, int, int]
RGBA = tuple[int, int, int, int]
Pair = tuple[int, int]


@dataclass(frozen=True)
class Kind:
    size: Pair
    pixel_scale: int | str
    alpha: str
    palette: frozenset[RGB]
    bounds: dict[str, Pair]
    ground: Pair | None


@dataclass(frozen=True)
class Issue:
    rule: str
    message: str
    pixel: Pair | None = None


def fields(value: object, field: str, required=(), optional=()) -> dict:
    if not isinstance(value, dict):
        raise ValueError(f"{field} must be a JSON object.")
    if missing := set(required) - value.keys():
        raise ValueError(f"{field} requires {min(missing)!r}.")
    if optional is not None:
        if unknown := value.keys() - set(required) - set(optional):
            raise ValueError(f"{field} has an unknown field {min(unknown)!r}.")
    return value


def pair(value: object, field: str) -> Pair:
    if not isinstance(value, list) or len(value) != 2 or any(type(n) is not int for n in value):
        raise ValueError(f"{field} must be an array of two integers.")
    return value[0], value[1]


def coordinate_range(value: object, field: str, axis_size: int) -> Pair:
    lower, upper = pair(value, field)
    if not 0 <= lower <= upper < axis_size:
        raise ValueError(f"{field} must be an inclusive range within 0 to {axis_size - 1}.")
    return lower, upper


def read_palette(value: object, field: str) -> frozenset[RGB]:
    if not isinstance(value, list) or not value:
        raise ValueError(f"{field} must be a nonempty array of #RRGGBB colors.")
    colors = set()
    for index, entry in enumerate(value):
        if not isinstance(entry, str) or not HEX_RGB.fullmatch(entry):
            raise ValueError(f"{field}[{index}] must be a #RRGGBB color.")
        red, green, blue = bytes.fromhex(entry[1:])
        colors.add((red, green, blue))
    return frozenset(colors)


def rgb_hex(color: RGB) -> str:
    return "#{:02X}{:02X}{:02X}".format(*color)


def check_notes(value: object, field: str) -> None:
    notes = fields(value, field, optional=None)
    if any(not isinstance(note, str) for note in notes.values()):
        raise ValueError(f"{field} values must be strings.")


def read_kind(value: object, field: str, project_palette: frozenset[RGB]) -> Kind:
    data = fields(
        value,
        field,
        required=("size", "pixel_scale", "alpha"),
        optional=("palette", "bounds", "ground", "notes"),
    )
    size = pair(data["size"], f"{field}.size")
    if min(size) < 1:
        raise ValueError(f"{field}.size must have a positive width and height.")
    scale = data["pixel_scale"]
    if scale != "flexible":
        if type(scale) is not int or scale < 1:
            raise ValueError(f'{field}.pixel_scale must be a positive integer or "flexible".')
        if any(length % scale for length in size):
            raise ValueError(f"{field}.pixel_scale must divide both dimensions in size.")
    alpha = data["alpha"]
    if alpha not in ("binary", "opaque", "any"):
        raise ValueError(f'{field}.alpha must be "binary", "opaque", or "any".')
    palette = project_palette
    if "palette" in data:
        palette = read_palette(data["palette"], f"{field}.palette")
        if extra := palette - project_palette:
            colors = ", ".join(map(rgb_hex, sorted(extra)))
            raise ValueError(f"{field}.palette contains colors outside the project palette ({colors}).")
    bounds = fields(data.get("bounds", {}), f"{field}.bounds", optional=EDGE_AXIS)
    edge_ranges = {
        edge: coordinate_range(limits, f"{field}.bounds.{edge}", size[EDGE_AXIS[edge]])
        for edge, limits in bounds.items()
    }
    ground = None
    if "ground" in data:
        ground = coordinate_range(data["ground"], f"{field}.ground", size[1])
    check_notes(data.get("notes", {}), f"{field}.notes")
    return Kind(size, scale, alpha, palette, edge_ranges, ground)


def load_style(path: Path) -> dict[str, Kind]:
    """Read a project style file using the same schema as parse_style."""
    with path.open(encoding="utf-8-sig") as handle:
        return parse_style(json.load(handle))


def parse_style(data: object) -> dict[str, Kind]:
    """Validate a decoded style document and return its asset kinds."""
    data = fields(data, "Style", required=("palette", "kinds"), optional=("notes",))
    palette = read_palette(data["palette"], "palette")
    check_notes(data.get("notes", {}), "notes")
    kinds = fields(data["kinds"], "kinds", optional=None)
    if not kinds or any(not isinstance(name, str) or not name.strip() for name in kinds):
        raise ValueError("kinds must contain at least one asset kind with a nonempty name.")
    return {name: read_kind(kind, f"kinds[{name!r}]", palette) for name, kind in kinds.items()}


def select_kind(kinds: dict[str, Kind], name: str | None) -> str:
    if name is not None and name in kinds:
        return name
    if name is None and len(kinds) == 1:
        return next(iter(kinds))
    choices = ", ".join(repr(kind) for kind in sorted(kinds))
    if name is None:
        raise ValueError(f"Use --kind to choose one of {choices}.")
    raise ValueError(f"Unknown kind {name!r}. Choose one of {choices}.")


def describe_pixel(pixel: RGBA) -> str:
    if pixel[3] == 0:
        return "transparent"
    return f"{rgb_hex(pixel[:3])} at alpha {pixel[3]}"


def check_pixels(image: Image.Image, kind: Kind) -> list[Issue]:
    pixels = image.load()
    allowed_alpha = {"binary": (0, 255), "opaque": (255,)}.get(kind.alpha)
    scale = kind.pixel_scale if isinstance(kind.pixel_scale, int) else 1
    issues: dict[str, Issue] = {}
    for y in range(image.height):
        for x in range(image.width):
            pixel = pixels[x, y]
            red, green, blue, alpha = pixel
            color = (red, green, blue)
            if allowed_alpha and "alpha" not in issues and alpha not in allowed_alpha:
                allowed = " or ".join(map(str, allowed_alpha))
                issues["alpha"] = Issue("alpha", f"Found alpha {alpha}. Expected {allowed}.", (x, y))
            if alpha and "palette" not in issues and color not in kind.palette:
                issues["palette"] = Issue(
                    "palette", f"{rgb_hex(color)} is outside the approved palette.", (x, y)
                )
            if scale > 1 and "grid" not in issues:
                block_x = x - x % scale
                block_y = y - y % scale
                origin = pixels[block_x, block_y]
                if pixel != origin and (alpha or origin[3]):
                    issues["grid"] = Issue(
                        "grid",
                        f"Found {describe_pixel(pixel)} in a {scale}x{scale} block with "
                        f"{describe_pixel(origin)} at its origin ({block_x}, {block_y}).",
                        (x, y),
                    )
    return list(issues.values())


def check_bounds(image: Image.Image, kind: Kind) -> list[Issue]:
    if not kind.bounds and kind.ground is None:
        return []
    bbox = image.getchannel("A").getbbox()
    if bbox is None:
        return [Issue("occupancy", "This PNG has no occupied pixels to measure.")]
    left, top, right, bottom = bbox
    edges = {"left": left, "top": top, "right": right - 1, "bottom": bottom - 1}
    checks = [("bounds", edge, edges[edge], limits) for edge, limits in kind.bounds.items()]
    if kind.ground is not None:
        checks.append(("ground", "ground row", edges["bottom"], kind.ground))
    return [
        Issue(rule, f"Occupied {edge} is {position}. Expected {limits[0]} to {limits[1]} inclusive.")
        for rule, edge, position, limits in checks
        if not limits[0] <= position <= limits[1]
    ]


def check_image(image: Image.Image, kind: Kind) -> list[Issue]:
    """Check a decoded image against a style kind at its stored size."""
    if image.size != kind.size:
        width, height = kind.size
        return [Issue("size", f"Expected {width}x{height} px. Found {image.width}x{image.height} px.")]
    with image.convert("RGBA") as rgba:
        return check_pixels(rgba, kind) + check_bounds(rgba, kind)
