"""Author B6 Studio shots offline. The renderer receives only native JSON."""

import itertools
import json
import math
from copy import deepcopy
from pathlib import Path

ink, cream, gold, white = "241b32", "fff4d3", "ffbb19", "fffdfa"
RATIOS = ("16:9", "9:16")


def key(*pairs, e="smooth"):
    """Alternating time in seconds and value. Values may be XYZ vectors."""
    if not pairs or len(pairs) % 2:
        raise ValueError("Supply complete time, value pairs")
    times = pairs[::2]
    if not all(math.isfinite(x) for x in times) or any(a >= b for a, b in itertools.pairwise(times)):
        raise ValueError("Key times must increase")
    return {"keys": list(zip(times, pairs[1::2])), "ease": e}


def hold(*args):
    return key(*args, e="hold")


def lin(*args):
    return key(*args, e="linear")


def move(a, x=0, y=0, z=0):
    return {"base": a, "offset": [x, y, z]}


def blink(*tt):
    return key(*[v for t in tt for v in [t - 0.066, 0, t, 1, t + 0.095, 0]])


def road(y):
    """Street surface height along the slope."""
    u = max(0, min(1, (y - 12) / 8))
    return -0.186 + 0.117 * (y - 6.2) + 0.065 * math.sin(0.4 * y) + 0.022 * u**2 * (3 - 2 * u) * (y - 14)


def ground(x, y, h=0):
    return [x, y, road(y) + h]


def camera(aim, span, dist, az=0, el=0.09, blur=0.008, roll=0, light=1, **kw):
    return dict(
        aim=aim, span=span, distance=dist, azimuth=az, elevation=el, blur=blur, roll=roll, light=light, **kw
    )


def travel(*marks, follow=None, ease="smooth", **lens):
    """Camera rails for Stage.shot(..., **travel(...)) or Stage.reframe.
    Each marker: (absolute second, aim XYZ, span, distance, azimuth, elevation).
    When following a track, XYZ is a framing offset in world coordinates.
    Place markers for anticipation, transit, contact and recovery as needed.
    """
    if len(marks) < 2 or ease not in ("smooth", "linear", "in", "out"):
        raise ValueError("Supply at least two camera marks and continuous easing")
    for t, aim, width, distance, az, el in marks:
        if (len(aim) != 3 or width <= .05 or distance <= .05 or abs(el) >= 1.54
                or not all(map(math.isfinite, (t, *aim, width, distance, az, el)))):
            raise ValueError("Invalid camera mark")
    def channel(i):
        return key(*(v for row in marks for v in (row[0], row[i])), e=ease)
    aim = channel(1)
    if follow is not None:
        aim = dict(base=follow, offset=aim)
    return dict(aim=aim, span=channel(2), dist=channel(3), az=channel(4), el=channel(5), **lens)


