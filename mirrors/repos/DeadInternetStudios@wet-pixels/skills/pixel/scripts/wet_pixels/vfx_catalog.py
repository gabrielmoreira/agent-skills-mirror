"""Sprite Fusion's effect families, timed for the Wet Pixels native grid.

Adapted from https://www.spritefusion.com/pixel-art-vfx
Copyright (c) 2026 Hugo Duprez. See addons/wet_pixels/SPRITE_FUSION_LICENSE.txt.
"""

from __future__ import annotations

from base64 import b64encode
from dataclasses import dataclass
from pathlib import Path

from PIL import Image

from .brush import integer, point
from .drawing import read_png
from .stage_paint import number, opaque
from .vault import slug


@dataclass(frozen=True)
class Preset:
    title: str
    category: str
    duration: int
    colors: str  # Deep to hot. Deliberately keep hue shifts down the ramp.
    lift: int = 0
    variants: tuple[str, ...] = ()
    loop: bool = False
    fps: int = 24


FLAME = "491731 b33432 fa6425 ffb638 fffacc"
ICE = "25377f 276abe 31cde6 98f9ff f6ffff"
ARC = "352079 6550dc 27bcfc 99ffff ffffff"
SUN = "7e2950 d36a37 fda934 ffe688 ffffee"
JADE = "15424c 148964 38e485 b6ffbf f4fff1"
ARCANE = "291866 6728be e850d4 ffbaed fffbfc"
TOXIN = "28313e 416e3a 84c925 d1fb43 f9ffa0"
MANA = "172e75 344ac6 349dff 9ddfff ffffff"

PRESETS = {
    "explosion": Preset("Explosion", "Combat", 1450, FLAME),
    "impact": Preset("Impact", "Combat", 640, SUN, 21, ("hit", "ricochet")),
    "slash": Preset("Slash", "Combat", 460, ICE, 18, fps=36),
    "muzzle-flash": Preset("Muzzle Flash", "Combat", 640, FLAME, 22, fps=30),
    "blood": Preset("Blood", "Combat", 1650, "430f25 8e1532 c9223c fa4850 ff9970", 22),
    "movement": Preset("Dash & Blink", "Combat", 680, ARC, 0, ("dash", "blink"), fps=30),
    "fire": Preset("Fire", "Elements", 1600, FLAME, loop=True),
    "lightning": Preset(
        "Lightning", "Elements", 860, ARC, 0, ("strike", "impact", "arc", "crackle"), fps=30
    ),
    "ice": Preset("Ice", "Elements", 1800, ICE, 0, ("spikes", "nova", "crystals", "shatter", "freeze")),
    "poison": Preset("Poison", "Elements", 2400, TOXIN, 0, ("cloud", "puddle", "aura")),
    "energy": Preset("Energy", "Magic", 1500, MANA, 23, ("charge", "beam", "orb", "bolt")),
    "shield": Preset("Shield", "Magic", 2200, ICE),
    "black-hole": Preset("Black Hole", "Magic", 2800, ARCANE, 40),
    "holy-light": Preset("Holy Light", "Magic", 2150, SUN, 0, ("pillar", "smite")),
    "heal": Preset("Heal & Mana", "Feedback", 2100, JADE, 0, ("heal", "mana")),
    "power-up": Preset("Power Up", "Feedback", 1850, SUN),
    "pickup": Preset("Pickup", "Feedback", 1550, ARCANE, 0, ("gem", "orb", "coin")),
    "sparkle": Preset("Sparkle", "Feedback", 1750, SUN, 27),
    "rain": Preset("Rain", "Environment", 2000, "234269 4975a4 85b4cd b4e7ef efffff", loop=True, fps=20),
    "snow": Preset("Snow", "Environment", 4000, "40518a 8194c1 accae3 e4f7ff ffffff", loop=True, fps=15),
    "fog": Preset("Fog", "Environment", 6000, "2c3b66 526b95 899fb6 b6cbce e5eeee", loop=True, fps=12),
    "embers": Preset("Embers", "Environment", 3000, FLAME, loop=True, fps=18),
    "fireflies": Preset(
        "Fireflies", "Environment", 4000, "416035 81b53e c0ef3d eeff8a fffec4", loop=True, fps=16
    ),
    "falling-leaves": Preset(
        "Falling Leaves", "Environment", 4000, "62243a ab3430 ee5c29 ffae35 ffe486", loop=True, fps=16
    ),
    "bubbles": Preset(
        "Bubbles", "Environment", 3600, "183870 206ea4 38c6d5 87f6ee efffff", loop=True, fps=18
    ),
}


