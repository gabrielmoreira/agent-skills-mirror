#!/usr/bin/env python3
"""Read-only, counts-only token usage meter for agent transcripts (JSON Lines, one event per line).

Python standard library only. It reads transcript files and prints numbers, ids, tags, file paths and tool names.
It never prints or saves message text, tool inputs (beyond a file path) or tool results. It never writes a file.

Modes:
    daily            one line per day
    weekly           per ISO week: totals, then one row per task tag
    carried          files read whole by at least --min-runs runs
    run <id>         one run, session or tag

Examples:
    python3 usage_meter.py weekly --transcripts ~/agent-logs --scope /work/my-project
    python3 usage_meter.py run export-feature --transcripts ~/agent-logs --scope /work/my-project
    python3 usage_meter.py daily --transcripts logs --scope /work/app --hard-limit 400000 --prices prices.json

Field names follow Claude Code style transcripts by default. Other tools name fields differently: pass
--field-map a JSON file that overrides any key of FIELD_MAP below. Confirm field names on your own files first.
"""
from __future__ import annotations

import argparse
import collections
import datetime as dt
import json
import pathlib
import re
import sys

FIELD_MAP = {
    "session": "sessionId",
    "agent": "agentId",
    "sidechain": "isSidechain",
    "cwd": "cwd",
    "timestamp": "timestamp",
    "type": "type",
    "assistant_type": "assistant",
    "message_id": "message.id",
    "model": "message.model",
    "content": "message.content",
    "usage_input": "message.usage.input_tokens",
    "usage_cache_write": "message.usage.cache_creation_input_tokens",
    "usage_cache_read": "message.usage.cache_read_input_tokens",
    "usage_output": "message.usage.output_tokens",
    "launch_result_agent": "toolUseResult.agentId",
}
TYPES = ("fresh_input", "cache_write", "cache_read", "output")
DEFAULT_TAG_REGEX = r"^\s*\[([A-Za-z0-9_.:-]+)\]"


def get(obj, path: str):
    for part in path.split("."):
        if not isinstance(obj, dict):
            return None
        obj = obj.get(part)
    return obj


def in_scope(cwd: str | None, scopes: list[pathlib.Path]) -> bool:
    if not cwd:
        return False
    p = pathlib.PurePath(cwd)
    return any(p == s or s in p.parents for s in scopes)


class Run:
    def __init__(self, key: str, session: str, sub: bool):
        self.key, self.session, self.sub = key, session, sub
        self.tag = "untagged" if sub else "main"
        self.calls: set[str] = set()
        self.tokens = collections.Counter()
        self.by_model: dict[str, collections.Counter] = collections.defaultdict(collections.Counter)
        self.peak = 0
        self.days: set[str] = set()
        self.suite_runs = 0
        self.messages = 0
        self.reads: set[str] = set()


