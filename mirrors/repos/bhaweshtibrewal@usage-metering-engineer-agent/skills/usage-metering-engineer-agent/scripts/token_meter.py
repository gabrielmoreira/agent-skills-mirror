#!/usr/bin/env python3
"""Usage Metering Engineer Agent: read-only counts from coding agent session logs (JSON Lines transcripts).

It prints counts, sanitised run ids, task tags, model families and dates. It never prints message text, tool
inputs or tool results, because transcripts can hold keys and private data. It never changes a transcript.
It writes nothing except an optional CSV ledger, which needs --ledger.

Modes:
  timeline [run]   one run minute by minute: its five dearest calls, what came before each and where a fresh start would have paid.
           Without a name it takes the dearest run of the period. The first letters of an id are enough
  why      the dearest runs taken apart: every dollar of a run booked to one of five causes, with one change each
  runs     one row per transcript file: calls, peak context, the four token types, summed context
  daily    one row per day; a call lands on the day its timestamp falls in
  tags     one row per task tag (plus "untagged"), and how many agent launches carried a tag
Options:
  --root DIR         where transcripts live (env TOKEN_METER_ROOT, default ~/.claude/projects)
  --since / --until  YYYY-MM-DD, inclusive, in the --utc-offset zone
  --utc-offset       +HH:MM or -HH:MM for day cuts (default +00:00)
  --warn-peak N      mark runs whose peak context is at or above N tokens (default 150000; tune it)
  --json             machine-readable output instead of a table
  --top N            why: how many runs to take apart (default 5)
  --ledger FILE      add rows to a CSV ledger; a row already there (same period, kind, key) is updated, never doubled
  --prices FILE      price sheet; why uses the dated prices.json beside this script when you give none

Counting rules:
  one call = one model request; lines that repeat a request id (one per content block) count once, with the last usage
  a request that sits in two files (a resumed session copies old lines) counts once, in the first file
  context of a call = new input plus cache-write input plus cache-read input; peak_ctx = the biggest call of a run
  ctx_sum = every call context of a run added up; a size signal, not a bill
  a launch description that begins with [task:<id>] gives the run its task tag
timeline: a fresh start is priced as the run's own first call plus a state file of 5,000 tokens. The tokens saved are the ones read
or cached again after that point. What the new session would have to look up again is not in the sum.
Limits: tool output is estimated at 4 characters per token, pictures are not counted. It cannot tell whether a run was
needed. Exit codes: 0 printed, 2 nothing was read or an option is wrong.
Standard library only. Python 3.9 or newer.
"""
import argparse
import csv
import json
import os
import re
import sys
from collections import defaultdict
from datetime import timezone, timedelta, datetime
from pathlib import Path

TAG_RE = re.compile(r"\A\s*\[task:([\w.\-]{1,64})\]", re.ASCII)
LEDGER_HEAD = ["period", "view", "key", "runs", "calls", "peak_ctx", "input_new", "cache_write", "cache_read", "output", "ctx_sum"]
LAUNCH_TOOLS = {"Agent", "Task"}


def safe_id(value, limit=48):
    """Keep a strict id charset. Every other character turns into '?' so no prose can leak."""
    if not isinstance(value, str) or not value:
        return "?"
    return "".join(ch if ch.isascii() and (ch.isalnum() or ch in "._-") else "?" for ch in value[:limit])


def tag_of(text):
    m = TAG_RE.match(text) if isinstance(text, str) else None
    return None if m is None else m[1]


def parse_offset(text):
    m = re.fullmatch(r"([+-])(\d{2}):(\d{2})", text or "")
    if not m:
        raise ValueError("--utc-offset must look like +05:00 or -03:30")
    sign = 1 if m.group(1) == "+" else -1
    return timezone(sign * timedelta(hours=int(m.group(2)), minutes=int(m.group(3))))


def parse_ts(value):
    if not isinstance(value, str):
        return None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def family(model):
    model = (model or "").lower()
    for word in ("haiku", "sonnet", "opus", "fable"):
        if word in model:
            return word
    return "other" if model else "?"


def model_key(model):
    """claude-opus-5-6-20261001 -> opus-5.6"""
    m = re.search(r"(fable|mythos|opus|sonnet|haiku)-(\d{1,2})(?:-(\d{1,2}))?(?!\d)", (model or "").lower())
    return f"{m[1]}-{m[2]}" + (f".{m[3]}" if m[3] else "") if m else safe_id(model)


