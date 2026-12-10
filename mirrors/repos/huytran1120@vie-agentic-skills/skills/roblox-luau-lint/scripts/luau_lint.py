#!/usr/bin/env python3
"""Lint Roblox Luau code kept on disk (Rojo-style projects). Standard library only.

Reads default.project.json (or *.project.json) to learn where each file lives in the game
(ServerScriptService, ReplicatedStorage, StarterPlayerScripts, ...) and what it becomes:
*.server.luau = Script, *.client.luau = LocalScript, other .luau/.lua = ModuleScript.

Checks:
  * scripts that never run: a Script in ReplicatedStorage, a LocalScript in ServerScriptService
  * client-only APIs on the server (LocalPlayer, RenderStepped, UserInputService, GetMouse,
    FireServer) and server-only APIs on the client (DataStoreService, ServerStorage,
    OnServerEvent, FireClient)
  * while true / repeat-until-false loops that never yield (the script hangs)
  * deprecated APIs: wait/spawn/delay (use task.*), ypcall, FindPartOnRay and Region3 queries,
    legacy body movers, Humanoid:LoadAnimation, Instance:Remove, lowercase aliases
  * FireServer/InvokeServer called with the player (the server already gets it), InvokeClient
    from the server, data store calls outside pcall, Instance.new with a parent argument
  * require(assetId), loadstring, getfenv/setfenv

Usage:
  python luau_lint.py [PROJECT_DIR] [--include-packages] [--json] [--max N]
Exit code: 0 = no errors, 1 = errors, 2 = no .luau/.lua files found.
"""
from __future__ import annotations

import argparse
import bisect
import json
import os
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

LUA_EXT = (".luau", ".lua")
PACKAGE_DIRS = {"Packages", "DevPackages", "ServerPackages"}
SKIP_DIRS = {".git", "node_modules", ".vscode", ".idea", "out", "build"}

# Roblox's deprecated-API table: legacy body movers and their constraint replacements.
BODY_MOVERS = {
    "BodyVelocity": "LinearVelocity", "BodyPosition": "AlignPosition", "BodyGyro": "AlignOrientation",
    "BodyForce": "VectorForce", "BodyThrust": "VectorForce", "BodyAngularVelocity": "AngularVelocity",
    "RocketPropulsion": "LineForce",
}
LOWERCASE_ALIASES = {"destroy": "Destroy", "clone": "Clone", "findFirstChild": "FindFirstChild",
                     "getChildren": "GetChildren", "children": "GetChildren", "isDescendantOf": "IsDescendantOf",
                     "isA": "IsA", "connect": "Connect", "disconnect": "Disconnect", "remove": "Destroy"}
NOT_CALLED = r"(?<![\w.:])"

DEPRECATED_GLOBALS = {"wait": "task.wait()", "spawn": "task.spawn()", "delay": "task.delay()",
                      "ypcall": "pcall(), which can yield"}
