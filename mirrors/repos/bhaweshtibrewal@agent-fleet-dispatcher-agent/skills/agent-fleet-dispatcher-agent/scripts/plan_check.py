#!/usr/bin/env python3
"""Agent Fleet Dispatcher Agent helper: size an ask, then check a multi-agent plan and print its launch waves.

  size [--files N] [--areas N] [--risky] [--research] [--multi-day]
        print S, M, L or R with the run mode for that size
  check PLAN_FILE
        check a plan; print errors, warnings and the launch waves (tasks in one wave start together)

Plan file format (one task per line, cells split by "|"):
  GOAL: <one sentence>
  T1 | owner: api-builder | writes: src/api/, tests/api/ | needs: - | done: `pytest tests/api -q` passes
  T2 | owner: ui-builder  | writes: src/ui/form.tsx     | needs: - | done: src/ui/form.tsx exists
  T3 | owner: reviewer    | writes: none               | needs: T1, T2 | done: review/findings.md exists
  GATES: <approvals a person must give, or "none">
Errors: a task without exactly one owner, an unknown or circular "needs", a "done" that is vague or has nothing
checkable, two tasks that can run at the same time writing the same path (a folder overlaps the files inside it),
a missing GOAL or GATES line.
Standard library only.
"""
import argparse
import re
import sys
from pathlib import PurePosixPath

VAGUE = re.compile(r"\b(looks? (good|fine|right)|works|is done|as needed|properly|when ready|etc)\b", re.I)
# A done line is checkable when it names a backtick command, a path, a URL, "exit 0" or a number that carries a
# unit or a comparison (">= 3 rows in out.csv", "under 200 ms"). A bare number ("3 screens") or the word "pass"
# alone is not enough.
CHECKABLE = re.compile(
    r"`[^`]+`|\bexit 0\b|https?://|[\w.-]+/[\w./-]*|\b[\w-]+\.\w{1,5}\b"
    r"|(?:>=|<=|==|!=|<|>|\bat (?:least|most)\b|\bexactly\b|\bunder\b|\bover\b)\s*\d"
    r"|\b\d+(?:\.\d+)?\s*(?:%|ms|s|sec|seconds?|minutes?|kb|mb|gb|bytes?|rows?|lines?|tests?|errors?|warnings?)\b",
    re.I,
)
TASK = re.compile(r"^\s*([A-Za-z][\w.-]{0,31})\s*\|(.*)$")


def size(files=0, areas=1, risky=False, research=False, multi_day=False):
    if research:
        return "R", "readers in parallel, a single narrow question per reader, short capped answers with sources"
    if risky or areas > 1 or multi_day:
        return "L", "a written plan, the members in launch waves, then one independent review"
    if files <= 2:
        return "S", "do it yourself, no agent"
    return "M", "one builder with one brief (two only if their write paths do not overlap)"


def parse(text):
    plan = {"goal": None, "gates": None, "tasks": {}, "order": []}
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.upper().startswith("GOAL:"):
            plan["goal"] = line[5:].strip()
            continue
        if line.upper().startswith("GATES:"):
            plan["gates"] = line[6:].strip()
            continue
        m = TASK.match(line)
        if not m:
            continue
        cells = {}
        for cell in m.group(2).split("|"):
            if ":" in cell:
                k, v = cell.split(":", 1)
                cells[k.strip().lower()] = v.strip()
        tid = m.group(1)
        plan["tasks"][tid] = {
            "owner": cells.get("owner", ""),
            "writes": [] if cells.get("writes", "").lower() in ("", "none", "-") else
            [w.strip() for w in cells["writes"].split(",") if w.strip()],
            "needs": [] if cells.get("needs", "-") in ("", "-", "none") else
            [n.strip() for n in cells["needs"].split(",") if n.strip()],
            "done": cells.get("done", ""),
        }
        plan["order"].append(tid)
    return plan