def catalog():
    """Return fresh, JSON-ready rows in gallery order."""
    return [
        dict(
            kind=name,
            title=p.title,
            category=p.category,
            variants=list(p.variants),
            duration_ms=p.duration,
            loop=p.loop,
            fps=p.fps,
        )
        for name, p in PRESETS.items()
    ]


def _flag(obj, key, default):
    value = obj.get(key, default)
    if type(value) is not bool:
        raise ValueError(f"vfx.{key} must be true or false")
    return value


def _attachment(obj, faces):
    ref = obj["attach"]
    if not isinstance(ref, dict) or not {"actor"} <= ref.keys() <= {
        "actor",
        "socket",
        "depth",
        "follow_flip",
    }:
        raise ValueError("vfx.attach needs actor and optional socket, depth and follow_flip")
    if "at" in obj or "lift" in obj:
        raise ValueError("Use offset for a mounted effect. Omit at and lift.")
    name = slug(ref["actor"])
    face = next((f for f in faces if f["kind"] == "actor" and f["name"] == name), None)
    if face is None:
        raise ValueError(f"Missing vfx actor {name}")
    result = {
        "actor": name,
        "depth": integer(ref.get("depth", 0), -256, 256, label="vfx depth"),
        "follow_flip": _flag(ref, "follow_flip", True),
    }
    if "socket" in ref:
        socket = slug(ref["socket"])
        if any(socket not in f.get("sockets", {}) for f in face["frames"]):
            raise ValueError(f"{name} needs socket {socket} on every frame")
        result["socket"] = socket
    return result


def _ramp(obj, kind, variant):
    if "palette" in obj:
        colors = obj["palette"]
        if not isinstance(colors, (list, tuple)) or len(colors) != 5:
            raise ValueError("Give five vfx palette colors, darkest to brightest")
        return [list(opaque(c)) for c in colors]
    colors = MANA if variant == "mana" else SUN if variant == "coin" else PRESETS[kind].colors
    return [list(bytes.fromhex(c)) for c in colors.split()]


def canvas(size):
    w, h = point(size)
    if not (1 <= w <= 4096 and 1 <= h <= 2160):
        raise ValueError("Choose a VFX canvas from 1 × 1 through 4096 × 2160")
    return w, h


def _sprite(value, base):
    if isinstance(value, Image.Image):
        if min(value.size) < 1 or max(value.size) > 64:
            raise ValueError("Choose a pickup sprite at most 64 × 64")
        im = value.convert("RGBA")
    elif isinstance(value, (str, Path)):
        im = read_png(Path(base) / value, max_side=64)
    else:
        raise ValueError("A pickup sprite needs a local PNG or Pillow image")
    return [*im.size, b64encode(im.tobytes()).decode("ascii")]