GLOBAL_CALL = re.compile(NOT_CALLED + r"(" + "|".join(DEPRECATED_GLOBALS) + r")\s*\(")
LOCAL_NAMES = re.compile(r"\blocal\s+function\s+(\w+)|\blocal\s+([\w\s,]+?)\s*=|\bfunction\s+(\w+)\s*\(")
DEPRECATED = [
    (re.compile(r":\s*(?:FindPartOnRay|FindPartOnRayWithIgnoreList|FindPartOnRayWithWhitelist|findPartOnRay)\s*\("),
     "FindPartOnRay* is deprecated; use workspace:Raycast(origin, direction, RaycastParams)"),
    (re.compile(r":\s*(?:FindPartsInRegion3\w*|findPartsInRegion3|IsRegion3Empty\w*)\s*\("),
     "Region3 queries are deprecated; use workspace:GetPartBoundsInBox() with OverlapParams"),
    (re.compile(r"(?:[Hh]umanoid|AnimationController)\w*\s*:\s*[Ll]oadAnimation\s*\("),
     "Humanoid/AnimationController:LoadAnimation is deprecated; use the Animator inside it: Animator:LoadAnimation()"),
    (re.compile(r":\s*Remove\s*\(\s*\)"), "Instance:Remove() is deprecated; use Destroy()"),
    (re.compile(r"\.childAdded\b"), "childAdded is a deprecated alias; use ChildAdded"),
]
LOWER_ALIAS = re.compile(r":\s*(" + "|".join(LOWERCASE_ALIASES) + r")\s*\(")
INSTANCE_NEW = re.compile(r"Instance\.new\s*\(\s*\"S(\d+)\"\s*(,\s*[^)\s])?")
GET_SERVICE = re.compile(r"(?:GetService\s*\(\s*\"S(\d+)\"\s*\)|\bgame\.(\w+))")
FIRE_WITH_PLAYER = re.compile(r":\s*(FireServer|InvokeServer)\s*\(\s*((?:\w+\.)*LocalPlayer|player|plr|localPlayer)\s*[,)]")
DATASTORE_CALL = re.compile(r":\s*(GetAsync|SetAsync|UpdateAsync|IncrementAsync|RemoveAsync|GetSortedAsync)\s*\(")
YIELDS = re.compile(r"task\.wait|task\.desynchronize|" + NOT_CALLED + r"wait\s*\(|:\s*Wait\s*\(|coroutine\.yield|"
                    r"WaitForChild|Async\s*\(|:\s*Invoke(?:Server|Client)\s*\(|\bbreak\b|\breturn\b")

CLIENT_ONLY = [  # (pattern, message) - wrong in server code
    (re.compile(r"\.LocalPlayer\b"), "Players.LocalPlayer is nil on the server"),
    (re.compile(r"\bRenderStepped\b"), "RenderStepped only fires on clients; use Heartbeat on the server"),
    (re.compile(r":\s*BindToRenderStep\s*\("), "BindToRenderStep only works in client code"),
    (re.compile(r":\s*GetMouse\s*\("), "Player:GetMouse() only works in client code"),
    (re.compile(r"\.OnClientEvent\b"), "OnClientEvent fires on clients; the server listens to OnServerEvent"),
    (re.compile(r"\.OnClientInvoke\b"), "OnClientInvoke runs on clients; the server sets OnServerInvoke"),
    (re.compile(r":\s*FireServer\s*\("), "FireServer is called from clients; the server uses FireClient/FireAllClients"),
    (re.compile(r":\s*InvokeServer\s*\("), "InvokeServer is called from clients; the server uses InvokeClient"),
]
CLIENT_SERVICES = {"UserInputService": "gets no input on the server", "ContextActionService": "gets no input on the server"}
SERVER_ONLY = [  # wrong in client code
    (re.compile(r"\.OnServerEvent\b"), "OnServerEvent fires on the server; clients listen to OnClientEvent"),
    (re.compile(r"\.OnServerInvoke\b"), "OnServerInvoke runs on the server; clients set OnClientInvoke"),
    (re.compile(r":\s*(?:FireClient|FireAllClients)\s*\("), "FireClient/FireAllClients are called from the server; clients use FireServer"),
    (re.compile(r":\s*InvokeClient\s*\("), "InvokeClient is called from the server; clients use InvokeServer"),
]
SERVER_SERVICES = {
    "DataStoreService": "data stores can't be used from client code",
    "MessagingService": "MessagingService only works on the server",
    "MemoryStoreService": "MemoryStoreService only works on the server",
    "ServerStorage": "ServerStorage doesn't replicate, so clients see it empty",
    "ServerScriptService": "ServerScriptService doesn't replicate, so clients see it empty",
}
SCRIPT_DEAD = {"ReplicatedStorage", "ReplicatedFirst", "ServerStorage", "StarterGui"}
LOCAL_DEAD = {"ServerScriptService", "ServerStorage", "ReplicatedStorage", "Workspace"}


@dataclass
class Finding:
    severity: str
    code: str
    file: str
    message: str
    line: int | None = None


@dataclass
class Source:
    path: Path
    rel: str
    cls: str                      # Script | LocalScript | ModuleScript
    dm_path: list[str] | None     # location in the game tree, e.g. ["ServerScriptService", "Server", "main"]
    run_context: str | None       # Legacy | Server | Client (Scripts only)


