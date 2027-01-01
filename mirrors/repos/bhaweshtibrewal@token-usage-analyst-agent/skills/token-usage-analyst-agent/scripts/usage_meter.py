#!/usr/bin/env python3
"""Read-only, counts-only token usage meter for agent transcripts (JSON Lines, one event per line).

Python standard library only. It reads transcript files and prints numbers, ids, tags, file paths and tool names.
It never prints or saves message text, tool inputs (beyond a file path) or tool results. It writes no file, except one line per period
with compare --save.

Modes:
    report           one page: compare in short, the dearest session taken apart by time and one change
    compare          this week against the week before: the difference split into causes that add up to it
    why              where the tokens go: eight splits, each with a threshold and the change that fits
    daily            one line per day
    weekly           per ISO week: totals, then one row per task tag
    carried          files read whole by at least --min-runs runs
    run <id>         one run, session or tag

Examples:
    python3 usage_meter.py report                     # start here
    python3 usage_meter.py compare                    # the last 7 full days against the 7 before, this folder
    python3 usage_meter.py compare --days 14 --save token-weeks.csv
    python3 usage_meter.py why                       # this folder's Claude Code logs
    python3 usage_meter.py why --all-projects --since 2026-12-01
    python3 usage_meter.py weekly --transcripts ~/agent-logs --scope /work/my-project
    python3 usage_meter.py run export-feature --transcripts ~/agent-logs --scope /work/my-project
    python3 usage_meter.py daily --transcripts logs --scope /work/app --hard-limit 400000 --prices prices.json

Field names follow Claude Code style transcripts by default. Other tools name fields differently: pass
--field-map a JSON file that overrides any key of FIELD_MAP below. Confirm field names on your own files first.

A session belongs to the folder it started in. Limits: tool output is estimated at 4 characters per token, pictures are not
counted and it cannot tell whether a run was needed.
Exit codes: 0 printed, 1 no run with that id, 2 nothing was read or an option is wrong. Never 0 when nothing was read.
"""
from __future__ import annotations

import argparse
import collections
import csv
import datetime as dt
import json
import pathlib
import re
import sys
import unicodedata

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
    "usage_cache_write_1h": "message.usage.cache_creation.ephemeral_1h_input_tokens",
    "subtype": "subtype",
    "compact_subtype": "compact_boundary",
    "compact_size": "compactMetadata.preTokens",
    "effort": "effort",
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
        self.records: list[dict] = []   # one per call, in log order: model, vals, w1h, effort
        self.results: list[tuple] = []  # (tool, estimated tokens)
        self.compactions: list[tuple] = []  # (model in use, size before)


def plain(text: str) -> str:
    """Names from a log go to the screen without control codes and invisible characters."""
    return "".join(c for c in text if unicodedata.category(c) not in ("Cc", "Cf"))


def result_tokens(content) -> int:
    if isinstance(content, str):
        return len(content) // 4
    if isinstance(content, list):
        return sum(len(b["text"]) for b in content if isinstance(b, dict) and isinstance(b.get("text"), str)) // 4
    return 0


def bucket(day: str, by: str) -> str:
    """The part of a run's key that splits it, so a run over two days or two weeks is not counted whole in one."""
    if not by:
        return ""
    try:
        y, w, _ = dt.date.fromisoformat(day).isocalendar()
    except ValueError:
        return "@no date"
    return f"@{day}" if by == "day" else f"@{y}-W{w:02d}"


