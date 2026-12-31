#!/usr/bin/env python3
"""Usage Metering Engineer Agent: read-only counts from coding agent session logs (JSON Lines transcripts).

It prints counts, sanitised run ids, task tags, model families and dates. It never prints message text, tool
inputs or tool results, because transcripts can hold keys and private data. It never changes a transcript.
It writes nothing except an optional CSV ledger, which needs --ledger.

Modes:
  runs     one row per transcript file: calls, peak context, the four token types, summed context
  daily    one row per day; a call lands on the day its timestamp falls in
  tags     one row per task tag (plus "untagged"), and how many agent launches carried a tag
Options:
  --root DIR         where transcripts live (env TOKEN_METER_ROOT, default ~/.claude/projects)
  --since / --until  YYYY-MM-DD, inclusive, in the --utc-offset zone
  --utc-offset       +HH:MM or -HH:MM for day cuts (default +00:00)
  --warn-peak N      mark runs whose peak context is at or above N tokens (default 150000; tune it)
  --json             machine-readable output instead of a table
  --ledger FILE      append rows to a CSV ledger; rows already there (same period, kind, key) are skipped

Counting rules:
  one call = one model request; lines that repeat a request id (one per content block) count once
  context of a call = new input plus cache-write input plus cache-read input; peak_ctx = the biggest call of a run
  ctx_sum = every call context of a run added up; a size signal, not a bill
  a launch description that begins with [task:<id>] gives the run its task tag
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


def usage_parts(usage):
    """A usage block -> list of (new input, cache write, cache read, output) tuples. Iterations count separately."""
    items = usage.get("iterations")
    if isinstance(items, list) and items:
        src = [x for x in items if isinstance(x, dict)]
    else:
        src = [usage]
    out = []
    for x in src:
        if x.get("type") not in (None, "message"):
            continue
        out.append(tuple(int(x.get(k) or 0) for k in
                         ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")))
    return out


def read_run(path):
    """One transcript -> dict with calls and launch tags. Reads text fields only to find tags, never keeps them."""
    run = {"id": safe_id(path.stem), "calls": [], "launches": [], "tag": None, "skipped": 0}
    seen = set()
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
            msg = d.get("message") if isinstance(d, dict) else None
            if not isinstance(msg, dict):
                run["skipped"] += 1
                continue
            content = msg.get("content")
            if isinstance(content, list):
                for block in content:
                    if isinstance(block, dict) and block.get("type") == "tool_use" and block.get("name") in LAUNCH_TOOLS:
                        inp = block.get("input") if isinstance(block.get("input"), dict) else {}
                        run["launches"].append(tag_of(inp.get("description")))
            key = msg.get("id") if not d.get("requestId") else d["requestId"]
            usage = msg.get("usage")
            if not isinstance(usage, dict) or (key and key in seen):
                continue
            if key:
                seen.add(key)
            ts = parse_ts(d.get("timestamp"))
            for new, cwrite, cread, out in usage_parts(usage):
                run["calls"].append({"ts": ts, "new": new, "cwrite": cwrite, "cread": cread, "out": out,
                                     "ctx": new + cwrite + cread, "model": family(msg.get("model"))})
    return run


def find_runs(root):
    return sorted(p for p in Path(root).expanduser().rglob("*.jsonl") if p.is_file())


def in_window(call, tz, since, until):
    if call["ts"] is None:
        return since is None and until is None
    day = call["ts"].astimezone(tz).date()
    return (since is None or day >= since) and (until is None or day <= until)


PRICE_KEYS = ("input_new", "cache_write", "cache_read", "output")


def load_prices(path):
    """Read a user-supplied price sheet: {family or "default": {input_new, cache_write, cache_read, output}} per million."""
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, dict):
        raise ValueError("price sheet must be a JSON object keyed by model family")
    sheet = {}
    for fam, row in data.items():
        if not isinstance(row, dict):
            raise ValueError(f"price sheet entry {fam!r} must be an object")
        sheet[str(fam).lower()] = {k: float(row.get(k) or 0) for k in PRICE_KEYS}
    return sheet


def price_calls(runs, sheet):
    """Add an estimated cost to each call. Returns the number of calls with no price for their model family."""
    unpriced = 0
    for r in runs:
        for c in r["calls"]:
            row = sheet.get(c["model"]) or sheet.get("default")
            if row is None:
                unpriced += 1
                continue
            c["cost"] = (c["new"] * row["input_new"] + c["cwrite"] * row["cache_write"]
                         + c["cread"] * row["cache_read"] + c["out"] * row["output"]) / 1_000_000
    return unpriced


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
    runs = []
    for path in find_runs(args.root):
        run = read_run(path)
        run["calls"] = list(filter(lambda c: in_window(c, tz, since, until), run["calls"]))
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


def append_ledger(path, period, kind, rows):
    path = Path(path)
    existing = set()
    if path.exists():
        with open(path, newline="", encoding="utf-8") as fh:
            existing = {tuple(row[:3]) for row in csv.reader(fh) if len(row) > 2}
    new = [[period, kind, r["key"]] + [r[k] for k in LEDGER_HEAD[3:]] for r in rows
           if (period, kind, r["key"]) not in existing]
    write_head = not path.exists() or path.stat().st_size == 0
    with open(path, "a", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        if write_head:
            w.writerow(LEDGER_HEAD)
        w.writerows(new)
    return len(new)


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
    ap.add_argument("mode", choices=["runs", "daily", "tags"])
    ap.add_argument("--root", default=os.environ.get("TOKEN_METER_ROOT", str(Path.home() / ".claude" / "projects")))
    ap.add_argument("--since")
    ap.add_argument("--until")
    ap.add_argument("--utc-offset", default=None, help="profile key utc_offset, default +00:00")
    ap.add_argument("--warn-peak", type=int, default=None, help="profile key context_warn_peak, default 150000")
    ap.add_argument("--profile", default=".crew/profile.md", help="crew profile with project facts (default .crew/profile.md; a missing file is fine)")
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
    unpriced = None
    if args.prices:
        try:
            unpriced = price_calls(runs, load_prices(args.prices))
        except (OSError, ValueError) as exc:
            print(f"price sheet: {exc}", file=sys.stderr)
            return 2
    summary = None
    if args.mode == "runs":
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
        print_table(rows, extra)
        if summary:
            print(f"agent launches: {summary['launches']} | tagged {summary['tagged']} | untagged {summary['untagged']}")
        print(f"lines skipped (not in the supported format): {sum(r.get('skipped', 0) for r in runs)}")
        if unpriced is not None:
            print(f"est_cost: an estimate from your price sheet, not a bill | calls with no price: {unpriced}")
    if args.ledger:
        period = f"{args.since or 'start'}..{args.until or 'now'}"
        added = append_ledger(args.ledger, period, args.mode, rows)
        print(f"ledger: {added} new row(s)", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