# ---------------------------------------------------------------- Luau scanning

def strip_luau(text: str) -> tuple[str, list[str]]:
    """Replace comments with nothing and string literals with "S<n>" placeholders.
    Newlines are kept, so line numbers stay correct."""
    out, strings, i, n = [], [], 0, len(text)

    def long_bracket(at: int):
        m = re.match(r"\[(=*)\[", text[at:at + 64])
        return ("]" + m.group(1) + "]", at + len(m.group(0))) if m else (None, None)

    while i < n:
        c = text[i]
        if text.startswith("--", i):
            close, start = long_bracket(i + 2)
            if close:
                j = text.find(close, start)
                j = n if j < 0 else j + len(close)
            else:
                j = text.find("\n", i)
                j = n if j < 0 else j
            out.append("\n" * text.count("\n", i, j))
            i = j
            continue
        if c == "[":
            close, start = long_bracket(i)
            if close:
                j = text.find(close, start)
                j = n if j < 0 else j
                strings.append(text[start:j])
                out.append(f'"S{len(strings) - 1}"' + "\n" * text.count("\n", i, j))
                i = j + len(close)
                continue
        if c in "\"'`":
            j = i + 1
            while j < n and text[j] != c and (c == "`" or text[j] != "\n"):
                j += 2 if text[j] == "\\" else 1
            strings.append(text[i + 1:j])
            out.append(f'"S{len(strings) - 1}"' + "\n" * text.count("\n", i, j))
            i = j + 1
            continue
        out.append(c)
        i += 1
    return "".join(out), strings


BLOCK_KW = re.compile(r"\b(function|if|do|repeat|end|until|while|for)\b")


def blocks(code: str) -> list[dict]:
    """Match block openers (function, if, do, repeat) with end/until. while/for open with their do."""
    stack, done, pending = [], [], None
    for m in BLOCK_KW.finditer(code):
        w = m.group(1)
        if w in ("while", "for"):
            pending = (w, m.end())
        elif w == "do":
            stack.append({"kind": pending[0] if pending else "do", "start": m.start(), "body": m.end(),
                          "header": code[pending[1]:m.start()] if pending else ""})
            pending = None
        elif w in ("function", "if", "repeat"):
            b = {"kind": w, "start": m.start(), "body": m.end(), "header": ""}
            if w == "function":
                b["pcall"] = re.search(r"x?pcall\s*\(\s*$", code[max(0, m.start() - 40):m.start()]) is not None
            stack.append(b)
        elif stack:
            b = stack.pop()
            b["end"], b["after"] = m.start(), m.end()
            if w == "until":
                nl = code.find("\n", m.end())
                b["header"] = code[m.end(): len(code) if nl < 0 else nl]
            done.append(b)
    return done


# ---------------------------------------------------------------- project layout

def instance_kind(name: str, emit_legacy: bool) -> tuple[str, str | None, str]:
    """(class, RunContext, instance name) for a file name, following Rojo's naming rules."""
    for suffix, cls, ctx in ((".server", "Script", "Server"), (".client", "LocalScript", "Client")):
        for ext in LUA_EXT:
            if name.endswith(suffix + ext):
                base = name[: -len(suffix + ext)]
                if emit_legacy:
                    return cls, "Legacy", base
                return "Script", ctx, base
    for ext in LUA_EXT:
        if name.endswith(ext):
            return "ModuleScript", None, name[: -len(ext)]
    return "ModuleScript", None, name


def meta_run_context(path: Path, base: str) -> str | None:
    names = ["init.meta.json"] if base == "init" else [f"{base}.meta.json", f"{base}.server.meta.json", f"{base}.client.meta.json"]
    for nm in names:
        meta = path.parent / nm
        if meta.is_file():
            try:
                rc = json.loads(meta.read_text(encoding="utf-8-sig")).get("properties", {}).get("RunContext")
            except (ValueError, OSError, AttributeError):
                return None
            text = json.dumps(rc)
            for name, num in (("Client", "2"), ("Server", "1"), ("Legacy", "0")):
                if name in text or re.search(rf"\b{num}\b", text):
                    return name
    return None


