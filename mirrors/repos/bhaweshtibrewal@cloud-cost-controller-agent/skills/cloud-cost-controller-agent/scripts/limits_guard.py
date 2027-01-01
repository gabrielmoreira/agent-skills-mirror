#!/usr/bin/env python3
"""Cloud Cost Controller Agent: read how much of each free allowance is used, warn before it blocks. Read only.

  python3 limits_guard.py init > limits.json      write an example config (caps left empty on purpose)
  python3 limits_guard.py check limits.json       print every meter with ok, WARN, ALERT or NOT READ
  python3 limits_guard.py check limits.json --json --fail-on alert
  python3 limits_guard.py check limits.json --run-commands     also run the programs that the file names

Caps are never built in. Fill each one from the provider's own pricing or billing page, read the day you set it.
Meter kinds: static, command, github-actions-minutes, github-deployments-24h, github-last-run.
The GitHub kinds call the `gh` CLI, which must already be signed in. Nothing here writes, deletes or sends.
A command meter runs a program that the config names. Without --run-commands it is shown and NOT READ, because a config that came
with somebody else's repo could name any program. Read the file first, then add the flag.

Exit codes: 0 fine. 2 when --fail-on is met. 3 when --fail-on is set and a meter was not read or has no cap. Also 3
when no meter at all could be read, with or without --fail-on. A config that cannot be used is exit 2 with an error line.

It does NOT see: an allowance with no meter in the file, or a unit mix-up between used and cap (MB against GB).
CI minutes assume one job per run and deploys count GitHub's own records, so treat both as a floor.
Standard library only.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import re
import subprocess
import sys
from urllib.parse import quote

FREE_CONCLUSIONS = {"stale", "skipped", "action_required", "cancelled_before_start"}
EXAMPLE = {
    "warn": 0.7,
    "alert": 0.9,
    "meters": [
        {"name": "CI minutes this month (private repos)", "kind": "github-actions-minutes", "cap": None,
         "note": "set cap from your plan page today"},
        {"name": "Deploys in the last 24 hours", "kind": "github-deployments-24h", "cap": None},
        {"name": "Nightly test run", "kind": "github-last-run", "repo": "OWNER/REPO", "workflow": "ci.yml",
         "event": "schedule", "max_age_hours": 30},
        {"name": "Emails sent this month", "kind": "command", "command": ["echo", "0"], "cap": None},
        {"name": "Storage used (GB)", "kind": "static", "used": 0, "cap": None},
    ],
}


def read_text(path):
    """The text of a file saved as UTF-8 (with or without a mark, as Excel does) or as UTF-16 with a mark."""
    with open(path, "rb") as fh:
        raw = fh.read()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


def default_runner(cmd: list[str]) -> str:
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    if r.returncode != 0:
        msg = (r.stderr or r.stdout or "command failed").strip().splitlines()
        raise RuntimeError(msg[-1][:160] if msg else "command failed")
    return r.stdout


def ts(s: str) -> dt.datetime:
    return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))


def share_of(v, name: str) -> float:
    """A share of the cap: 0.7, 70 and 70% all mean 70 percent."""
    x = float(str(v).strip().rstrip("%"))
    if x > 1 or "%" in str(v):
        x /= 100
    if not 0 < x <= 1:
        raise ValueError(f"{name} must be a share of the cap such as 0.7 or 70, not {v!r}")
    return x


def level(used: float, cap, warn: float, alert: float) -> str:
    if not cap:
        return "ALERT" if cap == 0 and used > 0 else "NO CAP"
    share = used / cap
    if share >= alert:
        return "ALERT"
    if share >= warn:
        return "WARN"
    return "ok"


def gh_json(run, path: str):
    return json.loads(run(["gh", "api", path]) or "null")


def gh_pages(run, path: str, key: str | None, per_page: int = 100, max_pages: int = 20):
    sep = "&" if "?" in path else "?"
    for page in range(1, max_pages + 1):
        data = gh_json(run, f"{path}{sep}per_page={per_page}&page={page}")
        rows = data.get(key, []) if key else (data or [])
        yield from rows
        if len(rows) < per_page:
            return
    raise RuntimeError(f"more than {per_page * max_pages} rows, so the count would be too low: read the provider's own page")


def list_repos(run, meter):
    """Private repos only show up on the signed-in endpoints, so never use the public user listing."""
    if meter.get("org"):
        path = f"orgs/{meter['org']}/repos?type=all"
    else:
        path = "user/repos?affiliation=owner&visibility=all"
    repos = list(gh_pages(run, path, None))
    return [repo for repo in repos if repo.get("archived") is not True]


def actions_minutes(run, meter, now):
    """Estimate billed minutes: each started run counts ceil(seconds / 60), assuming one job per run."""
    repos = list_repos(run, meter)
    start = dt.datetime(now.year, now.month, 1, tzinfo=dt.timezone.utc)
    per_repo = {}
    if meter.get("private_only", True) and not any(r.get("private") for r in repos):
        raise RuntimeError("no private repos visible: check the gh account and token scopes")
    for r in repos:  # also those without a push for months: a nightly schedule still uses minutes
        if meter.get("private_only", True) and not r.get("private"):
            continue
        name = r["full_name"]
        q = f"repos/{name}/actions/runs?created=" + quote(">=" + start.strftime("%Y-%m-%d"))
        total = 0
        for run_row in gh_pages(run, q, "workflow_runs", max_pages=10):  # GitHub stops at 1,000 rows for this query
            if (run_row.get("conclusion") or "") in FREE_CONCLUSIONS:
                continue
            began = run_row.get("run_started_at") or run_row.get("created_at")
            secs = max((ts(run_row["updated_at"]) - ts(began)).total_seconds(), 1)
            total += math.ceil(secs / 60)
        if total:
            per_repo[r["name"]] = total
    return sum(per_repo.values()), per_repo


def deployments_24h(run, meter, now):
    repos = list_repos(run, meter)
    since = now - dt.timedelta(hours=24)
    per_repo, quiet = {}, 0
    for r in repos:
        if r.get("pushed_at") and ts(r["pushed_at"]) < now - dt.timedelta(days=2):
            quiet += 1
            continue
        name = r["full_name"]
        n = 0
        for d in gh_pages(run, f"repos/{name}/deployments", None):
            if ts(d["created_at"]) < since:  # newest first
                break
            n += 1
        if n:
            per_repo[r["name"]] = n
    if quiet:
        per_repo[f"({quiet} repos without a push in 2 days were not asked)"] = 0
    return sum(per_repo.values()), per_repo


def last_run(run, meter, now):
    q = f"repos/{meter['repo']}/actions/workflows/{meter['workflow']}/runs?status=completed&per_page=1"
    if meter.get("event"):
        q += f"&event={meter['event']}"
    rows = gh_json(run, q).get("workflow_runs", [])
    if not rows:
        return {"state": "NOT READ", "detail": "no finished run found"}
    row = rows[0]
    result = row.get("conclusion") or row.get("status") or "unknown"
    age = (now - ts(row["created_at"])).total_seconds() / 3600
    state = "ok" if result == "success" else "ALERT"
    detail = f"{result}, {age:.0f} h ago"
    if age > meter.get("max_age_hours", 30):
        state, detail = "WARN" if state == "ok" else state, detail + " (stale: no newer run)"
    return {"state": state, "detail": detail}


def usage(v) -> float:
    x = float(v)
    if isinstance(v, bool) or not 0 <= x < math.inf:
        raise ValueError(f"used must be a number of 0 or more, not {v!r}")
    return x


def only_number(text: str) -> float:
    """The one number a command printed. Two numbers, a percent, 2.9k or 1,5 are refused: picking one would be a guess."""
    found = re.findall(r"-?\d[\d.,]*\d(?:%|[kKmM]\b)?|-?\d(?:%|[kKmM]\b)?", text)
    if not found:
        raise ValueError("command printed no number")
    if len(found) > 1:
        raise ValueError(f"command printed {len(found)} numbers ({', '.join(found[:4])}): make it print only the number used")
    if not re.fullmatch(r"(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d+)?", found[0]):
        raise ValueError(f"command printed {found[0]!r}: make it print a plain number such as 2950")
    return float(found[0].replace(",", ""))


def check(config: dict, run=default_runner, now: dt.datetime | None = None, commands: bool = False) -> list[dict]:
    now = now or dt.datetime.now(tz=dt.timezone.utc)
    warn, alert = share_of(config.get("warn", 0.7), "warn"), share_of(config.get("alert", 0.9), "alert")
    out = []
    for m in config.get("meters", []):
        row = {"name": m.get("name", m.get("kind", "meter")), "kind": m.get("kind")}
        try:
            kind = m.get("kind")
            if kind == "github-last-run":
                row.update(last_run(run, m, now))
                out.append(row)
                continue
            if kind == "static":
                used, parts = usage(m["used"]), {}
            elif kind == "command" and not commands:
                raise PermissionError(f"not run: {json.dumps(m['command'])[:90]}. Is that yours? Then add --run-commands")
            elif kind == "command":
                used, parts = only_number(run(list(m["command"]))), {}
            elif kind == "github-actions-minutes":
                used, parts = actions_minutes(run, m, now)
            elif kind == "github-deployments-24h":
                used, parts = deployments_24h(run, m, now)
            else:
                raise ValueError(f"unknown kind {kind!r}")
            cap = m.get("cap")
            if cap is not None:
                usage(cap)
            row.update(used=used, cap=cap, parts=parts, state=level(used, cap, warn, alert))
            row["detail"] = f"{used:,.0f} of {cap:,.0f} ({used / cap:.0%})" if cap else f"{used:,.0f} ({'the cap is 0' if cap == 0 else 'no cap set'})"
        except Exception as e:  # never guess a number that was not read
            row.update(state="NOT READ", detail=str(e)[:160])
        out.append(row)
    return out


def shown(text) -> str:
    """A name from the file or from GitHub as one line without hidden characters."""
    return "".join(c for c in " ".join(str(text).split()) if c.isprintable())[:300]


def render(rows: list[dict]) -> str:
    lines = []
    for r in rows:
        lines.append(f"[{r['state']:>8}] {shown(r['name'])}: {shown(r.get('detail', ''))}")
        if r.get("parts"):
            lines.append("           " + ", ".join(f"{shown(k)} {v:,.0f}" if v else shown(k) for k, v in sorted(r["parts"].items(), key=lambda pair: pair[1], reverse=True)))
    states = {r["state"] for r in rows}
    if "ALERT" in states:
        lines.append("ALERT: a limit is nearly used up. Pause deploying pushes and anything that starts CI until the window resets or the cap is raised.")
    if "NOT READ" in states:
        lines.append("Some meters were not read. Treat them as unknown, not as zero.")
    return "\n".join(lines)


def exit_code(rows, fail_on: str) -> int:
    states = {r["state"] for r in rows}
    if fail_on == "alert" and "ALERT" in states:
        return 2
    if fail_on == "warn" and states & {"ALERT", "WARN"}:
        return 2
    if fail_on != "never" and states & {"NOT READ", "NO CAP"}:
        return 3
    return 3 if states == {"NOT READ"} else 0


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "cloud-cost-controller-agent"
CREW_KEYS = {'limits_fail_on': ('--fail-on', 'check')}


def _read_crew_keys(path):
    """Read `key: value` lines above the first `## ` heading of a .crew/ file. Missing file: no keys."""
    import re as _re
    keys = {}
    try:
        text = read_text(path)
    except FileNotFoundError:
        return keys
    except (OSError, UnicodeDecodeError) as e:
        print(f"note: {path} could not be read, so its answers are not used ({e})", file=sys.stderr)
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
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init")
    c = sub.add_parser("check")
    c.add_argument("config")
    c.add_argument("--json", action="store_true")
    c.add_argument("--fail-on", choices=("never", "warn", "alert"), default="never")
    c.add_argument("--run-commands", action="store_true", help="run the programs that command meters name")
    a = p.parse_args(argv)
    if a.cmd == "init":
        print(json.dumps(EXAMPLE, indent=2))
        return 0
    try:
        config = json.loads(read_text(a.config))
        if not isinstance(config, dict) or not config.get("meters"):
            raise ValueError("no meters in the file, so nothing was checked")
        rows = check(config, commands=a.run_commands)
    except (OSError, ValueError, TypeError, AttributeError) as e:
        print(f"error: {a.config}: {e}", file=sys.stderr)
        return 2
    print(json.dumps(rows, indent=2) if a.json else render(rows))
    return exit_code(rows, a.fail_on)


if __name__ == "__main__":
    sys.exit(main())
