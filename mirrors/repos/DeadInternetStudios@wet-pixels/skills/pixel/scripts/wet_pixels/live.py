"""One private Godot project, atomic generation handoff and a polling source watcher."""

from __future__ import annotations

from collections import defaultdict, deque
from hashlib import sha256
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

from . import files, godot, stage
from .brush import integer
from .vault import read_json, write_json


def _restore(slots, previous):
    """Match unchanged images first, then reuse vacated places for equal-sized replacements."""
    old = previous["slots"]
    width, height = previous["size"]
    available = defaultdict(deque)
    by_size = defaultdict(deque)
    used = set()
    for i, site in enumerate(old):
        size = tuple(site["size"])
        available[size, site["digest"]].append(i)
        by_size[size].append(i)

    def occupy(site, i):
        site["uv"] = old[i]["uv"]
        used.add(i)

    # Reserve unchanged positions first. A repaint can intentionally match a neighbor's ink.
    for i, site in enumerate(slots):
        if i < len(old) and site["size"] == old[i]["size"] and site["digest"] == old[i]["digest"]:
            occupy(site, i)
    for site in slots:
        if "uv" in site:
            continue
        same = available[tuple(site["size"]), site["digest"]]
        while same and same[0] in used:
            same.popleft()
        if same:
            occupy(site, same.popleft())
    for i, site in enumerate(slots):
        if "uv" not in site and i < len(old) and i not in used and old[i]["size"] == site["size"]:
            occupy(site, i)
    # A resized picture cannot displace a surviving rectangle. Append a shelf if necessary.
    x = row = 0
    for site in slots:
        if "uv" in site:
            continue
        free = by_size[tuple(site["size"])]
        while free and free[0] in used:
            free.popleft()
        if free:
            occupy(site, free.popleft())
            continue
        w, h = site["size"]
        width = max(width, w)
        if x + w > width:
            height += row
            x = row = 0
        site["uv"] = [x, height]
        x += w
        row = max(row, h)
    return width, height + row


def place(atlas, previous, root):
    """Only live builds carry a layout file. Fall back to the regular packer when a shelf fills."""
    slots = []
    for _, paint, slope, response in atlas.items:
        digest = sha256()
        for image in (paint, slope, response):
            digest.update(image.tobytes())
        slots.append({"digest": digest.hexdigest(), "size": list(paint.size)})
    size = None
    if previous and (previous["composed"] or not atlas.composed):
        candidate = _restore(slots, previous)
        if max(candidate) <= 4096:
            size = candidate
            for site, (record, *_) in zip(slots, atlas.items, strict=True):
                record["uv"] = site["uv"]
    if size is None:
        size = atlas._pack()
        for site, (record, *_) in zip(slots, atlas.items, strict=True):
            site["uv"] = record["uv"]
    write_json(
        root / "layout.json",
        {"slots": slots, "composed": atlas.composed, "size": list(size)},
        expected=None,
    )
    return size


class Live:
    """Only a successful build can replace the active picture."""

    def __init__(self, plan, project, *, at=None, view=None):
        self.plan = Path(plan).absolute()
        self.project = Path(project).absolute()
        self.generation = 0
        self.layout = {}
        self.folder = ""
        self.at = None if at is None else integer(at, 0, 2147483647, label="time (ms)")
        if view is not None and view not in (
            "lit",
            "paint",
            "normals",
            "shadow",
            "bounce",
            "reflection",
            "weather",
            "depth",
            *stage.PROBE_VIEWS,
        ):
            raise ValueError(f"Unknown stage view {view}")
        self.view = view
        self._owned = {}
        self._plans = {}

    def _build(self, project):
        folder = f"g{self.generation:04d}"
        output = project / folder
        plan = read_json(self.plan)
        if not isinstance(plan, dict):
            raise ValueError("A stage plan must be a JSON object")
        stage.build(plan, output, root=self.plan.parent, godot=False, layout=self.layout)
        # PNGs in live generations are loaded as data. They must never be imported by the editor.
        (output / ".gdignore").touch()
        self.layout = read_json(output / "layout.json")
        self.folder = folder
        self._owned[self.generation] = folder
        self._plans[self.generation] = plan

    def _publish(self, project, error=None):
        result = {"generation": self.generation, "folder": self.folder, "error": error}
        write_json(project / "live.json", result)
        return result

    def start(self):
        with files.publish(self.project) as project:
            self.generation = 1
            self._build(project)
            scene = read_json(project / self.folder / "stage.json")
            stage._viewer(project, scene, live=True)
            write_json(project / "start.json", {"at": self.at, "view": self.view}, expected=None)
            return self._publish(project)

    def rebuild(self):
        if not self.folder:
            raise ValueError("Start a live project before rebuilding")
        self.generation += 1
        try:
            self._build(self.project)
        except (ValueError, TypeError, OSError, KeyError, IndexError, OverflowError) as error:
            return self._publish(self.project, str(error) or type(error).__name__)
        return self._publish(self.project)

    def collect(self):
        """Keep the displayed generation alive until the viewport acknowledges a newer one."""
        try:
            current = int((self.project / "shown.txt").read_text(encoding="ascii"))
        except (OSError, ValueError):
            return
        if current not in self._owned:
            return
        for number in list(self._owned):
            if number < current:
                path = self.project / self._owned[number]
                if not path.is_symlink():
                    shutil.rmtree(path, ignore_errors=True)
                del self._owned[number]
                del self._plans[number]

    def inspect(self, hit):
        from . import explain

        number = hit["generation"]
        folder = self.project / self._owned[number]
        scene = read_json(folder / "stage.json")
        info = explain._pick(scene, folder, *hit["screen"], hit["ms"], hit=hit)
        if info["actor"] is not None:
            explain._origin(info, self._plans[number], self.plan.parent, scene["surfaces"][info["face"]])
        return explain.describe(info)

    def poll(self, watch):
        pick = self.project / "pick.json"
        if pick.is_file():
            try:
                print(self.inspect(read_json(pick)), flush=True)
            except (OSError, ValueError, KeyError, TypeError, IndexError) as error:
                print(f"Could not inspect this pixel. {error}", flush=True)
            pick.unlink(missing_ok=True)
        request = self.project / "reload.request"
        force = request.is_file()
        if force:
            request.unlink(missing_ok=True)
        if watch.changed() or force:
            result = self.rebuild()
            if result["error"]:
                print(f"Live build failed. {result['error']}", flush=True)
        self.collect()


def run(plan, *, at=None, view=None, executable=None):
    from .live_watch import Watch

    with TemporaryDirectory(prefix="wet-pixels-live-") as work:
        root = Path(work).resolve()
        bench = Live(plan, root / "project", at=at, view=view)
        env = godot._isolated(root / "profile")
        engine = godot._engine(executable, env)
        watch = Watch(bench.plan)
        watch.changed()
        bench.start()
        cmd = [engine, "--path", bench.project]
        godot._errors(godot._run([*cmd, "--headless", "--import"], env))
        process = subprocess.Popen(cmd, env=env)
        try:
            while process.poll() is None:
                try:
                    process.wait(timeout=0.15)
                    break
                except subprocess.TimeoutExpired:
                    pass
                bench.poll(watch)
            if process.returncode:
                raise ValueError(f"Godot exited with {process.returncode}")
        except KeyboardInterrupt:
            return 0
        finally:
            if process.poll() is None:
                process.terminate()
                process.wait(timeout=10)