def load_project(root: Path, findings: list[Finding]) -> tuple[list[tuple[Path, list[str]]], bool, str | None]:
    cands = [root / "default.project.json"] + sorted(p for p in root.glob("*.project.json") if p.name != "default.project.json")
    for proj in cands:
        if not proj.is_file():
            continue
        try:
            data = json.loads(proj.read_text(encoding="utf-8-sig"))
        except ValueError as e:
            findings.append(Finding("error", "invalid-project", proj.name, f"Not valid JSON: {e}"))
            return [], True, proj.name
        tree = data.get("tree", {})
        mappings: list[tuple[Path, list[str]]] = []
        is_place = isinstance(tree, dict) and tree.get("$className") == "DataModel"

        def walk(node, dm):
            if not isinstance(node, dict):
                return
            p = node.get("$path")
            if isinstance(p, str):
                mappings.append(((proj.parent / p).resolve(), dm if is_place else None))
            for k, v in node.items():
                if not k.startswith("$"):
                    walk(v, dm + [k])

        walk(tree, [])
        return mappings, bool(data.get("emitLegacyScripts", True)), proj.name
    return [], True, None


def locate(path: Path, mappings, emit_legacy: bool) -> tuple[str, str | None, list[str] | None]:
    cls, ctx, base = instance_kind(path.name, emit_legacy)
    rp = path.resolve()
    best = None
    for fs, dm in mappings:
        if (rp == fs or rp.is_relative_to(fs)) and (best is None or len(fs.parts) > len(best[0].parts)):
            best = (fs, dm)
    dm_path = None
    if best and best[1] is not None:
        fs, dm = best
        if rp == fs:
            dm_path = list(dm)
        else:
            parts = list(rp.relative_to(fs).parent.parts)
            dm_path = dm + parts + ([] if base == "init" else [base])
    meta = meta_run_context(path, base)
    if meta and cls in ("Script", "LocalScript"):
        cls, ctx = "Script", meta
    return cls, ctx, dm_path


def context_of(src: Source) -> str | None:
    if src.cls == "LocalScript" or (src.cls == "Script" and src.run_context == "Client"):
        return "client"
    if src.cls == "Script":
        return "server"
    if src.dm_path:
        top, two = src.dm_path[0], src.dm_path[:2]
        if top in ("ServerScriptService", "ServerStorage"):
            return "server"
        if top in ("ReplicatedFirst", "StarterGui", "StarterPack") or two == ["StarterPlayer", "StarterPlayerScripts"]:
            return "client"
    return None


# ---------------------------------------------------------------- checks

