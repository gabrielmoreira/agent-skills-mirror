#!/usr/bin/env python3
"""Which free plan stops your app first, and at how many visitors? Reads your project, opens no connection.

  first_wall.py PROJECT --visits 3000
  first_wall.py PROJECT --visits 3000 --mb 1.5 --calls 5 --deploys 20 --ci-minutes 4 --mails 200
  first_wall.py --on netlify,resend --visits 3000        name the services yourself
  first_wall.py PROJECT --config > limits.json           a file for limits_guard.py with the caps filled in

It finds services by their files, by package names and by the NAMES in .env files (values are never kept or printed). The caps are in
walls.json, each with the provider's own sentence, its link and the day it was read. Older than 90 days: READ AGAIN.

STOPS: the service goes off. BILLS: it goes on and costs money. NOT SAID: the page did not say.
Exit 0 all below 70 percent, 1 a cap is reached or near, 2 nothing was checked. Standard library only.
"""
import argparse
import datetime as dt
import json
import math
import os
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKIP = {"node_modules", ".git", "dist", "build", ".next", "out", "vendor", ".venv", "venv", "__pycache__", ".turbo", "target"}
GUESS = {"mb": 2.0, "requests": 40.0, "calls": 4.0, "kb": 10.0, "deploys": 30.0, "ci_minutes": 5.0, "mails": 100.0, "best_day": 10.0}
WORDS = {"mb": "MB a visit", "requests": "files a visit", "calls": "server calls a visit", "kb": "KB of data a call", "deploys": "deploys a month",
         "ci_minutes": "CI minutes a deploy", "mails": "mails a month", "best_day": "% of the month on its best day"}


class Stop(Exception):
    pass


def load(path=HERE / "walls.json"):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def text_of(path):
    raw = Path(path).read_bytes()[:2_000_000]
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", "replace")


def scan(root, services):
    """{service id: why it was found}, number of files that could hold a trace."""
    root = Path(root)
    if not root.is_dir():
        raise Stop(f"{root} is not a folder")
    found, read = {}, 0
    for folder, dirs, files in os.walk(root):
        depth = len(Path(folder).relative_to(root).parts)
        dirs[:] = [d for d in dirs if d not in SKIP and depth < 5]
        rel = Path(folder).relative_to(root)
        for s in services:
            for want in s["files"]:
                if (Path(folder) / want).exists() and s["id"] not in found:
                    found[s["id"]] = str(rel / want)
        for f in files:
            path, names, kind = Path(folder) / f, set(), None
            try:
                if f == "package.json":
                    data, kind = json.loads(text_of(path)), "deps"
                    for key in ("dependencies", "devDependencies"):
                        names |= set(data.get(key) or {}) if isinstance(data, dict) else set()
                elif re.fullmatch(r"requirements[\w.-]*\.txt|pyproject\.toml|Pipfile", f):
                    kind, names = "deps", {n.lower() for n in re.findall(r"(?m)^\s*[\"']?([A-Za-z][\w.-]*)", text_of(path))}
                elif f == ".env" or f.startswith(".env."):
                    kind, names = "env", set(re.findall(r"(?m)^\s*(?:export\s+)?(?:NEXT_PUBLIC_|VITE_|PUBLIC_)?([A-Z][A-Z0-9_]*)\s*=", text_of(path)))
            except (OSError, ValueError):
                print(f"NOT READ  {rel / f}")
                continue
            if not kind:
                continue
            read += 1
            for s in services:
                hit = [n for n in sorted(names) if n in s["deps"]] if kind == "deps" else [n for n in sorted(names) if any(n.startswith(e) for e in s["env"])]
                if hit and s["id"] not in found:
                    found[s["id"]] = f"{hit[0]} in {rel / f}"
    return found, read


def drivers(visits, n):
    """What one month uses. Day caps take the best day."""
    return {"gb": visits * n["mb"] / 1000, "requests": visits * n["requests"], "calls": visits * n["calls"], "api_gb": visits * n["calls"] * n["kb"] / 1e6,
            "deploys": n["deploys"], "build_minutes": n["deploys"] * math.ceil(n["ci_minutes"]), "ci_minutes": n["deploys"] * math.ceil(n["ci_minutes"]), "mails": n["mails"]}


def use(meter, visits, n):
    d = drivers(visits, n)
    total = sum(k * d[name] for name, k in meter["uses"].items())
    return total * n["best_day"] / 100 if meter["window"] == "day" else total


def room(meter, n):
    """Visits a month at the cap. None when visits do not count here, 0 when it is full without one."""
    fixed = use(meter, 0, n)
    if fixed >= meter["cap"]:
        return 0
    one = use(meter, 1, n) - fixed
    return math.floor((meter["cap"] - fixed) / one + 1e-6) if one > 1e-15 else None


def number(text):
    t = str(text).strip().replace(" ", "")
    if re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d+)?", t):
        t = t.replace(",", "")
    try:
        x = float(t)
    except ValueError:
        x = -1
    if not 0 <= x < 1e12:
        raise argparse.ArgumentTypeError(f"not a number of 0 or more: {text!r}")
    return x