def load(args, fm, by="") -> tuple[dict[str, Run], collections.Counter, collections.Counter]:
    scopes = [pathlib.PurePath(s) for s in args.scope]
    tag_re = re.compile(args.tag_regex)
    suite_re = re.compile(args.suite_pattern) if args.suite_pattern else None
    launch_tools = {t.strip() for t in args.launch_tools.split(",")}
    read_tools = {t.strip() for t in args.read_tools.split(",")}
    runs: dict[str, Run] = {}
    launches, stats = collections.Counter(), collections.Counter()
    pending: dict[str, str] = {}   # launch tool_use id -> tag
    links: dict[str, str] = {}     # agent run key -> tag
    owner: dict[str, pathlib.Path] = {}  # call id -> the file that holds it first; a resumed session copies old lines
    # a file last written the day before the period cannot hold a call from it, unless the period lies in the future (test logs)
    today = dt.date.today().isoformat()
    start = (dt.datetime.fromisoformat(args.since) - dt.timedelta(days=1)).timestamp() if args.since and args.since <= today else None
    for path in sorted(pathlib.Path(args.transcripts).expanduser().rglob("*.jsonl")):
        if start and path.stat().st_mtime < start:
            stats["older"] += 1
            continue
        stats["files"] += 1
        started_inside = None
        calls_here: dict[str, dict] = {}
        tools: dict[str, str] = {}
        model_now = "unknown"
        with open(path, encoding="utf-8", errors="replace") as fh:
            for lineno, raw in enumerate(fh, 1):
                try:
                    ev = json.loads(raw)
                except ValueError:
                    stats["bad_lines"] += bool(raw.strip())
                    continue
                if not isinstance(ev, dict):
                    continue
                cwd = get(ev, fm["cwd"])
                if cwd is None:
                    continue
                inside = args.all_projects or in_scope(cwd, scopes)
                if started_inside is None:
                    started_inside = inside
                    stats["in_scope" if inside else "out_of_scope"] += 1
                if not started_inside:
                    break  # the session started outside: skip the whole file after reading only this field
                if not inside:
                    stats["lines_in_another_folder"] += 1  # still this session's work, so it is counted and said
                ts = str(get(ev, fm["timestamp"]) or "")[:10]
                if args.since and ts < args.since or args.until and ts > args.until:
                    continue
                session = str(get(ev, fm["session"]) or path.stem)
                agent = get(ev, fm["agent"])
                sub = bool(get(ev, fm["sidechain"])) or bool(agent)
                key = str(agent) if agent else session
                assistant = get(ev, fm["type"]) == fm["assistant_type"]
                mid = str(get(ev, fm["message_id"]) or f"{path}:{lineno}")  # no id: each line is its own call
                if assistant and owner.setdefault(mid, path) != path:
                    stats["copied_calls"] += 1
                    continue
                run = runs.setdefault(key + bucket(ts, by), Run(key, session, sub))
                if ts:
                    run.days.add(ts)
                if get(ev, fm["subtype"]) == fm["compact_subtype"]:
                    run.compactions.append((model_now, int(get(ev, fm["compact_size"]) or 0)))
                result_agent = get(ev, fm["launch_result_agent"])
                content = get(ev, fm["content"])
                blocks = [x for x in content if isinstance(x, dict)] if isinstance(content, list) else []
                for b in blocks:
                    if b.get("type") == "tool_result":
                        if result_agent and b.get("tool_use_id") in pending:
                            links[str(result_agent)] = pending[b["tool_use_id"]]
                        run.results.append((tools.get(str(b.get("tool_use_id")), "unknown tool"), result_tokens(b.get("content"))))
                if not assistant:
                    continue
                for b in blocks:
                    if b.get("type") != "tool_use":
                        continue
                    name, inp = b.get("name"), b.get("input") if isinstance(b.get("input"), dict) else {}
                    tools[str(b.get("id"))] = re.sub(r"[^A-Za-z0-9_.-]", "?", str(name))[:48]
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
                vals = [int(get(ev, fm[k]) or 0) for k in ("usage_input", "usage_cache_write", "usage_cache_read",
                                                            "usage_output")]
                if not any(vals):
                    continue
                model_now = str(get(ev, fm["model"]) or "unknown")
                rec = {"id": mid, "at": str(get(ev, fm["timestamp"]) or "")[:16], "model": model_now, "vals": vals, "w1h": int(get(ev, fm["usage_cache_write_1h"]) or 0),
                       "effort": str(get(ev, fm["effort"]) or "")}
                if mid in calls_here:
                    calls_here[mid].update(rec)  # one call written as several lines: the last line has the full count
                else:
                    calls_here[mid] = rec
                    run.records.append(rec)
    for r in runs.values():
        for rec in r.records:
            r.calls.add(rec["id"])
            for t, v in zip(TYPES, rec["vals"]):
                r.tokens[t] += v
                r.by_model[rec["model"]][t] += v
            r.peak = max(r.peak, sum(rec["vals"][:3]))
        if r.key in links:
            r.tag = links[r.key]
    return runs, launches, stats


HERE = pathlib.Path(__file__).resolve().parent
PRICE_KEYS = ("input", "cache_write", "cache_read", "output")