def count(v):
    return int(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0 else 0


def result_tokens(content):
    if isinstance(content, str):
        return len(content) // 4
    if isinstance(content, list):
        return sum(len(b["text"]) for b in content if isinstance(b, dict) and isinstance(b.get("text"), str)) // 4
    return 0


def usage_parts(usage):
    """A usage block -> list of (new input, cache write, cache read, output, part of the write kept for 1 hour) tuples. Iterations count separately."""
    items = usage.get("iterations")
    if isinstance(items, list) and items:
        src = [x for x in items if isinstance(x, dict)]
    else:
        src = [usage]
    out = []
    for x in src:
        if x.get("type") not in (None, "message"):
            continue
        split = x.get("cache_creation") if isinstance(x.get("cache_creation"), dict) else {}
        four = [count(x.get(k)) for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")]
        out.append((*four, min(four[1], count(split.get("ephemeral_1h_input_tokens")))))
    return out


def read_run(path, owner=None):
    """One transcript -> dict with calls and launch tags. Reads text fields only to find tags, never keeps them."""
    run = {"id": safe_id(path.stem), "calls": [], "launches": [], "tag": None, "skipped": 0, "copied": 0,
           "results": [], "compactions": [], "reads": {}}
    owner = {} if owner is None else owner   # request id -> the file that holds it first, shared by all files
    groups, order, tools = {}, [], {}        # request id -> its calls, replaced when a later line says more
    names, waiting = {}, []                  # tool id -> file name it worked on; results since the last call
    meta = path.with_suffix(".meta.json")
    if meta.exists():
        try:
            run["tag"] = tag_of(json.loads(meta.read_text(encoding="utf-8")).get("description"))
        except (ValueError, OSError, AttributeError):
            pass
    with open(path, encoding="utf-8", errors="replace") as fh:
        for line in fh:
            if not line.strip():
                continue
            try:
                d = json.loads(line)
            except ValueError:
                run["skipped"] += 1
                continue
            if isinstance(d, dict) and d.get("subtype") == "compact_boundary":
                info = d.get("compactMetadata") if isinstance(d.get("compactMetadata"), dict) else {}
                run["compactions"].append((len(order), count(info.get("preTokens"))))
                continue
            msg = d.get("message") if isinstance(d, dict) else None
            if not isinstance(msg, dict):
                run["skipped"] += 1
                continue
            key = msg.get("id") if not d.get("requestId") else d["requestId"]
            usage = msg.get("usage")
            if key and isinstance(usage, dict) and owner.setdefault(key, path) != path:
                run["copied"] += 1
                continue
            content = msg.get("content")
            for block in content if isinstance(content, list) else ():
                if not isinstance(block, dict):
                    continue
                if block.get("type") == "tool_result":
                    size = result_tokens(block.get("content"))
                    run["results"].append((tools.get(block.get("tool_use_id"), "unknown"), size))
                    waiting.append((size, tools.get(block.get("tool_use_id"), "unknown"), names.get(block.get("tool_use_id"), "")))
                if block.get("type") != "tool_use":
                    continue
                inp = block.get("input") if isinstance(block.get("input"), dict) else {}
                tools[block.get("id")] = safe_id(block.get("name"))
                if isinstance(inp.get("file_path"), str):
                    names[block.get("id")] = safe_id(re.split(r"[\\/]", inp["file_path"])[-1])
                if block.get("name") in LAUNCH_TOOLS:
                    run["launches"].append(tag_of(inp.get("description")))
                if block.get("name") == "Read" and isinstance(inp.get("file_path"), str):
                    run["reads"][inp["file_path"]] = run["reads"].get(inp["file_path"], 0) + 1
            if not isinstance(usage, dict):
                continue
            ts = parse_ts(d.get("timestamp"))
            calls = [{"ts": ts, "new": new, "cwrite": cwrite, "cread": cread, "out": out, "w1h": w1h, "ctx": new + cwrite + cread,
                      "model": family(msg.get("model")), "exact": model_key(msg.get("model"))}
                     for new, cwrite, cread, out, w1h in usage_parts(usage)]
            if key and key in groups:
                for c in calls:
                    c["ts"] = groups[key][0]["ts"] if groups[key] else ts
                    c["fed"] = groups[key][0]["fed"] if groups[key] else []
                groups[key][:] = calls  # the last line of a request holds the full count
                continue
            for c in calls:
                c["fed"] = waiting
            waiting = []
            order.append(calls)
            if key:
                groups[key] = calls
    starts = [0]
    for calls in order:
        starts.append(starts[-1] + len(calls))
    run["compactions"] = [(starts[i], size) for i, size in run["compactions"]]
    run["calls"] = [c for calls in order for c in calls]
    return run


def find_runs(root):
    return sorted(p for p in Path(root).expanduser().rglob("*.jsonl") if p.is_file())


def in_window(call, tz, since, until):
    if call["ts"] is None:
        return since is None and until is None
    day = call["ts"].astimezone(tz).date()
    return (since is None or day >= since) and (until is None or day <= until)


PRICE_KEYS = ("input_new", "cache_write", "cache_read", "output")
NAMES = {"input_new": ("input_new", "input"), "cache_write": ("cache_write", "write_5m"), "cache_read": ("cache_read", "read"),
         "output": ("output",), "cache_write_1h": ("cache_write_1h", "write_1h")}
OWN_PRICES = Path(__file__).resolve().parent / "prices.json"


def price_row(name, row):
    if not isinstance(row, dict):
        raise ValueError(f"price sheet entry {name!r} must be an object")
    out = {}
    for want, names in NAMES.items():
        got = next((row[n] for n in names if n in row), None)
        if got is None and want == "cache_write_1h":
            got = row.get("cache_write", row.get("write_5m"))
        try:
            out[want] = float(got)
        except (TypeError, ValueError):
            raise ValueError(f"{name}: no price for {want}. Each entry needs {', '.join(PRICE_KEYS)}") from None
    if isinstance(row.get("over_100k"), dict):
        out["over_100k"] = price_row(name + " over_100k", row["over_100k"])
    return out


def load_prices(path):
    """A price sheet per million tokens: {model, family or "default": {input_new, cache_write, cache_read, output}}.

    The names input, write_5m, write_1h and read work too. So does a file with a "models" object (like prices.json)."""
    with open(path, encoding="utf-8-sig") as fh:
        data = json.load(fh)
    if isinstance(data, dict) and isinstance(data.get("models"), dict):
        data = data["models"]
    if not isinstance(data, dict) or not data:
        raise ValueError("price sheet must be a JSON object keyed by model or model family")
    return {str(name).lower(): price_row(str(name), row) for name, row in data.items()}


def price_calls(runs, sheet):
    """Add an estimated cost to each call. Returns the number of calls with no price for their model."""
    unpriced = 0
    for r in runs:
        for c in r["calls"]:
            row = sheet.get(c["exact"]) or sheet.get(c["model"]) or sheet.get("default")
            if row is None:
                unpriced += 1
                continue
            row = row["over_100k"] if c["ctx"] > 100_000 and "over_100k" in row else row
            c["row"] = row
            c["cost"] = (c["new"] * row["input_new"] + (c["cwrite"] - c["w1h"]) * row["cache_write"] + c["w1h"] * row["cache_write_1h"]
                         + c["cread"] * row["cache_read"] + c["out"] * row["output"]) / 1_000_000
    return unpriced


CHANGES = {
    "loading the start": "a shorter start: move instructions and tools that this work does not need, or give one larger job instead of many small ones",
    "adding new text": "less text in: the last 100 lines of a test run, a part of a file, a filter on a list",
    "reading it all again": "a checkpoint: save state in a file, clear and go on from the file",
    "paying twice for a cold cache": "clear before a break and choose model and effort at the start",
    "writing answers": "shorter answers and a lower effort level for simple steps",
}


def take_apart(run):
    """Book every dollar of a run to one of five causes. Returns (dollars per cause, times the cache was rebuilt)."""
    parts, rebuilt, prev = dict.fromkeys(CHANGES, 0.0), 0, None
    cuts = {i for i, _ in run["compactions"]}
    for i, c in enumerate(run["calls"]):
        row = c.get("row")
        if row is None:
            prev = c
            continue
        write = ((c["cwrite"] - c["w1h"]) * row["cache_write"] + c["w1h"] * row["cache_write_1h"] + c["new"] * row["input_new"]) / 1e6
        parts["reading it all again"] += c["cread"] * row["cache_read"] / 1e6
        parts["writing answers"] += c["out"] * row["output"] / 1e6
        fresh = c["cwrite"] + c["new"]
        lost = min(prev["ctx"], c["ctx"]) - c["cread"] if prev else 0
        if prev is None:
            parts["loading the start"] += write
        elif i not in cuts and lost >= 5000 and c["ctx"] >= 0.7 * prev["ctx"] and fresh:
            twice = write * min(1.0, lost / fresh)
            rebuilt += 1
            parts["paying twice for a cold cache"] += twice
            parts["adding new text"] += write - twice
        else:
            parts["adding new text"] += write
        prev = c
    return parts, rebuilt


def rows_why(runs, args):
    dear = sorted((r for r in runs if r["calls"]), key=lambda r: -sum(c.get("cost", 0.0) for c in r["calls"]))
    total = sum(c.get("cost", 0.0) for r in dear for c in r["calls"])
    rows = []
    for r in dear[:args.top]:
        t = tally(r["calls"])
        cost = sum(c.get("cost", 0.0) for c in r["calls"])
        if not cost:
            continue
        parts, rebuilt = take_apart(r)
        order = sorted(parts.items(), key=lambda x: -x[1])
        again = sorted(((n, safe_id(re.split(r"[\\/]", f)[-1])) for f, n in r["reads"].items() if n > 1), reverse=True)
        big = sorted(((n, tool) for tool, n in r["results"]), reverse=True)[:1]
        rows.append({"key": r["id"], "tag": r["tag"] or "untagged", "est_cost": round(cost, 4), "share": round(cost / total, 3),
                     "calls": t["calls"], "peak_ctx": t["peak_ctx"], "causes": {k: round(v / cost, 3) for k, v in order},
                     "cache_rebuilt": rebuilt, "compactions": [size for _, size in r["compactions"]],
                     "read_again": [{"file": f, "times": n} for n, f in again[:3]],
                     "largest_result": {"tool": big[0][1], "tokens": big[0][0]} if big else None, "change": CHANGES[order[0][0]]})
    return rows, total


def print_why(rows, total, runs, prices_from):
    print(f"{len(rows)} dearest of {len(runs)} runs, about ${sum(r['est_cost'] for r in rows):.2f} of ${total:.2f} at list price ({prices_from}). An estimate, not a bill")
    for n, r in enumerate(rows, 1):
        print(f"\n{n}. {r['key']} [{r['tag']}] about ${r['est_cost']:.2f}, {r['share']:.0%} of all | {r['calls']} calls, largest context {human(r['peak_ctx'])}")
        print("   paid for: " + ", ".join(f"{k} {v:.0%}" for k, v in r["causes"].items() if v >= 0.005))
        facts = []
        if r["cache_rebuilt"]:
            facts.append(f"cache rebuilt {r['cache_rebuilt']} times")
        if r["compactions"]:
            facts.append(f"{len(r['compactions'])} compactions, the largest at {human(max(r['compactions']))}")
        if r["read_again"]:
            facts.append("read more than once: " + ", ".join(f"{x['file']} {x['times']} times" for x in r["read_again"]))
        if r["largest_result"] and r["largest_result"]["tokens"] >= 2000:
            facts.append(f"largest tool result: {r['largest_result']['tool']} {human(r['largest_result']['tokens'])}")
        print("   seen: " + ("; ".join(facts) or "nothing unusual"))
        print("   change: " + r["change"])


HANDOVER = 5_000  # tokens of a state file that a fresh session reads first


def written_twice(prev, c):
    """Tokens of the session that were in the cache at the call before and had to be written again."""
    lost = min(prev["ctx"], c["ctx"]) - c["cread"] if prev else 0
    return lost if lost >= 5000 and c["ctx"] >= 0.7 * prev["ctx"] else 0


def best_cut(run):
    """(index of the call before which a fresh start pays most, dollars saved), or None when it is under 5% of the run."""
    calls = run["calls"]
    if len(calls) < 3:
        return None
    base, cuts, best = calls[0]["ctx"] + HANDOVER, sorted(i for i, _ in run["compactions"]), None
    for i in range(1, len(calls)):
        extra, row = calls[i - 1]["ctx"] - base, calls[i].get("row")
        if extra <= 0 or row is None:
            continue
        stop, saved = next((x for x in cuts if x > i), len(calls)), 0.0  # a compaction makes the session small by itself
        for n in range(i, stop):
            c = calls[n]
            if "row" not in c or n in cuts:
                continue
            write = c["row"]["cache_write_1h"] if c["w1h"] else c["row"]["cache_write"]
            saved += min(c["cread"], extra) * c["row"]["cache_read"] + min(written_twice(calls[n - 1], c), extra) * write
        saved = (saved - base * (row["cache_write_1h"] if calls[i]["w1h"] else row["cache_write"])) / 1e6
        if best is None or saved > best[1]:
            best = (i, saved)
    return best if best and best[1] >= 0.05 * sum(c.get("cost", 0.0) for c in calls) else None


def reason(prev, c, cut_before):
    """What made this call dear, in words, from counts only."""
    row = c["row"]
    write = ((c["cwrite"] - c["w1h"]) * row["cache_write"] + c["w1h"] * row["cache_write_1h"] + c["new"] * row["input_new"]) / 1e6
    read, out = c["cread"] * row["cache_read"] / 1e6, c["out"] * row["output"] / 1e6
    fed = max(c["fed"], default=(0, "", ""))
    source = f"{fed[1]}{' ' + fed[2] if fed[2] else ''} gave {human(fed[0])}" if fed[0] >= 1000 else ""
    if out >= max(write, read):
        return f"a long answer: {human(c['out'])} tokens written"
    if read > write:
        return f"{human(c['cread'])} tokens of session sent again" + (f", {source}" if source else "")
    if prev is None:
        return "the start: instructions, tools and the first question"
    if cut_before:
        return "the first call after a compaction"
    lost = written_twice(prev, c)
    if lost:
        gap = int((c["ts"] - prev["ts"]).total_seconds() // 60) if c["ts"] and prev["ts"] else 0
        cause = f"after a break of {gap} minutes" if gap >= 5 else "without a break: a changed model, effort, tool or start does this"
        return f"{human(lost)} tokens written to the cache a second time, {cause}"
    return source or f"{human(c['cwrite'] + c['new'])} tokens of new text"


def rows_timeline(run, tz):
    calls, cuts = run["calls"], {i for i, _ in run["compactions"]}
    total = sum(c.get("cost", 0.0) for c in calls)
    rows = []
    for i in sorted((i for i, c in enumerate(calls) if "row" in c), key=lambda i: -calls[i]["cost"])[:5]:
        c = calls[i]
        rows.append({"call": i + 1, "time": f"{c['ts'].astimezone(tz).day} {c['ts'].astimezone(tz):%b %H:%M}" if c["ts"] else "no time", "est_cost": round(c["cost"], 4),
                     "context": c["ctx"], "why": reason(calls[i - 1] if i else None, c, i in cuts)})
    cut = best_cut(run)
    return rows, total, cut


def print_timeline(run, rows, total, cut, tz, prices_from):
    calls = run["calls"]
    times = [c["ts"].astimezone(tz) for c in calls if c["ts"]]
    span = ""
    if times:
        a, b = min(times), max(times)
        span = f", {a.day} {a:%b %Y} from {a:%H:%M} to " + (f"{b:%H:%M}" if a.date() == b.date() else f"{b.day} {b:%b} {b:%H:%M}")
    print(f"{run['id']} [{run['tag'] or 'untagged'}] about ${total:.2f} at list price ({prices_from}), {len(calls)} calls{span}. An estimate, not a bill")
    size = max(1, -(-len(calls) // 5))
    parts = [sum(c.get("cost", 0.0) for c in calls[i:i + size]) for i in range(0, len(calls), size)]
    print("cost along the way, in equal parts of the calls: " + ", ".join(f"${x:.2f}" for x in parts))
    print("\nDEAREST CALLS")
    for r in rows:
        print(f"  call {r['call']:>4}  {r['time']:>12}  ${r['est_cost']:.2f}  context {human(r['context']):>7}  {r['why']}")
    part = sum(r["est_cost"] for r in rows) / total
    print(f"  together {part:.0%} of the run" + (". No single call did it: the length of the session did" if part < 0.15 and len(calls) >= 30 else ""))
    if cut:
        c = calls[cut[0]]
        when = c["ts"].astimezone(tz).strftime(" at %H:%M") if c["ts"] else ""
        print(f"\nWHERE A FRESH START PAID MOST: before call {cut[0] + 1}{when}, with {human(calls[cut[0] - 1]['ctx'])} tokens in the session. "
              f"State in a file, clear, go on: about ${cut[1]:.2f} less ({cut[1] / total:.0%})")
    else:
        print("\nWHERE A FRESH START PAID MOST: nowhere, it would have saved under 5%")


def tally(calls):
    t = {"calls": len(calls), "peak_ctx": 0, "input_new": 0, "cache_write": 0, "cache_read": 0, "output": 0, "ctx_sum": 0}
    if any("cost" in c for c in calls):
        t["est_cost"] = round(sum(c.get("cost", 0.0) for c in calls), 4)
    for c in calls:
        t["peak_ctx"] = max(t["peak_ctx"], c["ctx"])
        t["input_new"] += c["new"]
        t["cache_write"] += c["cwrite"]
        t["cache_read"] += c["cread"]
        t["output"] += c["out"]
        t["ctx_sum"] += c["ctx"]
    return t


def collect(args):
    tz = parse_offset(args.utc_offset)
    since = datetime.strptime(args.since, "%Y-%m-%d").date() if args.since else None
    until = datetime.strptime(args.until, "%Y-%m-%d").date() if args.until else None
    runs, owner = [], {}
    paths = find_runs(args.root)
    args.files, args.skipped_all, args.copied, args.older = 0, 0, 0, 0
    # a file last written before the period cannot hold a call from it, unless the period lies in the future (test logs)
    start = datetime.combine(since, datetime.min.time(), tz).timestamp() if since and since <= datetime.now(tz).date() else None
    for path in paths:
        if start and path.stat().st_mtime < start:
            args.older += 1
            continue
        args.files += 1
        run = read_run(path, owner)
        args.skipped_all += run["skipped"]
        args.copied += run["copied"]
        keep = [in_window(c, tz, since, until) for c in run["calls"]]
        run["compactions"] = [(sum(keep[:i]), size) for i, size in run["compactions"] if any(keep[i:]) or any(keep[:i])]
        run["calls"] = [c for c, k in zip(run["calls"], keep) if k]
        if run["calls"] or run["launches"]:
            runs.append(run)
    return runs, tz


def rows_runs(runs, args):
    rows = []
    for r in runs:
        if not r["calls"]:
            continue
        t = tally(r["calls"])
        models = sorted({c["model"] for c in r["calls"]})
        rows.append(dict(key=r["id"], tag=r["tag"] or "untagged", models="+".join(models), runs=1, **t,
                         over=t["peak_ctx"] >= args.warn_peak))
    return rows


def rows_daily(runs, tz):
    days = defaultdict(list)
    day_runs = defaultdict(set)
    for r in runs:
        for c in r["calls"]:
            day = c["ts"].astimezone(tz).date().isoformat() if c["ts"] else "unknown"
            days[day].append(c)
            day_runs[day].add(r["id"])
    return [dict(key=d, runs=len(day_runs[d]), **tally(days[d])) for d in sorted(days)]


def rows_tags(runs):
    groups = defaultdict(list)
    for r in runs:
        if r["calls"]:
            groups[r["tag"] or "untagged"].append(r)
    rows = []
    for key in sorted(groups):
        calls = [c for r in groups[key] for c in r["calls"]]
        t = tally(calls)
        t["peak_ctx"] = max(tally(r["calls"])["peak_ctx"] for r in groups[key])
        rows.append(dict(key=key, runs=len(groups[key]), **t))
    launches = [tag for r in runs for tag in r["launches"]]
    tagged = sum(1 for tag in launches if tag)
    return rows, {"launches": len(launches), "tagged": tagged, "untagged": len(launches) - tagged}


def human(n):
    if n >= 1_000_000:
        return f"{n / 1_000_000:.1f}M"
    if n >= 1_000:
        return f"{n / 1_000:.1f}k"
    return str(n)


def print_table(rows, extra_cols=()):
    cols = ["key", *extra_cols] + LEDGER_HEAD[3:] + (["est_cost"] if any("est_cost" in r for r in rows) else [])
    print(" | ".join(cols))
    for r in rows:
        cells = []
        for c in cols:
            v = r.get(c, "")
            if c == "est_cost":
                cells.append(f"~{v:.2f}" if isinstance(v, float) else "?")
                continue
            cells.append(human(v) if isinstance(v, int) and not isinstance(v, bool) and c not in ("runs", "calls") else str(v))
        if r.get("over"):
            cells[0] += " (over peak)"
        print(" | ".join(cells))


def update_ledger(path, period, kind, rows):
    """Add rows to the CSV ledger. A row with the same period, kind and key is updated when its numbers changed.

    Returns (added, updated). Refuses a file that does not start with the ledger's own heading."""
    path = Path(path)
    lines = []
    if path.exists() and path.stat().st_size:
        with open(path, newline="", encoding="utf-8-sig") as fh:
            lines = list(csv.reader(fh))
        if lines[0] != LEDGER_HEAD:
            raise ValueError(f"{path.name} is not a ledger of this script (its first line is different). Nothing was written")
    where = {tuple(row[:3]): i for i, row in enumerate(lines) if len(row) > 2}
    added = updated = 0
    for r in rows:
        row = [str(x) for x in [period, kind, r["key"]] + [r[k] for k in LEDGER_HEAD[3:]]]
        i = where.get(tuple(row[:3]))
        if i is None:
            lines.append(row)
            added += 1
        elif lines[i] != row:
            lines[i] = row
            updated += 1
    if added or updated:
        lines = lines if lines[0] == LEDGER_HEAD else [LEDGER_HEAD] + lines
        new = path.with_name(path.name + ".new")
        with open(new, "w", newline="", encoding="utf-8") as fh:
            csv.writer(fh).writerows(lines)
        os.replace(new, path)
    return added, updated


MEMBER = "usage-metering-engineer-agent"


def load_profile(path, member=MEMBER):
    """Key: value facts from the crew profile and this member's file beside it (.crew/<member>.md).

    A missing folder or file gives an empty dict, so the script runs the same with no .crew/ at all.
    Only plain keys are read; secrets never belong in these files.
    """
    import os
    import re
    facts = {}
    if not path:
        return facts
    folder = os.path.dirname(os.path.abspath(path))
    for p in (path, os.path.join(folder, member + ".md")):
        try:
            with open(p, encoding="utf-8") as fh:
                for line in fh:
                    m = re.match(r"^([a-z][a-z0-9_]*):[ \t]*(.*?)\s*$", line)
                    if m and m.group(2):
                        facts[m.group(1)] = m.group(2)
        except (OSError, UnicodeDecodeError):
            continue
    return facts


def _pick(cli, facts, key, cast, default):
    """Command-line value first, then the profile key, then the built-in default."""
    if cli is not None:
        return cli
    try:
        return cast(facts[key])
    except (KeyError, ValueError, TypeError):
        return default


def main(argv=None):
    ap = argparse.ArgumentParser(description="Read-only token counts from agent session logs.")
    ap.add_argument("mode", choices=["timeline", "why", "runs", "daily", "tags"])
    ap.add_argument("run", nargs="?", help="timeline: a run id or its first letters (default: the dearest run)")
    ap.add_argument("--root", default=os.environ.get("TOKEN_METER_ROOT", str(Path.home() / ".claude" / "projects")))
    ap.add_argument("--since")
    ap.add_argument("--until")
    ap.add_argument("--utc-offset", default=None, help="profile key utc_offset, default +00:00")
    ap.add_argument("--warn-peak", type=int, default=None, help="profile key context_warn_peak, default 150000")
    ap.add_argument("--profile", default=".crew/profile.md", help="crew profile with project facts (default .crew/profile.md; a missing file is fine)")
    ap.add_argument("--top", type=int, default=5, help="why: how many runs to take apart")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--ledger")
    ap.add_argument("--prices", help="optional JSON price sheet you supply; adds an est_cost column (an estimate)")
    args = ap.parse_args(argv)
    facts = load_profile(args.profile)
    args.utc_offset = _pick(args.utc_offset, facts, "utc_offset", str, "+00:00")
    args.warn_peak = _pick(args.warn_peak, facts, "context_warn_peak", lambda v: int(str(v).replace(",", "").replace("_", "")), 150_000)
    if not Path(args.root).expanduser().is_dir():
        print(f"no transcript folder at --root (set TOKEN_METER_ROOT)", file=sys.stderr)
        return 2
    try:
        runs, tz = collect(args)
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    if not any(r["calls"] for r in runs):
        print(f"nothing to report: {args.files} files read" + (f", {args.older} older files not opened" if args.older else "") + ", no model call" + (" in the days given" if args.since or args.until else "")
              + f", {args.skipped_all} lines skipped (not in the supported format)", file=sys.stderr)
        return 2
    if args.run and args.mode != "timeline":
        print(f"{args.mode} takes no run name. Use: timeline {args.run}", file=sys.stderr)
        return 2
    if args.mode in ("why", "timeline") and args.ledger:
        print("--ledger works with runs, daily and tags", file=sys.stderr)
        return 2
    unpriced = None
    if args.prices or args.mode in ("why", "timeline"):
        try:
            unpriced = price_calls(runs, load_prices(args.prices or OWN_PRICES))
        except (OSError, ValueError) as exc:
            print(f"price sheet: {exc}", file=sys.stderr)
            return 2
    summary = None
    if args.mode in ("why", "timeline"):
        source = Path(args.prices).name if args.prices else f"prices.json, read {json.loads(OWN_PRICES.read_text(encoding='utf-8'))['read_date']}"
    if args.mode == "timeline":
        named = [r for r in runs if r["calls"] and (not args.run or r["id"].startswith(safe_id(args.run)))]
        exact = [r for r in named if r["id"] == args.run]
        if args.run and len(exact or named) != 1:
            print(f"{len(named)} runs start with {safe_id(args.run)}" + (": " + ", ".join(r["id"] for r in named[:5]) if named else f", {len(runs)} runs read"), file=sys.stderr)
            return 2
        run = max(exact or named, key=lambda r: sum(c.get("cost", 0.0) for c in r["calls"]))
        rows, total, cut = rows_timeline(run, tz)
        if not rows:
            print("no price for any model in this run. Add it to a price sheet and pass --prices", file=sys.stderr)
            return 2
        if args.json:
            print(json.dumps({"mode": "timeline", "run": run["id"], "est_cost": round(total, 4), "rows": rows,
                              "fresh_start": {"before_call": cut[0] + 1, "saves": round(cut[1], 4)} if cut else None}, indent=1))
        else:
            print_timeline(run, rows, total, cut, tz, source)
            missing = sum("row" not in c for c in run["calls"])
            if missing:
                print(f"no price for {missing} calls: they are missing in every figure above")
        return 0
    if args.mode == "why":
        rows, total = rows_why(runs, args)
        if not rows:
            print("no price for any model in these logs. Add it to a price sheet and pass --prices", file=sys.stderr)
            return 2
    elif args.mode == "runs":
        rows, extra = rows_runs(runs, args), ("tag", "models")
    elif args.mode == "daily":
        rows, extra = rows_daily(runs, tz), ()
    else:
        (rows, summary), extra = rows_tags(runs), ()
    if args.json:
        doc = {"mode": args.mode, "rows": rows, "launch_tags": summary,
               "skipped_lines": sum(r.get("skipped", 0) for r in runs)}
        if unpriced is not None:
            doc["est_cost_note"] = "estimate from your price sheet, not a bill"
            doc["unpriced_calls"] = unpriced
        print(json.dumps(doc, indent=1))
    else:
        if args.mode == "why":
            print_why(rows, total, runs, source)
            print()
        else:
            print_table(rows, extra)
        if summary:
            print(f"agent launches: {summary['launches']} | tagged {summary['tagged']} | untagged {summary['untagged']}")
        print(f"lines skipped (not in the supported format): {sum(r.get('skipped', 0) for r in runs)}")
        if args.copied:
            print(f"copied lines left out (a resumed session): {args.copied}")
        if args.mode == "why":
            if unpriced:
                print(f"no price for {unpriced} calls: they are missing in every figure above")
        elif unpriced is not None:
            print(f"est_cost: an estimate from your price sheet, not a bill | calls with no price: {unpriced}")
    if args.ledger:
        days = sorted(c["ts"].astimezone(tz).date().isoformat() for r in runs for c in r["calls"] if c["ts"])
        period = f"{args.since or (days[0] if days else 'unknown')}..{args.until or datetime.now(tz).date().isoformat()}"
        try:
            added, updated = update_ledger(args.ledger, period, args.mode, rows)
        except (OSError, ValueError) as exc:
            print(f"ledger: {exc}", file=sys.stderr)
            return 2
        print(f"ledger: {added} new row(s), {updated} updated, period {period}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