class Stage:
    """One timeline. Use shot() for the primary ratio and reframe() for the other."""

    def __init__(self, world, duration, primary="16:9"):
        if primary not in RATIOS or duration <= 0 or abs(duration * 30 - round(duration * 30)) > 1e-7:
            raise ValueError("Use 16:9 or 9:16 and an integral number of frames at 30 fps")
        self.world, self.duration, self.primary = world, duration, primary
        self.items, self.shots = [], []
        self.tr, self.alternate = {}, {}
        self.marks = {r: [] for r in RATIOS}

    def track(self, name, x):
        if not name or name in self.tr:
            raise ValueError(f"Missing or duplicate track: {name}")
        self.tr[name] = x
        return "@" + name

    def clear(self):
        """Start another object group without disturbing earlier shots or tracks."""
        self.items = []

    def add(self, **a):
        self.items.append(a)
        return a

    def ball(self, at, r, c, m="cel", **kw):
        return self.add(
            shape="ball",
            at=at,
            size=[r] * 3 if type(r) in [float, int] else r,
            color="#" + c,
            material=m,
            **kw,
        )

    def box(self, at, s, c, m="cel", **kw):
        return self.add(shape="box", at=at, size=s, color="#" + c, material=m, **kw)

    def rod(self, a, b, r, c, m="cel", r2=None, **kw):
        return self.add(
            shape="cylinder",
            at=a,
            end=b,
            size=[r, r if r2 is None else r2, 0.01],
            color="#" + c,
            material=m,
            **kw,
        )

    def stroke(self, a, b, r, c, **kw):
        return self.add(shape="line", at=a, end=b, size=[r, 0.01, 0.01], color="#" + c, **kw)

    def bow(self, a, b, d, r, c, **kw):
        return self.add(shape="curve", at=a, end=d, via=b, size=[r, 0.01, 0.01], color="#" + c, **kw)

    def tri(self, a, b, c, col, **kw):
        return self.add(shape="triangle", at=a, end=c, via=b, color="#" + col, **kw)

    def actor(self, w, at, face, **kw):
        return self.add(actor=w, at=at, face=face, **kw)

    def shot(self, t, beat, *args, objs=None, **kwargs):
        if (
            (not self.shots and t != 0)
            or (self.shots and t <= self.shots[-1]["start"])
            or t >= self.duration
        ):
            raise ValueError("Shots start at zero and increase within duration")
        objects = self.items if objs is None else objs
        if len(objects) > 600:
            raise ValueError(f"{beat}: over 600 objects")
        self.shots.append(
            {
                "start": t,
                "beat": beat,
                "set": self.world,
                "camera": camera(*args, **kwargs),
                "objects": deepcopy(objects),
            }
        )
        return len(self.shots) - 1

    def reframe(self, index, *args, **kwargs):
        if index not in range(len(self.shots)) or index in self.alternate:
            raise ValueError(f"Invalid or repeated shot index {index}")
        self.alternate[index] = camera(*args, **kwargs)

    def mark(self, *seconds, ratio=None):
        for r in RATIOS if ratio is None else [ratio]:
            self.marks[r].extend(seconds)

    def times(self, ratio):
        """Probe actual frames on both sides of cuts plus authored action markers."""
        last = round(self.duration * 30) - 1
        times = (
            self.marks[ratio]
            + [0.03, self.duration - 0.1]
            + [s["start"] + d for s in self.shots[1:] for d in (-0.07, 0.07)]
        )
        frames = sorted({max(0, min(last, round(t * 30))) for t in times})
        return ",".join(f"{t / 30:.4f}" for t in frames)

    def data(self, ratio):
        if not self.shots or ratio not in RATIOS:
            raise ValueError("Set shots and a supported ratio")
        if ratio == self.primary:
            shots = self.shots
        else:
            missing = sorted(set(range(len(self.shots))) - self.alternate.keys())
            if missing:
                raise ValueError(f"{ratio} needs its own camera for shots {missing}")
            shots = [dict(s, camera=self.alternate[i]) for i, s in enumerate(self.shots)]
        return {"tracks": self.tr, "shots": shots}

    def write(self, directory):
        """Populate only an empty Studio scaffold. Keep script and review state intact."""
        dst = Path(directory).resolve()
        for name in ("project.json", "shots.json", "probe-times.txt"):
            if (dst / name).is_symlink():
                raise ValueError(f"Refusing symlink: {name}")
        project = dst / "project.json"
        shots = dst / "shots.json"
        meta = json.loads(project.read_text(encoding="utf-8"))
        if (
            meta.get("style") != "B6"
            or meta.get("renderer") != "b6-studio-62"
            or meta.get("scene") != "shots.json"
        ):
            raise ValueError("Expected a B6 Studio project from init or simulate")
        if (
            meta.get("duration") != 0
            or json.loads(shots.read_text(encoding="utf-8")) != {"shots": [], "tracks": {}}
            or (dst / "probe-times.txt").exists()
        ):
            raise FileExistsError("Use a fresh B6 Studio project")
        ratio = meta["ratio"]
        data = json.dumps(self.data(ratio), ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        meta["duration"] = self.duration
        shots.write_text(data, encoding="utf-8")
        (dst / "probe-times.txt").write_text(self.times(ratio), encoding="utf-8")
        project.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