def load_prices(path) -> dict:
    data = json.loads(pathlib.Path(path).read_text(encoding="utf-8-sig"))
    models = data.get("models") if isinstance(data, dict) else None
    if not isinstance(models, dict) or not models:
        raise ValueError('it has no "models"')
    for name, row in models.items():
        for k in PRICE_KEYS:
            if not isinstance(row, dict) or isinstance(row.get(k), bool) or not isinstance(row.get(k), (int, float)):
                raise ValueError(f"no number for {name}: {k}. Each model needs {', '.join(PRICE_KEYS)}")
    return data


def list_prices() -> dict:
    return json.loads((HERE / "prices.json").read_text(encoding="utf-8"))["models"]


def model_key(name: str) -> str:
    m = re.search(r"(fable|mythos|opus|sonnet|haiku)-(\d{1,2})(?:-(\d{1,2}))?(?!\d)", name.lower())
    return f"{m[1]}-{m[2]}" + (f".{m[3]}" if m[3] else "") if m else name


def weigh(rec, prices) -> list[float] | None:
    """One call in list dollars per kind: fresh input, cache write, cache read, output. None: no price for the model."""
    row = prices.get(model_key(rec["model"]))
    if not row:
        return None
    new, write, read, out = rec["vals"]
    if "over_100k" in row and new + write + read > 100_000:
        row = row["over_100k"]
    w1h = min(write, rec["w1h"])
    return [x / 1e6 for x in (new * row["input"], (write - w1h) * row["write_5m"] + w1h * row["write_1h"],
                              read * row["read"], out * row["output"])]