def load(args, fm, by_day=False) -> tuple[dict[str, Run], collections.Counter]:
    scopes = [pathlib.PurePath(s) for s in args.scope]
    tag_re = re.compile(args.tag_regex)
    suite_re = re.compile(args.suite_pattern) if args.suite_pattern else None
    launch_tools = {t.strip() for t in args.launch_tools.split(",")}
    read_tools = {t.strip() for t in args.read_tools.split(",")}
    runs: dict[str, Run] = {}
    launches = collections.Counter()
    pending: dict[str, str] = {}   # launch tool_use id -> tag
    links: dict[str, str] = {}     # agent run key -> tag
    for path in sorted(pathlib.Path(args.transcripts).rglob("*.jsonl")):
        seen_msgs: set[str] = set()
        with open(path, encoding="utf-8", errors="replace") as fh:
            for lineno, raw in enumerate(fh, 1):
                try:
                    ev = json.loads(raw)
                except ValueError:
                    continue
                if not isinstance(ev, dict):
                    continue
                cwd = get(ev, fm["cwd"])
                if cwd is not None and not in_scope(cwd, scopes):
                    break  # out of scope: skip the whole file after reading only this field
                if cwd is None:
                    continue
                ts = str(get(ev, fm["timestamp"]) or "")[:10]
                if args.since and ts < args.since or args.until and ts > args.until:
                    continue
                session = str(get(ev, fm["session"]) or path.stem)
                agent = get(ev, fm["agent"])
                sub = bool(get(ev, fm["sidechain"])) or bool(agent)
                key = str(agent) if agent else session
                # daily view: one Run per (run, day), so a run spanning midnight is split, not counted in full twice
                run = runs.setdefault(f"{key}@{ts}" if by_day else key, Run(key, session, sub))
                if ts:
                    run.days.add(ts)
                result_agent = get(ev, fm["launch_result_agent"])
                content = get(ev, fm["content"])
                blocks = content if isinstance(content, list) else []
                if result_agent:
                    for b in blocks:
                        if isinstance(b, dict) and b.get("type") == "tool_result" and b.get("tool_use_id") in pending:
                            links[str(result_agent)] = pending[b["tool_use_id"]]
                if get(ev, fm["type"]) != fm["assistant_type"]:
                    continue
                for b in blocks:
                    if not isinstance(b, dict) or b.get("type") != "tool_use":
                        continue
                    name, inp = b.get("name"), b.get("input") or {}
                    if name in launch_tools:
                        m = tag_re.search(str(inp.get("description", "")))
                        tag = m.group(1) if m else "untagged"
                        launches[tag] += 1
                        pending[str(b.get("id"))] = tag
                    if name in read_tools and isinstance(inp.get("file_path"), str):
                        run.reads.add(inp["file_path"])
                    if suite_re and isinstance(inp.get("command"), str) and suite_re.search(inp["command"]):
                        run.suite_runs += 1
                    if args.message_tool and name == args.message_tool:
                        run.messages += 1
                mid = str(get(ev, fm["message_id"]) or f"{path.name}:{lineno}")  # no id: each line is its own call
                if mid in seen_msgs:
                    continue  # one API call can be written as several lines; count it once
                seen_msgs.add(mid)
                vals = [int(get(ev, fm[k]) or 0) for k in ("usage_input", "usage_cache_write", "usage_cache_read",
                                                            "usage_output")]
                if not any(vals):
                    continue
                run.calls.add(mid)
                model = str(get(ev, fm["model"]) or "unknown")
                for t, v in zip(TYPES, vals):
                    run.tokens[t] += v
                    run.by_model[model][t] += v
                run.peak = max(run.peak, vals[0] + vals[1] + vals[2])
    for r in runs.values():
        if r.key in links:
            r.tag = links[r.key]
    return runs, launches


def cost_columns(runs, prices) -> list[str]:
    if not prices:
        return []
    per = collections.Counter()
    for r in runs:
        for model, c in r.by_model.items():
            p = prices.get("models", {}).get(model)
            if not p:
                per["unpriced_calls_models"] += 1
                continue
            for t, k in zip(TYPES, ("input", "cache_write", "cache_read", "output")):
                per[t] += c[t] * float(p.get(k, 0)) / 1_000_000
    cols = [f"cost_{t}={per[t]:.4f}" for t in TYPES]
    if per["unpriced_calls_models"]:
        cols.append(f"unpriced_model_rows={per['unpriced_calls_models']}")
    cols.append(f"prices_read={prices.get('read_date', 'unknown')}")
    return cols


def team_columns(runs, args) -> list[str]:
    cols = []
    if args.hard_limit:
        cols.append(f"past_limit={sum(1 for r in runs if r.peak > args.hard_limit)}")
    if args.suite_pattern:
        cols.append(f"suite_runs={sum(r.suite_runs for r in runs)}")
    if args.message_tool:
        cols.append(f"messages={sum(r.messages for r in runs)}")
    return cols


def totals(runs) -> list[str]:
    tok = collections.Counter()
    for r in runs:
        tok.update(r.tokens)
    return ([f"runs={len(runs)}", f"calls={sum(len(r.calls) for r in runs)}",
             f"peak={max((r.peak for r in runs), default=0)}"] + [f"{t}={tok[t]}" for t in TYPES])


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "token-usage-analyst-agent"
CREW_KEYS = {'context_hard_line': ('--hard-limit', None), 'suite_command_pattern': ('--suite-pattern', None), 'price_table': ('--prices', None)}


def _read_crew_keys(path):
    """Read `key: value` lines above the first `## ` heading of a .crew/ file. Missing file: no keys."""
    import re as _re
    keys = {}
    try:
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
    except OSError:
        return keys
    for line in text.splitlines():
        if line.startswith("## "):
            break
        m = _re.match(r"^\s*(?:[-*]\s+)?([A-Za-z0-9_]+):\s*(.+?)\s*$", line)
        if m:
            keys[m.group(1).lower()] = m.group(2)
    return keys