def overlaps(a, b):
    pa, pb = PurePosixPath(a.rstrip("/")), PurePosixPath(b.rstrip("/"))
    return pa == pb or pa in pb.parents or pb in pa.parents


def ancestors(tasks, tid, seen=None):
    seen = set() if seen is None else seen
    for n in tasks[tid]["needs"]:
        if n in tasks and n not in seen:
            seen.add(n)
            ancestors(tasks, n, seen)
    return seen


def waves(tasks):
    done, out = set(), []
    left = [t for t in tasks]
    while left:
        ready = [t for t in left if all(n in done for n in tasks[t]["needs"] if n in tasks)]
        if not ready:
            return out, left
        out.append(ready)
        done.update(ready)
        left = [t for t in left if t not in ready]
    return out, []


def check(plan):
    errors, warnings = [], []
    tasks = plan["tasks"]
    if not plan["goal"]:
        errors.append("missing GOAL line")
    if plan["gates"] is None:
        errors.append("missing GATES line (write GATES: none if nothing needs a person)")
    if not tasks:
        errors.append("no tasks found")
    for tid in plan["order"]:
        t = tasks[tid]
        owner = t["owner"]
        if not owner or re.search(r",|\band\b|/|\+", owner):
            errors.append(f"{tid}: needs exactly one owner")
        for n in t["needs"]:
            if n not in tasks:
                errors.append(f"{tid}: needs unknown task {n}")
        if not t["done"]:
            errors.append(f"{tid}: no done line")
        elif VAGUE.search(t["done"]):
            errors.append(f"{tid}: done line is vague")
        elif not CHECKABLE.search(t["done"]):
            errors.append(f"{tid}: done line has nothing checkable (a backtick command, a path, a URL or a number with a unit or comparison)")
        if not t["writes"] and "review" not in owner.lower() and "read" not in owner.lower():
            warnings.append(f"{tid}: writes nothing; fine for a reader or reviewer, odd for a builder")
    layers, stuck = waves(tasks)
    if stuck:
        errors.append("circular needs between: " + ", ".join(sorted(stuck)))
    ids = plan["order"]
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if a in ancestors(tasks, b) or b in ancestors(tasks, a):
                continue
            for wa in tasks[a]["writes"]:
                for wb in tasks[b]["writes"]:
                    if overlaps(wa, wb):
                        errors.append(f"{a} and {b} can run at the same time and both write {wa} / {wb}: "
                                      "add a needs link or give each its own path")
    reviewers = [t for t in tasks if "review" in tasks[t]["owner"].lower()]
    if len(tasks) > 1 and not reviewers:
        warnings.append("no review task: add one independent reviewer at the end")
    if len(reviewers) > 1:
        warnings.append(f"{len(reviewers)} review tasks: one reviewer is usually enough")
    return errors, warnings, layers


def main(argv=None):
    ap = argparse.ArgumentParser(description="Size an ask or check a multi-agent plan.")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("size")
    s.add_argument("--files", type=int, default=0)
    s.add_argument("--areas", type=int, default=1)
    s.add_argument("--risky", action="store_true", help="security, money, data migration or legal words")
    s.add_argument("--research", action="store_true")
    s.add_argument("--multi-day", action="store_true")
    c = sub.add_parser("check")
    c.add_argument("plan")
    args = ap.parse_args(argv)
    if args.cmd == "size":
        label, how = size(args.files, args.areas, args.risky, args.research, args.multi_day)
        print(f"{label}: {how}")
        return 0
    with open(args.plan, encoding="utf-8") as fh:
        plan = parse(fh.read())
    errors, warnings, layers = check(plan)
    for e in errors:
        print("ERROR  " + e)
    for w in warnings:
        print("WARN   " + w)
    for n, layer in enumerate(layers, 1):
        print(f"wave {n}: launch together -> {', '.join(layer)}")
    print(f"{len(plan['tasks'])} task(s) | {len(errors)} error(s) | {len(warnings)} warning(s) | "
          f"{'FAIL' if errors else 'PASS'}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