def why(runs, args) -> list[list[str]]:
    """Eight splits. Shares are shares of cost: each kind of token weighed by its list price, never raw sums."""
    prices = list_prices()
    cost, unpriced, kinds = {}, collections.Counter(), [0.0] * 4
    for r in runs:
        cost[id(r)] = 0.0
        for rec in r.records:
            w = weigh(rec, prices)
            if w is None:
                unpriced[rec["model"]] += 1
                continue
            cost[id(r)] += sum(w)
            kinds = [a + b for a, b in zip(kinds, w)]
    total = sum(cost.values())
    recs = [x for r in runs for x in r.records]
    rows = []

    def line(name, value, limit, over, fix):
        mark = "LOOK" if over else "ok" if over is not None else "not measured"
        rows.append([f"[{mark}] {name}: {value}", f"threshold {limit}"] + ([f"do: {fix}"] if over else []))

    def share(x):
        return f"{x / total:.0%} of cost" if total else "no price"

    helpers = sum(cost[id(r)] for r in runs if r.sub)
    line("helpers against the main session", share(helpers), "50%", helpers > 0.5 * total if total else None,
         "one narrow question per helper, a smaller model for the ones that only read")
    per = collections.Counter()
    for r in runs:
        per[r.session] += cost[id(r)]
    top = per.most_common(max(1, len(per) // 10))
    big = sum(v for _, v in top)
    line("heaviest tenth of the sessions", f"{share(big)} in {len(top)} of {len(per)} (" + ", ".join(k[:8] for k, _ in top[:3]) + ")",
         "50%, from 10 sessions", big > 0.5 * total if total and len(per) >= 10 else None, "run this script with: run <session id>, then split that kind of work")
    line("cache writes", share(kinds[1]), "40%", kinds[1] > 0.4 * total if total else None,
         "look for a break, a model switch or many short sessions with a large start; clear or hand over before a break")
    starts = sorted(sum(r.records[0]["vals"][:3]) for r in runs if r.records and not r.sub)
    mid = starts[len(starts) // 2] if starts else 0
    line("starting load of a session (median)", f"{mid:,} tokens" if starts else "no main session", "30,000",
         mid > 30_000 if starts else None, "list what loads before you type with /context, then move or switch off the largest")
    above = sum(1 for x in recs if sum(x["vals"][:3]) > args.warn_line)
    line(f"calls above {args.warn_line:,} tokens of context", f"{above / len(recs):.0%} of {len(recs)} calls", "10%", above > 0.1 * len(recs),
         "save state in a file at that line, clear and go on from the file")
    tools = collections.defaultdict(list)
    for r in runs:
        for tool, n in r.results:
            tools[tool].append(n)
    worst = sorted(((max(v), sum(1 for n in v if n > 10_000), k) for k, v in tools.items()), reverse=True)[:3]
    line("largest tool results", ", ".join(f"{k} {m:,} tokens, {c} over 10,000" for m, c, k in worst) or "none seen", "10,000 tokens each",
         bool(worst and worst[0][1]) if worst else None, "ask for the last 100 lines, a filter or a count")
    count = collections.Counter(p for r in runs for p in r.reads)
    many = [(n, re.split(r"[\\/]", p)[-1]) for p, n in count.most_common() if n >= args.min_runs]
    line(f"files read by {args.min_runs} or more runs", ", ".join(f"{f} {n} runs" for n, f in many[:3]) or "none", "none", bool(many),
         "one page of facts with line numbers, or tell the agent which part to open")
    effort = [x["effort"] for x in recs if x["effort"]]
    high = sum(1 for e in effort if e in ("max", "xhigh"))
    line("calls at the top effort levels", f"{high / len(effort):.0%}" if effort else "not in these logs", "30%",
         high > 0.3 * len(effort) if effort else None, "a lower effort for simple work; try 10 tasks on both first")
    sizes = collections.defaultdict(list)
    for r in runs:
        for model, size in r.compactions:
            sizes[model].append(size)
    for model, v in sorted(sizes.items()):
        rows.append([f"[info] compactions on {model}: {len(v)}", f"largest context before one {max(v):,}"])
    if unpriced:
        rows.append(["[note] no price, left out of every share: " + ", ".join(f"{m} ({n} calls)" for m, n in unpriced.items())])
    return rows


KINDS = ("fresh_input", "cache_write", "cache_read", "output")
CAUSES = {
    "sessions": ("more or fewer runs (sessions and helpers)", "ask which runs could have been merged or skipped"),
    "calls": ("calls per run", "one job per session; a list of ten small fixes in one message costs one start and few calls"),
    "cache_read": ("context sent again with every call", "save state in a file, clear and go on from the file"),
    "cache_write": ("text written to the cache", "clear before a break, shorter start, the last 100 lines and not the whole output"),
    "fresh_input": ("new input outside the cache", "look for a tool that switches the cache off or changes the start of the prompt"),
    "output": ("length of the answers", "ask for the change only, a lower effort for simple steps"),
    "price": ("dearer or cheaper models and cache time", "check which model the new runs start with"),
}


def add_up(runs, prices):
    """One period: cost and tokens per kind, calls, runs, calls without a price."""
    s = {"cost": [0.0] * 4, "tok": [0] * 4, "calls": 0, "runs": set(), "days": set(), "unpriced": collections.Counter(),
         "per": collections.Counter(), "peak": {}, "models": collections.Counter()}
    for r in runs:
        for rec in r.records:
            w = weigh(rec, prices)
            if w is None:
                s["unpriced"][rec["model"]] += 1
                continue
            s["cost"] = [a + b for a, b in zip(s["cost"], w)]
            s["tok"] = [a + b for a, b in zip(s["tok"], rec["vals"])]
            s["calls"] += 1
            s["runs"].add(r.key)
            s["days"] |= r.days
            s["per"][r.session] += sum(w)
            s["models"][model_key(rec["model"])] += sum(w)
            s["peak"][r.session] = max(s["peak"].get(r.session, 0), sum(rec["vals"][:3]))
    return s


def split_change(a, b) -> dict[str, float]:
    """The change in cost from a to b, booked to causes. Exact: the parts add up to the change.

    Order: number of runs, calls per run, tokens per call of each kind (all at the first period's price), then price."""
    n1, n2, r1, r2 = a["calls"], b["calls"], len(a["runs"]), len(b["runs"])
    per_call = sum(a["cost"]) / n1
    out = {"sessions": (r2 - r1) * (n1 / r1) * per_call, "calls": (n2 - r2 * n1 / r1) * per_call, "price": 0.0}
    for k, name in enumerate(KINDS):
        p2 = b["cost"][k] / b["tok"][k] if b["tok"][k] else 0.0
        p1 = a["cost"][k] / a["tok"][k] if a["tok"][k] else p2
        out[name] = (b["tok"][k] - n2 * a["tok"][k] / n1) * p1
        out["price"] += b["tok"][k] * (p2 - p1)
    return out


def compare(runs, a, first, middle, last):
    """Lines for the screen and the row for --save. Needs runs split by day."""
    prices = list_prices()
    old = add_up([r for r in runs if min(r.days, default="") < middle], prices)
    new = add_up([r for r in runs if min(r.days, default="") >= middle], prices)
    before = (dt.date.fromisoformat(middle) - dt.timedelta(days=1)).isoformat()
    if not old["calls"] or not new["calls"]:
        empty = f"{first} to {before}" if not old["calls"] else f"{middle} to {last}"
        return None, None, f"nothing to compare: no priced call from {empty}. Try other --days, or: why"
    c1, c2 = sum(old["cost"]), sum(new["cost"])
    diff = c2 - c1
    parts = split_change(old, new)
    order = sorted(parts, key=lambda k: -parts[k] if diff > 0 else parts[k])
    same = abs(diff) < 0.1 * c1
    head = "ABOUT THE SAME" if same else "COST MORE" if diff > 0 else "COST LESS"
    lines = [f"{head}: about ${c2:,.2f} against ${c1:,.2f} ({diff / c1:+.0%}), worth at list price, not a bill",
             f"  {middle} to {last}: {new['calls']} calls in {len(new['runs'])} runs on {len(new['days'])} days",
             f"  {first} to {before}: {old['calls']} calls in {len(old['runs'])} runs on {len(old['days'])} days", "",
             f"WHERE THE DIFFERENCE OF {'-' if diff < 0 else '+'}${abs(diff):,.2f} COMES FROM"]
    for k in sorted(parts, key=lambda k: -abs(parts[k])):
        if abs(parts[k]) >= 0.005:
            amount = f"{'-' if parts[k] < 0 else '+'}${abs(parts[k]):,.2f}"
            lines.append(f"  {amount:>10}  {CAUSES[k][0]}")
    ctx = [sum(s["tok"][:3]) / s["calls"] for s in (old, new)]
    lines += [f"  an average call carried {ctx[1]:,.0f} tokens, before {ctx[0]:,.0f}", "", "DEAREST SESSIONS NOW"]
    for k, v in new["per"].most_common(3):
        lines.append(f"  {re.sub(r'[^A-Za-z0-9_.-]', '?', k)[:36]}: ${v:,.2f}, {v / c2:.0%} of the period, up to {new['peak'][k]:,} tokens")
    best, v = new["per"].most_common(1)[0]
    if not same and diff > 0 and v > 0.5 * diff:
        rest = c2 - v
        lines.append(f"  without {re.sub(r'[^A-Za-z0-9_.-]', '?', best)[:36]} this period is ${rest:,.2f} ({(rest - c1) / c1:+.0%}). One session, not a habit: look at that one")
    lines.append("")
    lines.append("CHANGE: none needed for the total. Look again next period" if same or diff < 0 else f"CHANGE: {CAUSES[order[0]][1]}")
    thin = [f"{n} has {s['calls']} calls on {len(s['days'])} days" for n, s in (("the first period", old), ("the last period", new)) if s["calls"] < 30 or len(s["days"]) < 3]
    if thin:
        lines.append("THIN: " + " and ".join(thin) + ". Too little to call it a trend")
    gone = old["unpriced"] + new["unpriced"]
    if gone:
        lines.append("NOT IN THESE SUMS, no price: " + ", ".join(f"{m} ({n} calls)" for m, n in gone.items()))
    row = [middle, last, f"{c2:.2f}", str(new["calls"]), str(len(new["runs"])), f"{ctx[1]:.0f}", f"{diff / c1:+.0%}", "about the same" if same else CAUSES[order[0]][0]]
    return lines, row, ""


def take_apart(runs, session, prices, warn):
    """One session with its helpers in slots of ten minutes: ({slot: cost, calls, context, kinds}, cost after the main session's context
    passed `warn`, that moment or "")."""
    slots, late, passed = {}, 0.0, ""
    recs = sorted(((rec.get("at", ""), r.sub, rec) for r in runs if r.session == session for rec in r.records), key=lambda x: x[0])
    for at, sub, rec in recs:
        w = weigh(rec, prices)
        if w is None:
            continue
        size = sum(rec["vals"][:3])
        if size > warn and not sub and not passed:
            passed = at
        s = slots.setdefault(at[:15], {"cost": 0.0, "calls": 0, "context": 0, "kinds": [0.0] * 4})
        s["cost"], s["calls"], s["context"] = s["cost"] + sum(w), s["calls"] + 1, max(s["context"], size)
        s["kinds"] = [a + b for a, b in zip(s["kinds"], w)]
        late += sum(w) if passed else 0
    return slots, late, passed


def report(runs, a, lines, middle):
    """compare in short, then the dearest session of the last period by time, then one change."""
    prices = list_prices()
    now = [r for r in runs if min(r.days, default="") >= middle]
    best, cost = add_up(now, prices)["per"].most_common(1)[0]
    slots, late, passed = take_apart(now, best, prices, a.warn_line)
    at = next(i for i, x in enumerate(lines) if x.startswith("WHERE"))
    causes = [x for x in lines[at + 1:at + 4] if x.startswith("  ") and "$" in x]
    name = re.sub(r"[^A-Za-z0-9_.-]", "?", best)[:36]
    clock = lambda t: t.replace("T", " ")
    out = [lines[0], "", lines[at]] + causes + ["", f"THE DEAREST SESSION, {name}: ${cost:,.2f} in {sum(s['calls'] for s in slots.values())} calls, helpers included. Its dearest ten minutes (UTC):"]
    for slot in sorted(sorted(slots, key=lambda k: -slots[k]["cost"])[:3]):
        s = slots[slot]
        most = CAUSES[KINDS[s["kinds"].index(max(s["kinds"]))]][0]
        out.append(f"  {clock(slot)}0  ${s['cost']:,.2f} in {s['calls']} calls, up to {s['context']:,} tokens of context, most of it {most}")
    if passed:
        out.append(f"  its context passed {a.warn_line:,} tokens at {clock(passed)}. {late / cost:.0%} of its cost came after that")
    kinds = [sum(s["kinds"][k] for s in slots.values()) for k in range(4)]
    alone = any("One session, not a habit" in x for x in lines)
    change = next(x for x in lines if x.startswith("CHANGE"))
    out += ["", f"CHANGE: {CAUSES[KINDS[kinds.index(max(kinds))]][1]} (it was one session, so change how that kind of work runs)" if alone else change]
    return out + [x for x in lines if x.startswith(("THIN", "NOT IN"))]


SAVE_HEAD = ["from", "to", "list_dollars", "calls", "runs", "tokens_per_call", "change", "biggest_cause"]


def save_row(path, row) -> str:
    """Add one line for the period. A period that is there stays as it is. Another file is refused."""
    p = pathlib.Path(path)
    lines = []
    if p.exists() and p.stat().st_size:
        with open(p, newline="", encoding="utf-8-sig") as fh:
            lines = list(csv.reader(fh))
        if lines[0] != SAVE_HEAD:
            raise ValueError(f"{p.name} is not a file of this script. Nothing was written")
        if any(x[:2] == row[:2] for x in lines):
            return f"{p.name} has this period already. Nothing was written"
    with open(p, "a", newline="", encoding="utf-8") as fh:
        csv.writer(fh).writerows(([] if lines else [SAVE_HEAD]) + [row])
    return f"saved to {p.name}: {len(lines) or 1} period(s)"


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
                per[t] += c[t] * float(p[k]) / 1_000_000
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
    ap.add_argument("mode", choices=["report", "compare", "why", "daily", "weekly", "carried", "run"])
    ap.add_argument("run_id", nargs="?", help="for mode run: a run id, session id or tag")
    ap.add_argument("--transcripts", default="~/.claude/projects",
                    help="folder of .jsonl transcripts (searched recursively; default: Claude Code's folder)")
    ap.add_argument("--scope", action="append", help="project folder in scope (repeatable; default: the folder you are in)")
    ap.add_argument("--all-projects", action="store_true", help="count every project in the transcripts folder")
    ap.add_argument("--warn-line", type=int, default=200_000, help="why, report: context size above which a call is counted as heavy")
    ap.add_argument("--days", type=int, default=7, help="report, compare: days in each of the two periods (default 7)")
    ap.add_argument("--save", help="compare: add one line for this period to a CSV")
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
    if a.mode in ("report", "compare") and (a.days < 1 or a.since):
        print(f"{a.mode} takes --days (1 or more) and --until, not --since", file=sys.stderr)
        return 2
    if a.save and a.mode != "compare":
        print("--save works with compare", file=sys.stderr)
        return 2
    if a.mode == "run" and not a.run_id:
        print("mode run needs a run id, session id or tag", file=sys.stderr)
        return 2
    for day in (a.since, a.until):
        try:
            fine = not day or bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}", day) and dt.date.fromisoformat(day))
        except ValueError:
            fine = False
        if not fine:
            print(f"{day} is not a date like 2026-12-31", file=sys.stderr)
            return 2
    if not pathlib.Path(a.transcripts).expanduser().is_dir():
        print(f"no such folder: {a.transcripts}", file=sys.stderr)
        return 2
    a.scope = a.scope or [str(pathlib.Path.cwd())]
    fm = dict(FIELD_MAP)
    try:
        if a.field_map:
            fm.update(json.loads(pathlib.Path(a.field_map).read_text(encoding="utf-8")))
        prices = load_prices(a.prices) if a.prices else None
    except (OSError, ValueError) as e:
        print(f"price table or field map: {e}", file=sys.stderr)
        return 2
    if a.mode in ("report", "compare"):  # full days only: today is not over, so the last day is yesterday (days are UTC, as in the logs)
        end = dt.date.fromisoformat(a.until) if a.until else dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=1)
        a.until, middle = end.isoformat(), (end - dt.timedelta(days=a.days - 1)).isoformat()
        a.since = (end - dt.timedelta(days=2 * a.days - 1)).isoformat()
    runs, launches, stats = load(a, fm, by={"daily": "day", "weekly": "week", "compare": "day", "report": "day"}.get(a.mode, ""))
    read = (f"read: {stats['files']} files, {stats['in_scope']} in scope, {stats['out_of_scope']} from another folder"
            + (f", {stats['lines_in_another_folder']} lines run in another folder and counted" if stats["lines_in_another_folder"] else "")
            + (f", {stats['copied_calls']} copied lines left out" if stats["copied_calls"] else "")
            + (f", {stats['older']} older files not opened" if stats["older"] else "")
            + (f", {stats['bad_lines']} lines not readable" if stats["bad_lines"] else ""))
    if not any(r.records for r in runs.values()):
        print(f"no data: {stats['files']} files read, {stats['in_scope']} in scope\n"
              + ("No model call between the dates given" if stats["in_scope"] and (a.since or a.until) else "No model call in them"
                 if stats["in_scope"] else "Try --scope <folder> or --all-projects"), file=sys.stderr)
        return 2
    out: dict = {"mode": a.mode, "read": read, "rows": []}
    all_runs = list(runs.values())
    undated = sum(len(r.calls) for r in all_runs if not r.days)
    if a.mode in ("report", "compare"):
        lines, row, problem = compare(all_runs, a, a.since, middle, a.until)
        if problem:
            print(f"{problem}\n{read}", file=sys.stderr)
            return 2
        if a.mode == "report":
            page = report(all_runs, a, lines, middle)
            print(json.dumps({"mode": "report", "read": read, "rows": [x for x in page if x]}, indent=2) if a.json else "\n".join(plain(x) for x in page + [read]))
            return 0
        try:
            saved = save_row(a.save, row) if a.save else ""
        except (OSError, ValueError, csv.Error) as e:
            print(f"--save: {e}", file=sys.stderr)
            return 2
        if a.json:
            print(json.dumps({"mode": "compare", "read": read, "rows": [dict(zip(SAVE_HEAD, row))]}, indent=2))
        else:
            print("\n".join(plain(x) for x in lines + [read]))
        if saved:
            print(saved, file=sys.stderr)
        return 0
    if a.mode == "why":
        out["rows"] = why(all_runs, a)
    elif a.mode == "daily":
        days = sorted({d for r in all_runs for d in r.days})
        for d in days:
            rs = [r for r in all_runs if d in r.days]
            out["rows"].append([f"day={d}"] + totals(rs) + team_columns(rs, a) + cost_columns(rs, prices))
    elif a.mode == "weekly":
        weeks = collections.defaultdict(list)
        for r in all_runs:
            for d in sorted(r.days)[:1]:  # a run is already split by week, so its first day names the week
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
        if not rs:
            print(f"no run, session or tag called {a.run_id}. {read}, {len(all_runs)} runs", file=sys.stderr)
            return 1
        out["rows"].append([f"match={a.run_id}"] + totals(rs) + team_columns(rs, a) + cost_columns(rs, prices))
    if a.json:
        print(json.dumps(out, indent=2))
    else:
        for row in out["rows"]:
            print(("\n    " if a.mode == "why" else "  ").join(plain(x) for x in row))
        if not out["rows"]:
            print(f"no data: no file was read by {a.min_runs} or more of {len(all_runs)} runs" if a.mode == "carried" else "no data")
        if a.mode in ("daily", "weekly") and undated:
            print(f"left out: {undated} calls without a date")
        if a.mode == "why":
            print(read)
        elif any(stats[k] for k in ("out_of_scope", "lines_in_another_folder", "copied_calls", "bad_lines")):
            print(read, file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