def lint_source(src: Source, findings: list[Finding]) -> None:
    text = src.path.read_text(encoding="utf-8-sig", errors="replace")
    code, strings = strip_luau(text)
    starts = [0] + [m.end() for m in re.finditer("\n", code)]

    def line_of(pos: int) -> int:
        return bisect.bisect_right(starts, pos)

    def add(sev, code_, msg, pos):
        findings.append(Finding(sev, code_, src.rel, msg, line_of(pos)))

    def string_arg(m, group=1):
        idx = m.group(group)
        return strings[int(idx)] if idx is not None and int(idx) < len(strings) else None

    where = ".".join(src.dm_path) if src.dm_path else None
    if where and src.run_context == "Legacy":
        top, two = src.dm_path[0], src.dm_path[:2]
        if src.cls == "Script" and (top in SCRIPT_DEAD or two == ["StarterPlayer", "StarterPlayerScripts"]):
            findings.append(Finding("error", "script-wont-run", src.rel,
                                    f"This Script ends up in {where}, where server Scripts never run. Scripts run in "
                                    "ServerScriptService or Workspace (including characters and equipped tools). Move it, "
                                    "or make it a ModuleScript and require it from a Script."))
        if src.cls == "LocalScript" and top in LOCAL_DEAD:
            findings.append(Finding("error", "script-wont-run", src.rel,
                                    f"This LocalScript ends up in {where}, where LocalScripts never run. They run under "
                                    "StarterPlayerScripts, StarterCharacterScripts, StarterGui, StarterPack or ReplicatedFirst."))

    ctx = context_of(src)
    all_blocks = blocks(code)
    protected = [(b["body"], b["end"]) for b in all_blocks if b["kind"] == "function" and b.get("pcall")]
    defined = set()
    for m in LOCAL_NAMES.finditer(code):
        for g in m.groups():
            if g:
                defined.update(n.strip() for n in g.split(","))
    for b in all_blocks:
        infinite = (b["kind"] == "while" and b["header"].strip() in ("true", "1")) or \
                   (b["kind"] == "repeat" and b["header"].strip() in ("false", "nil"))
        if infinite and not YIELDS.search(code[b["body"]:b["end"]]):
            add("error", "loop-without-yield",
                "This loop never yields (no task.wait(), :Wait() or similar), so the script hangs and Roblox kills it "
                "with 'Script timeout'. Add task.wait() or wait on an event.", b["start"])

    for lineno, line in enumerate(code.split("\n"), 1):
        pos0 = starts[lineno - 1]
        for m in GLOBAL_CALL.finditer(line):
            name = m.group(1)
            if name in defined or re.search(r"function\s+$", line[:m.start()]):
                continue  # the file defines its own function with this name
            add("warning", "deprecated-api", f"{name}() is deprecated; use {DEPRECATED_GLOBALS[name]}", pos0 + m.start())
        for rx, msg in DEPRECATED:
            for m in rx.finditer(line):
                add("warning", "deprecated-api", msg, pos0 + m.start())
        for m in LOWER_ALIAS.finditer(line):
            name = m.group(1)
            if name == "remove" and not re.search(r":\s*remove\s*\(\s*\)", line[m.start():]):
                continue
            add("warning", "deprecated-api", f":{name}() is a deprecated lowercase alias; use :{LOWERCASE_ALIASES[name]}()",
                pos0 + m.start())
        for m in INSTANCE_NEW.finditer(line):
            cls = string_arg(m)
            if cls in BODY_MOVERS:
                add("warning", "deprecated-api", f"{cls} is a deprecated body mover; use the {BODY_MOVERS[cls]} constraint "
                    "(with an Attachment)", pos0 + m.start())
            if m.group(2):
                add("warning", "instance-new-parent",
                    "Instance.new(class, parent) parents the object before its properties are set, so every property change "
                    "is replicated and processed again. Set the properties, then set Parent last.", pos0 + m.start())
        for m in re.finditer(NOT_CALLED + r"require\s*\(\s*\d+\s*\)", line):
            add("warning", "require-asset-id",
                "require(assetId) downloads and runs a published module at runtime. Free models use this to hide backdoors; "
                "check what the asset is, or copy the module into the game.", pos0 + m.start())
        for m in re.finditer(NOT_CALLED + r"(getfenv|setfenv|loadstring)\s*\(", line):
            extra = (" loadstring only works when ServerScriptService.LoadStringEnabled is on, and runs arbitrary code."
                     if m.group(1) == "loadstring" else "")
            add("warning", "deoptimizes", f"{m.group(1)}() turns off Luau optimizations for the whole script.{extra}",
                pos0 + m.start())
        for m in FIRE_WITH_PLAYER.finditer(line):
            add("warning", "remote-passes-player",
                f"{m.group(1)} is called with the player as the first argument. The server already receives the player "
                f"first, so the handler gets it twice and every other argument shifts by one.", pos0 + m.start())
        for m in DATASTORE_CALL.finditer(line):
            pos = pos0 + m.start()
            if "pcall" in line or any(a <= pos < b for a, b in protected):
                continue
            add("warning", "async-without-pcall",
                f":{m.group(1)}() can fail (network errors, throttling) and throws when it does. Call it inside pcall and "
                "handle the failure, or a single error drops the player's data or breaks the script.", pos)
        if ctx == "server":
            for m in re.finditer(r":\s*InvokeClient\s*\(", line):
                add("warning", "invoke-client",
                    "InvokeClient waits for the client to answer. A client that errors, leaves or never returns "
                    "(exploiters can do this on purpose) stalls or breaks this server thread. Use a RemoteEvent instead.",
                    pos0 + m.start())
        if ctx == "server":
            for rx, msg in CLIENT_ONLY:
                for m in rx.finditer(line):
                    add("error", "client-api-on-server", f"{msg}. This file runs on the server{f' ({where})' if where else ''}.",
                        pos0 + m.start())
            for m in GET_SERVICE.finditer(line):
                svc = string_arg(m) or m.group(2)
                if svc in CLIENT_SERVICES:
                    add("error", "client-api-on-server",
                        f"{svc} {CLIENT_SERVICES[svc]}. This file runs on the server{f' ({where})' if where else ''}.",
                        pos0 + m.start())
        if ctx == "client":
            for rx, msg in SERVER_ONLY:
                for m in rx.finditer(line):
                    add("error", "server-api-on-client", f"{msg}. This file runs on the client{f' ({where})' if where else ''}.",
                        pos0 + m.start())
            for m in GET_SERVICE.finditer(line):
                svc = string_arg(m) or m.group(2)
                if svc in SERVER_SERVICES:
                    add("error", "server-api-on-client",
                        f"{SERVER_SERVICES[svc]}. This file runs on the client{f' ({where})' if where else ''}.",
                        pos0 + m.start())