def _with_crew_profile(argv):
    """Take out --profile PATH (default .crew/profile.md) and fill flags the user did not type from the saved keys."""
    import os as _os
    path, rest, i = _os.path.join(".crew", "profile.md"), [], 0
    while i < len(argv):
        a = argv[i]
        if a == "--profile" and i + 1 < len(argv):
            path, i = argv[i + 1], i + 2
            continue
        if a.startswith("--profile="):
            path, i = a.split("=", 1)[1], i + 1
            continue
        rest.append(a)
        i += 1
    keys = _read_crew_keys(path)
    keys.update(_read_crew_keys(_os.path.join(_os.path.dirname(path) or ".", CREW_SLUG + ".md")))
    for key, (flag, sub) in CREW_KEYS.items():
        if key not in keys or (sub and sub not in rest) or "-h" in rest or "--help" in rest:
            continue
        if any(x == flag or x.startswith(flag + "=") for x in rest):
            continue
        rest += [flag, keys[key]]
    return rest


def main(argv=None) -> int:
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("mode", choices=["daily", "weekly", "carried", "run"])
    ap.add_argument("run_id", nargs="?", help="for mode run: a run id, session id or tag")
    ap.add_argument("--transcripts", required=True, help="folder of .jsonl transcripts (searched recursively)")
    ap.add_argument("--scope", action="append", required=True, help="project folder in scope (repeatable)")
    ap.add_argument("--since", help="YYYY-MM-DD")
    ap.add_argument("--until", help="YYYY-MM-DD")
    ap.add_argument("--tag-regex", default=DEFAULT_TAG_REGEX,
                    help="regex with one group, applied to agent launch descriptions (default: a [bracket] prefix)")
    ap.add_argument("--launch-tools", default="Task,Agent", help="tool names that start a sub-agent")
    ap.add_argument("--read-tools", default="Read", help="tool names that read a file (for carried)")
    ap.add_argument("--min-runs", type=int, default=3, help="carried: minimum runs reading the same file")
    ap.add_argument("--hard-limit", type=int, help="team rule: count runs whose peak context passes this")
    ap.add_argument("--suite-pattern", help="team rule: regex for shell commands that run the whole test suite")
    ap.add_argument("--message-tool", help="team rule: tool name used to message other agents (counted)")
    ap.add_argument("--prices", help="JSON price table per model, per million tokens, with read_date and source")
    ap.add_argument("--field-map", help="JSON file overriding FIELD_MAP keys for another tool's format")
    ap.add_argument("--json", action="store_true", help="print JSON instead of lines")
    a = ap.parse_args(argv)
    if a.mode == "run" and not a.run_id:
        print("mode run needs a run id, session id or tag", file=sys.stderr)
        return 2
    if not pathlib.Path(a.transcripts).is_dir():
        print(f"no such folder: {a.transcripts}", file=sys.stderr)
        return 2
    fm = dict(FIELD_MAP)
    if a.field_map:
        fm.update(json.loads(pathlib.Path(a.field_map).read_text(encoding="utf-8")))
    prices = json.loads(pathlib.Path(a.prices).read_text(encoding="utf-8")) if a.prices else None
    runs, launches = load(a, fm, by_day=(a.mode == "daily"))
    out: dict = {"mode": a.mode, "rows": []}
    all_runs = list(runs.values())
    if a.mode == "daily":
        days = sorted({d for r in all_runs for d in r.days})
        for d in days:
            rs = [r for r in all_runs if d in r.days]
            out["rows"].append([f"day={d}"] + totals(rs) + team_columns(rs, a) + cost_columns(rs, prices))
    elif a.mode == "weekly":
        weeks = collections.defaultdict(list)
        for r in all_runs:
            for d in sorted(r.days)[:1]:
                y, w, _ = dt.date.fromisoformat(d).isocalendar()
                weeks[f"{y}-W{w:02d}"].append(r)
        for wk in sorted(weeks):
            rs = weeks[wk]
            out["rows"].append([f"week={wk}", "tag=ALL"] + totals(rs) + team_columns(rs, a) + cost_columns(rs, prices))
            for tag in sorted({r.tag for r in rs}):
                sub = [r for r in rs if r.tag == tag]
                out["rows"].append([f"week={wk}", f"tag={tag}"] + totals(sub))
        out["rows"].append(["launches"] + [f"{t}={n}" for t, n in sorted(launches.items())])
    elif a.mode == "carried":
        count = collections.Counter(p for r in all_runs for p in r.reads)
        for p, n in count.most_common():
            if n >= a.min_runs:
                out["rows"].append([f"runs={n}", f"file={p}"])
    else:
        rs = [r for r in all_runs if a.run_id in (r.key, r.session, r.tag)]
        out["rows"].append([f"match={a.run_id}"] + totals(rs) + team_columns(rs, a) + cost_columns(rs, prices))
    if a.json:
        print(json.dumps(out, indent=2))
    else:
        for row in out["rows"]:
            print("  ".join(row))
        if not out["rows"]:
            print("no data")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
