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
checkable, two tasks that can run at the same time writing the same path (a folder overlaps the files inside it and
a pattern such as src/*.py overlaps every file it can match), a missing or empty GOAL or GATES line, a line or a cell
that is not in the format, an id used twice. Exit 0 PASS, 1 FAIL, 2 the plan file could not be read.
Standard library only.
"""
import argparse
import fnmatch
import posixpath
import re
import sys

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
CELLS = ("owner", "writes", "needs", "done")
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
    plan = {"goal": None, "gates": None, "tasks": {}, "order": [], "problems": []}
    for no, raw in enumerate(text.splitlines(), 1):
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
            plan["problems"].append(f"line {no} is not a task, GOAL or GATES line: {line[:60]}")
            continue
        cells = {}
        for cell in m.group(2).split("|"):
            if ":" in cell:
                k, v = cell.split(":", 1)
                cells[k.strip().lower()] = v.strip()
        tid = m.group(1)
        unknown = [c for c in cells if c not in CELLS] + [c.strip()[:30] for c in m.group(2).split("|") if c.strip() and ":" not in c]
        if unknown:
            plan["problems"].append(f"{tid}: unknown cell {', '.join(unknown)} (use {', '.join(CELLS)})")
        if tid in plan["tasks"]:
            plan["problems"].append(f"{tid}: this id is used twice, so only the last one could be checked")
            plan["order"].remove(tid)
        plan["tasks"][tid] = {
            "owner": cells.get("owner", ""),
            "writes": [] if cells.get("writes", "").lower() in ("", "none", "-") else
            split_paths(cells["writes"]),
            "needs": [] if cells.get("needs", "-").lower() in ("", "-", "none") else
            [n.strip() for n in cells["needs"].split(",") if n.strip()],
            "done": cells.get("done", ""),
        }
        plan["order"].append(tid)
    return plan


def split_paths(text):
    """Paths between commas. A comma inside {a,b} belongs to the pattern, which is written out: x.{js,ts} gives two."""
    out, todo = [], [w.strip().strip("`\"'") for w in re.split(r",(?![^{}]*\})", text)]
    while todo:
        w = todo.pop(0)
        m = re.search(r"\{([^{}]*,[^{}]*)\}", w)
        if m:
            todo = [w[:m.start()] + part.strip() + w[m.end():] for part in m.group(1).split(",")] + todo
        elif w:
            out.append(w)
    return out


def segments(path):
    path = posixpath.normpath(path.replace("\\", "/")).casefold()  # one file on a Mac or on Windows
    return [] if path == "." else path.split("/")


def same_name(a, b):
    """Can one file or folder name match both? Two patterns are compared by their fixed start and end."""
    wild = re.compile(r"[*?\[]")
    if not wild.search(b):
        return fnmatch.fnmatchcase(b, a)
    if not wild.search(a):
        return fnmatch.fnmatchcase(a, b)
    start = [wild.split(x)[0] for x in (a, b)]
    end = [re.split(r"[*?\]]", x)[-1] for x in (a, b)]
    return (start[0].startswith(start[1]) or start[1].startswith(start[0])) and (end[0].endswith(end[1]) or end[1].endswith(end[0]))


def meet(a, b):
    """Two lists of names: can they be the same path, or one a folder that holds the other?"""
    if not a or not b:
        return True
    if a[0] == "**":
        is_file = len(b) == 1 and re.search(r"\.(?=\w*[a-z])\w{1,6}\Z", b[0])  # nothing can lie below a file
        return meet(a[1:], b) or (not is_file and meet(a, b[1:]))
    if b[0] == "**":
        return meet(b, a)
    return same_name(a[0], b[0]) and meet(a[1:], b[1:])


def overlaps(a, b):
    """True when two write entries can touch the same file. Files named with only spaces between them count one by one."""
    def each(text):
        parts = [p.strip("`\"'") for p in text.split()]
        return [text] + ([p for p in parts if "/" in p or "." in p] if len(parts) > 1 else [])
    return any(meet(segments(x), segments(y)) for x in each(a) for y in each(b))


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
    errors, warnings = list(plan.get("problems", [])), []
    tasks = plan["tasks"]
    if not plan["goal"]:
        errors.append("missing GOAL line")
    if not plan["gates"]:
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
    try:
        with open(args.plan, "rb") as fh:
            raw = fh.read()
        plan = parse(raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig"))
    except (OSError, UnicodeError) as e:
        print(f"plan_check: nothing was checked: {e}")
        return 2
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