def config(chosen, read):
    here = "python3"
    out = {"warn": 0.7, "alert": 0.9, "meters": []}
    for s in chosen:
        for m in s["meters"]:
            row = {"name": f"{s['name']}: {m['what']} ({m['unit']} a {m['window']})", "kind": "static", "used": None, "cap": m["cap"], "note": f"cap read {read} at {m['url']}. Type used from the dashboard"}
            if s["id"] == "github":
                row = {"name": "CI minutes this month (private repos)", "kind": "github-actions-minutes", "cap": 2000, "note": f"12 USD at 0.006 USD a Linux minute, read {read} at {m['url']}"}
            out["meters"].append(row)
        if s["id"] in ("openai", "anthropic", "openrouter"):
            out["meters"].append({"name": f"{s['name']}: spend this month (USD)", "kind": "command", "command": [here, str(HERE / "meters.py"), s["id"]], "cap": None, "note": "cap: your own budget"})
        if s["id"] in ("supabase", "neon"):
            out["meters"].append({"name": f"{s['name']}: database size (MB)", "kind": "command", "command": [here, str(HERE / "meters.py"), "postgres"], "cap": {"supabase": 500, "neon": 1000}[s["id"]], "note": f"cap read {read} at {s['url']}"})
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description="Which free plan stops your app first, and at how many visitors?")
    ap.add_argument("project", nargs="?")
    ap.add_argument("--on", help="services by name, comma between them")
    ap.add_argument("--visits", type=number, help="visits a month")
    for k in GUESS:
        ap.add_argument("--" + k.replace("_", "-"), type=number, dest=k, help=f"{WORDS[k].replace(chr(37), chr(37) * 2)} (a guess of {GUESS[k]:g} when you leave it out)")
    ap.add_argument("--config", action="store_true")
    ap.add_argument("--today", help=argparse.SUPPRESS)
    a = ap.parse_args(argv)
    try:
        data = load()
        by = {s["id"]: s for s in data["services"]}
        found = {}
        if a.on:
            for name in filter(None, (x.strip().lower() for x in a.on.split(","))):
                if name not in by:
                    raise Stop(f"no service called {name}. Known: {', '.join(by)}")
                found[name] = "you named it"
        if a.project:
            more, read = scan(a.project, data["services"])
            for k, v in more.items():
                found.setdefault(k, v)
            if not found:
                raise Stop(f"no known service found in {a.project} ({read} package and .env files read). Name them: --on {','.join(list(by)[:4])}")
        if not found:
            raise Stop("give a project folder or --on")
        chosen = [by[k] for k in by if k in found]
        if a.config:
            print(json.dumps(config(chosen, data["read"]), indent=2, ensure_ascii=False))
            return 0
        if a.visits is None:
            raise Stop("give --visits, the visits you expect in a month")
        n = {k: getattr(a, k) if getattr(a, k) is not None else g for k, g in GUESS.items()}
        guessed = [k for k in GUESS if getattr(a, k) is None]
        today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()
        print("Found: " + ", ".join(f"{s['name']} ({found[s['id']]})" for s in chosen))
        print(f"Counted for {a.visits:,.0f} visits a month: " + ", ".join(f"{n[k]:g} {WORDS[k]}".replace(" % ", "% ") for k in GUESS))
        if guessed:
            print("GUESSED, put in your own: " + ", ".join("--" + k.replace("_", "-") for k in guessed))
        rows = sorted(((use(m, a.visits, n) / m["cap"], s, m) for s in chosen for m in s["meters"]), key=lambda r: -r[0])
        print()
        for share, s, m in rows:
            full = room(m, n)
            when = "full with no visitor at all" if full == 0 else "visits do not count" if full is None else f"full at {full:,} visits a month"
            print(f"{share:>5.0%}  {m['at']:<8}  {s['name']}: {use(m, a.visits, n):,.4g} of {m['cap']:,} {m['unit']} a {m['window']}, {m['what']}. {when}")
        walls = [(room(m, n), s, m) for _, s, m in rows if room(m, n) is not None]
        if walls:
            full, s, m = min(walls, key=lambda w: w[0])
            print(f"\nFIRST WALL: {s['name']}, {m['what']}, " + ("before the first visitor." if full == 0 else f"at {full:,} visits a month.") + f'\n  They say: "{m["quote"]}"\n  {m["url"]}')
        else:
            print("\nNo wall here depends on visitors.")
        print("\nNot in the sum:")
        for s in chosen:
            for t in s["traps"]:
                print(f"- {s['name']}: {t}")
        age = (today - dt.date.fromisoformat(data["read"])).days
        print(f"\nCaps read on {data['read']}." + (f" That is {age} days ago. READ AGAIN before you trust them." if age > 90 else " Open the link before you decide: plans change."))
        return 1 if rows and rows[0][0] >= 0.7 else 0
    except (Stop, OSError, ValueError) as e:
        print(f"first_wall: nothing was checked: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