def cue(effect, size, *, scene=None, index=0, base="."):
    """Validate before allocating. Only bounded data enters a generated scene."""
    w, h = canvas(size)
    if isinstance(effect, str):
        effect = {"kind": effect}
    if not isinstance(effect, dict):
        raise ValueError("A VFX cue needs an effect name or object")
    allowed = {
        "kind",
        "variant",
        "sprite",
        "at",
        "lift",
        "offset",
        "to",
        "seed",
        "duration_ms",
        "fps",
        "scale",
        "intensity",
        "palette",
        "angle",
        "flip",
        "wind",
        "loop",
        "light",
    }
    if scene is not None:
        allowed.update(("start_ms", "name", "attach", "autoplay"))
    if extras := effect.keys() - allowed:
        raise ValueError("Unknown vfx setting " + ", ".join(sorted(map(str, extras))))
    kind = effect.get("kind")
    if not isinstance(kind, str) or kind not in PRESETS:
        raise ValueError(f"Unknown VFX kind {kind!r}. See pixel vfx list")
    p = PRESETS[kind]
    variant = effect.get("variant", p.variants[0] if p.variants else "")
    if "variant" in effect and variant not in p.variants:
        raise ValueError(f"{kind} variants are {', '.join(p.variants) or 'not available'}")
    if "sprite" in effect:
        if kind != "pickup" or "variant" in effect:
            raise ValueError("Use sprite on a pickup in place of a variant")
        variant = "custom"
    scale = number(effect.get("scale", 1), 0.125, 4, "vfx scale")
    start = integer(effect.get("start_ms", 0), 0, 86400000, label="vfx start_ms")
    duration = integer(effect.get("duration_ms", p.duration), 20, 60000, label="vfx duration_ms")
    fps = integer(effect.get("fps", p.fps), 1, 60, label="vfx fps")
    count = max(1, (duration * fps + 500) // 1000)
    if count > 1024:
        raise ValueError("Use at most 1024 frames per effect. Reduce fps or duration_ms.")
    wind = (scene or {}).get("wind", 0.12)
    dx = min(round(w * 0.41), round(84 * scale))
    target = point(effect.get("to", [dx, 0]))
    if max(map(abs, target)) > 4096:
        raise ValueError("Keep the relative vfx destination within 4096 pixels")
    if "to" in effect and not (kind == "pickup" or variant in {"arc", "bolt", "beam"}):
        raise ValueError("Use to with an energy beam or bolt, a lightning arc or a pickup")
    x = w // 2
    if variant in {"beam", "bolt", "arc", "spikes"}:
        x = w // 4
    if kind == "movement":
        x = w * 2 // 3
    flip = _flag(effect, "flip", False)
    if flip:
        x = w - x
    foot = round(h * 0.78)
    if scene:
        foot = scene["horizon"] + max(1, round((h - scene["horizon"]) * 0.38))
    if kind == "pickup" and "to" not in effect:
        target = (min(round(w * 0.32), round(53 * scale)), round(-16 * scale))
    lift = round(p.lift * scale)
    if "at" not in effect:
        lift = min(lift, round(foot * 0.56))
    if "attach" in effect:
        placement = {"attach": _attachment(effect, scene["surfaces"])}
    else:
        placement = {
            "at": list(point(effect.get("at", (x, foot)))),
            "lift": integer(effect.get("lift", lift), -4096, 8192, label="vfx lift"),
        }
    return {
        "name": slug(effect.get("name", f"{kind}-{index + 1}")),
        "kind": kind,
        "variant": variant,
        **({"sprite": _sprite(effect["sprite"], base)} if "sprite" in effect else {}),
        **placement,
        "offset": list(point(effect.get("offset", (0, 0)))),
        "to": list(target),
        "palette": _ramp(effect, kind, variant),
        "seed": integer(effect.get("seed", 1), 0, 2147483647, label="vfx seed"),
        "start_ms": start,
        "duration_ms": duration,
        "fps": fps,
        "count": count,
        "scale": scale,
        "flip": flip,
        "loop": _flag(effect, "loop", p.loop),
        "autoplay": _flag(effect, "autoplay", True),
        "intensity": number(effect.get("intensity", 1), 0, 2, "vfx intensity"),
        "angle": number(effect.get("angle", 0), -360, 360, "vfx angle"),
        "wind": number(effect.get("wind", wind), -1, 1, "vfx wind"),
        "light": number(effect.get("light", 1), 0, 4, "vfx light"),
    }


def changes(c, begin, end):
    """Absolute hold boundaries in [begin, end), including a one-shot's expiry."""
    if not c["autoplay"]:
        return
    step, count = c["duration_ms"], c["count"]
    base = c["start_ms"]
    if c["loop"]:
        base += max(0, (begin - base) // step) * step
    while base < end:
        for i in range(count):
            at = base + (i * step + count - 1) // count
            if at >= end:
                return
            if at >= begin:
                yield at
        base += step
        if not c["loop"]:
            if begin <= base < end:
                yield base
            break


def plan(items, scene, *, base="."):
    if not isinstance(items, list) or len(items) > 128:
        raise ValueError("Use a list of at most 128 VFX cues")
    cues = [cue(item, scene["size"], scene=scene, index=i, base=base) for i, item in enumerate(items)]
    if len({c["name"] for c in cues}) != len(cues):
        raise ValueError("Use distinct VFX names")
    if sum(c["count"] for c in cues) > 8192:
        raise ValueError("Use at most 8192 VFX frames in one scene")
    return cues