def check(root: Path, include_packages: bool = False) -> dict:
    root = root.resolve()
    if not root.is_dir():
        raise FileNotFoundError(f"{root} is not a folder")
    findings: list[Finding] = []
    mappings, emit_legacy, project = load_project(root, findings)
    skip = SKIP_DIRS | (set() if include_packages else PACKAGE_DIRS)
    sources: list[Source] = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in skip and not d.startswith("."))
        for fn in sorted(filenames):
            if fn.endswith(LUA_EXT):
                p = Path(dirpath) / fn
                cls, ctx, dm = locate(p, mappings, emit_legacy)
                sources.append(Source(p, p.relative_to(root).as_posix(), cls, dm, ctx))
    if not sources:
        raise FileNotFoundError(f"no .luau or .lua files under {root}")
    for src in sources:
        lint_source(src, findings)
    order = {"error": 0, "warning": 1, "info": 2}
    findings.sort(key=lambda f: (order[f.severity], f.file, f.line or 0, f.code))
    summary = {s: sum(1 for f in findings if f.severity == s) for s in ("error", "warning", "info")}
    kinds = {}
    for s in sources:
        kinds[s.cls] = kinds.get(s.cls, 0) + 1
    return {
        "project": str(root), "project_file": project, "emit_legacy_scripts": emit_legacy,
        "files": [{"file": s.rel, "class": s.cls, "run_context": s.run_context, "context": context_of(s),
                   "location": ".".join(s.dm_path) if s.dm_path else None} for s in sources],
        "counts": kinds, "summary": summary, "findings": [asdict(f) for f in findings],
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("project", nargs="?", default=".")
    ap.add_argument("--include-packages", action="store_true", help="also lint Wally Packages/ folders")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--max", type=int, default=200)
    a = ap.parse_args(argv)
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="backslashreplace")
    try:
        rep = check(Path(a.project), a.include_packages)
    except FileNotFoundError as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    if a.json:
        print(json.dumps(rep, indent=1, ensure_ascii=False))
    else:
        c = rep["counts"]
        print(f"{sum(c.values())} files ({', '.join(f'{v} {k}' for k, v in sorted(c.items()))})"
              + (f", layout from {rep['project_file']}" if rep["project_file"] else ", no *.project.json: placement not checked"))
        s = rep["summary"]
        print(f"{s['error']} errors, {s['warning']} warnings")
        for f in rep["findings"][: a.max]:
            loc = f"{f['file']}:{f['line']}" if f["line"] else f["file"]
            print(f"  [{f['severity']}] {f['code']}: {loc} - {f['message']}")
        if len(rep["findings"]) > a.max:
            print(f"  ... {len(rep['findings']) - a.max} more (use --json)")
    return 1 if rep["summary"]["error"] else 0


if __name__ == "__main__":
    sys.exit(main())
