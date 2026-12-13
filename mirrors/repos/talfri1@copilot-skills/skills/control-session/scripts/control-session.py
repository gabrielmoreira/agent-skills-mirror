#!/usr/bin/env python3
"""Zero-dependency state ledger, git worktree manager, and watcher for Copilot Control Session.

Manages isolated git worktrees, restart-proof on-disk state (.copilot-control/state.json),
scout reports, open captain decisions, and zero-token health/progress reconciliation.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

CONTROL_DIR_NAME = ".copilot-control"
STATE_FILE_NAME = "state.json"
DECISIONS_FILE_NAME = "decisions.md"
REPORTS_DIR_NAME = "reports"
WORKTREES_DIR_NAME = "worktrees"
SCHEMA_VERSION = 1

VALID_MODES = {"ship", "scout"}
VALID_STATUSES = {"dispatched", "running", "blocked", "ready", "landed", "dropped"}


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def run_git(
    args: list[str],
    cwd: Path,
    check: bool = True,
) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        cwd=str(cwd),
        text=True,
        capture_output=True,
        check=check,
    )


def get_repo_root(start: Path | None = None) -> Path:
    cwd = start or Path.cwd()
    res = run_git(["rev-parse", "--show-toplevel"], cwd=cwd, check=False)
    if res.returncode != 0:
        raise SystemExit(f"Error: {cwd} is not inside a git repository.")
    return Path(res.stdout.strip()).resolve()


def get_default_branch(repo_root: Path) -> str:
    res = run_git(["symbolic-ref", "refs/remotes/origin/HEAD"], cwd=repo_root, check=False)
    if res.returncode == 0:
        ref = res.stdout.strip()
        if ref.startswith("refs/remotes/origin/"):
            return ref.removeprefix("refs/remotes/origin/")
    for candidate in ("main", "master"):
        chk = run_git(["rev-parse", "--verify", f"refs/heads/{candidate}"], cwd=repo_root, check=False)
        if chk.returncode == 0:
            return candidate
    cur = run_git(["rev-parse", "--abbrev-ref", "HEAD"], cwd=repo_root, check=False)
    return cur.stdout.strip() or "main"


def slugify(text: str, max_len: int = 36) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    slug = slug[:max_len].strip("-")
    return slug or f"task-{int(time.time())}"


def control_dir(repo_root: Path) -> Path:
    return repo_root / CONTROL_DIR_NAME


def state_path(repo_root: Path) -> Path:
    return control_dir(repo_root) / STATE_FILE_NAME


def decisions_path(repo_root: Path) -> Path:
    return control_dir(repo_root) / DECISIONS_FILE_NAME


def reports_dir(repo_root: Path) -> Path:
    return control_dir(repo_root) / REPORTS_DIR_NAME


def worktrees_dir(repo_root: Path) -> Path:
    return control_dir(repo_root) / WORKTREES_DIR_NAME


def load_state(repo_root: Path) -> dict[str, Any]:
    sp = state_path(repo_root)
    if not sp.exists():
        return {
            "version": SCHEMA_VERSION,
            "default_branch": get_default_branch(repo_root),
            "branch_prefix": "cs/",
            "updated_at": now_iso(),
            "tasks": {},
        }
    try:
        return json.loads(sp.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise SystemExit(f"Error: corrupt state file {sp}: {exc}") from exc


def save_state(repo_root: Path, state: dict[str, Any]) -> None:
    cdir = control_dir(repo_root)
    cdir.mkdir(parents=True, exist_ok=True)
    state["updated_at"] = now_iso()
    sp = state_path(repo_root)
    tmp = sp.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(state, indent=2, sort_keys=False) + "\n", encoding="utf-8")
    os.replace(tmp, sp)


def ensure_git_exclude(repo_root: Path) -> bool:
    """Add .copilot-control/ to .git/info/exclude so local control state stays untracked."""
    res = run_git(["rev-parse", "--git-common-dir"], cwd=repo_root, check=False)
    if res.returncode != 0:
        return False
    git_dir = Path(res.stdout.strip())
    if not git_dir.is_absolute():
        git_dir = (repo_root / git_dir).resolve()
    exclude_file = git_dir / "info" / "exclude"
    exclude_file.parent.mkdir(parents=True, exist_ok=True)
    entry = f"{CONTROL_DIR_NAME}/"
    existing = exclude_file.read_text(encoding="utf-8") if exclude_file.exists() else ""
    if any(line.strip() == entry for line in existing.splitlines()):
        return False
    prefix = "" if not existing or existing.endswith("\n") else "\n"
    exclude_file.write_text(
        f"{existing}{prefix}# Copilot Control Session local state & worktrees\n{entry}\n",
        encoding="utf-8",
    )
    return True


def list_live_worktrees(repo_root: Path) -> dict[str, dict[str, str]]:
    """Parse `git worktree list --porcelain` into {resolved_path: {branch, head}}."""
    res = run_git(["worktree", "list", "--porcelain"], cwd=repo_root, check=False)
    if res.returncode != 0:
        return {}
    worktrees: dict[str, dict[str, str]] = {}
    current_path: str | None = None
    current_meta: dict[str, str] = {}
    for line in res.stdout.splitlines() + [""]:
        if not line.strip():
            if current_path:
                worktrees[str(Path(current_path).resolve())] = current_meta
            current_path = None
            current_meta = {}
            continue
        if line.startswith("worktree "):
            current_path = line.removeprefix("worktree ").strip()
        elif line.startswith("HEAD "):
            current_meta["head"] = line.removeprefix("HEAD ").strip()
        elif line.startswith("branch "):
            current_meta["branch"] = line.removeprefix("branch ").strip().removeprefix("refs/heads/")
    return worktrees


def latest_worktree_mtime(wt_path: Path) -> float | None:
    """Return most recent mtime of non-.git files in worktree (zero-token activity signal)."""
    if not wt_path.exists():
        return None
    latest: float | None = None
    for root, dirs, files in os.walk(wt_path):
        dirs[:] = [d for d in dirs if d not in {".git", "node_modules", ".venv", "__pycache__", "dist", "build"}]
        for fname in files:
            fpath = Path(root) / fname
            try:
                mtime = fpath.stat().st_mtime
            except OSError:
                continue
            if latest is None or mtime > latest:
                latest = mtime
    return latest


def inspect_task(
    repo_root: Path,
    task: dict[str, Any],
    live_worktrees: dict[str, dict[str, str]],
    stale_minutes: int,
) -> dict[str, Any]:
    """Reconcile a single task entry against live git/filesystem state without LLM tokens."""
    mode = task.get("mode", "ship")
    status = task.get("status", "dispatched")
    anomalies: list[str] = []
    info: dict[str, Any] = {
        "id": task["id"],
        "mode": mode,
        "title": task.get("title", ""),
        "status": status,
        "branch": task.get("branch"),
        "worktree": task.get("worktree"),
        "report": task.get("report"),
        "pr": task.get("pr"),
        "summary": task.get("summary", ""),
        "decision": task.get("decision"),
        "commits_ahead": 0,
        "dirty_files": 0,
        "minutes_since_activity": None,
        "anomalies": anomalies,
    }

    if mode == "ship":
        wt_rel = task.get("worktree")
        wt_abs = (repo_root / wt_rel).resolve() if wt_rel else None
        wt_exists = bool(wt_abs and wt_abs.exists() and str(wt_abs) in live_worktrees)

        if status not in {"landed", "dropped"} and not wt_exists:
            anomalies.append("MISSING_WORKTREE")
        elif wt_exists and wt_abs is not None:
            st = run_git(["status", "--porcelain"], cwd=wt_abs, check=False)
            dirty_lines = [ln for ln in st.stdout.splitlines() if ln.strip()]
            info["dirty_files"] = len(dirty_lines)

            base = task.get("base_branch") or get_default_branch(repo_root)
            rev = run_git(["rev-list", "--count", f"{base}..HEAD"], cwd=wt_abs, check=False)
            if rev.returncode == 0 and rev.stdout.strip().isdigit():
                info["commits_ahead"] = int(rev.stdout.strip())

            mtime = latest_worktree_mtime(wt_abs)
            if mtime is not None:
                mins = round((time.time() - mtime) / 60.0, 1)
                info["minutes_since_activity"] = mins
                if status in {"dispatched", "running"} and mins >= stale_minutes:
                    anomalies.append(f"STALE({int(mins)}m)")

            if status == "ready" and info["dirty_files"] > 0:
                anomalies.append("DIRTY_READY")
            if status == "ready" and info["commits_ahead"] == 0 and info["dirty_files"] == 0:
                anomalies.append("NO_CHANGES")
    elif mode == "scout":
        rep_rel = task.get("report")
        rep_abs = (repo_root / rep_rel) if rep_rel else None
        if status == "ready" and (not rep_abs or not rep_abs.exists()):
            anomalies.append("MISSING_REPORT")

    if task.get("decision"):
        anomalies.append("NEEDS_DECISION")

    return info


def cmd_init(args: argparse.Namespace) -> int:
    repo_root = get_repo_root()
    cdir = control_dir(repo_root)
    cdir.mkdir(parents=True, exist_ok=True)
    reports_dir(repo_root).mkdir(parents=True, exist_ok=True)
    worktrees_dir(repo_root).mkdir(parents=True, exist_ok=True)

    dp = decisions_path(repo_root)
    if not dp.exists():
        dp.write_text("# Open Captain Decisions\n\n_No open decisions._\n", encoding="utf-8")

    state = load_state(repo_root)
    if args.branch_prefix:
        state["branch_prefix"] = args.branch_prefix
    if args.default_branch:
        state["default_branch"] = args.default_branch
    save_state(repo_root, state)

    excluded = ensure_git_exclude(repo_root)
    result = {
        "ok": True,
        "repo_root": str(repo_root),
        "control_dir": str(cdir),
        "default_branch": state["default_branch"],
        "branch_prefix": state["branch_prefix"],
        "git_exclude_added": excluded,
    }
    print(json.dumps(result, indent=2))
    return 0


def cmd_dispatch(args: argparse.Namespace) -> int:
    repo_root = get_repo_root()
    state = load_state(repo_root)
    ensure_git_exclude(repo_root)

    mode = args.mode
    if mode not in VALID_MODES:
        raise SystemExit(f"Error: invalid mode {mode!r} (expected ship or scout)")

    base_id = slugify(args.id or args.title)
    task_id = base_id
    suffix = 2
    while task_id in state["tasks"]:
        task_id = f"{base_id}-{suffix}"
        suffix += 1

    base_branch = args.base or state.get("default_branch") or get_default_branch(repo_root)
    prefix = args.branch_prefix or state.get("branch_prefix", "cs/")

    task: dict[str, Any] = {
        "id": task_id,
        "mode": mode,
        "title": args.title,
        "status": "dispatched",
        "base_branch": base_branch,
        "created_at": now_iso(),
        "updated_at": now_iso(),
        "branch": None,
        "worktree": None,
        "report": None,
        "pr": None,
        "summary": "",
        "decision": None,
    }

    if mode == "ship":
        branch = f"{prefix}{task_id}"
        wt_rel = Path(CONTROL_DIR_NAME) / WORKTREES_DIR_NAME / task_id
        wt_abs = repo_root / wt_rel
        wt_abs.parent.mkdir(parents=True, exist_ok=True)

        # Ensure base branch exists
        chk = run_git(["rev-parse", "--verify", base_branch], cwd=repo_root, check=False)
        if chk.returncode != 0:
            raise SystemExit(f"Error: base ref {base_branch!r} not found.")

        res = run_git(["worktree", "add", "-b", branch, str(wt_abs), base_branch], cwd=repo_root, check=False)
        if res.returncode != 0:
            raise SystemExit(f"Error creating worktree: {res.stderr.strip()}")

        task["branch"] = branch
        task["worktree"] = wt_rel.as_posix()
    else:
        reports_dir(repo_root).mkdir(parents=True, exist_ok=True)
        rep_rel = Path(CONTROL_DIR_NAME) / REPORTS_DIR_NAME / f"{task_id}.md"
        task["report"] = rep_rel.as_posix()

    state["tasks"][task_id] = task
    save_state(repo_root, state)

    output = dict(task)
    if task["worktree"]:
        output["worktree_abs"] = str((repo_root / task["worktree"]).resolve())
    if task["report"]:
        output["report_abs"] = str((repo_root / task["report"]).resolve())
    print(json.dumps(output, indent=2))
    return 0


def sync_decisions_file(repo_root: Path, state: dict[str, Any]) -> None:
    lines = ["# Open Captain Decisions", ""]
    open_items = [
        t for t in state.get("tasks", {}).values()
        if t.get("decision") and t.get("status") not in {"landed", "dropped"}
    ]
    if not open_items:
        lines.append("_No open decisions._")
    else:
        for t in open_items:
            lines.append(f"- **{t['id']}** ({t['mode']}, `{t['status']}`): {t['decision']}")
    dp = decisions_path(repo_root)
    dp.parent.mkdir(parents=True, exist_ok=True)
    dp.write_text("\n".join(lines) + "\n", encoding="utf-8")


def cmd_update(args: argparse.Namespace) -> int:
    repo_root = get_repo_root()
    state = load_state(repo_root)
    task = state["tasks"].get(args.task_id)
    if not task:
        raise SystemExit(f"Error: unknown task {args.task_id!r}")

    if args.status:
        if args.status not in VALID_STATUSES:
            raise SystemExit(f"Error: invalid status {args.status!r}")
        task["status"] = args.status
    if args.summary is not None:
        task["summary"] = args.summary
    if args.pr is not None:
        task["pr"] = args.pr
    if args.clear_decision:
        task["decision"] = None
    elif args.decision is not None:
        task["decision"] = args.decision

    task["updated_at"] = now_iso()
    save_state(repo_root, state)
    sync_decisions_file(repo_root, state)
    print(json.dumps(task, indent=2))
    return 0


def cmd_report(args: argparse.Namespace) -> int:
    repo_root = get_repo_root()
    state = load_state(repo_root)
    task = state["tasks"].get(args.task_id)
    if not task:
        raise SystemExit(f"Error: unknown task {args.task_id!r}")

    rep_rel = task.get("report") or (Path(CONTROL_DIR_NAME) / REPORTS_DIR_NAME / f"{args.task_id}.md").as_posix()
    task["report"] = rep_rel
    rep_abs = repo_root / rep_rel
    rep_abs.parent.mkdir(parents=True, exist_ok=True)

    if args.file:
        content = Path(args.file).read_text(encoding="utf-8")
    else:
        content = sys.stdin.read()

    rep_abs.write_text(content, encoding="utf-8")
    task["updated_at"] = now_iso()
    if args.mark_ready:
        task["status"] = "ready"
    save_state(repo_root, state)
    print(json.dumps({"ok": True, "task_id": args.task_id, "report": rep_rel, "bytes": len(content)}, indent=2))
    return 0


def format_status_table(items: list[dict[str, Any]], brief: bool = False) -> str:
    if not items:
        return "Control Session: no tracked tasks. Ready for dispatch."

    active = [i for i in items if i["status"] not in {"landed", "dropped"}]
    done = [i for i in items if i["status"] in {"landed", "dropped"}]
    decisions = [i for i in active if i.get("decision")]

    lines: list[str] = []
    if brief:
        lines.append(
            f"Control Session: {len(active)} active, {len(decisions)} decision(s), {len(done)} archived."
        )
        for i in active:
            flags = f" [{', '.join(i['anomalies'])}]" if i["anomalies"] else ""
            git_info = f" +{i['commits_ahead']}c/{i['dirty_files']}d" if i["mode"] == "ship" else ""
            lines.append(f"  - {i['id']} ({i['mode']}/{i['status']}{git_info}){flags}: {i['title']}")
        return "\n".join(lines)

    lines.append(f"Control Session Bearings ({len(active)} active, {len(done)} archived)")
    lines.append("")
    if active:
        lines.append("| ID | Mode | Status | Git (+commits/dirty) | Flags | Title |")
        lines.append("|---|---|---|---|---|---|")
        for i in active:
            git_col = f"+{i['commits_ahead']} / {i['dirty_files']} dirty" if i["mode"] == "ship" else (i["report"] or "-")
            flags = ", ".join(i["anomalies"]) if i["anomalies"] else "-"
            lines.append(f"| `{i['id']}` | {i['mode']} | `{i['status']}` | {git_col} | {flags} | {i['title']} |")
    else:
        lines.append("_No active tasks._")

    if decisions:
        lines.append("")
        lines.append("Open Captain Decisions:")
        for i in decisions:
            lines.append(f"- `{i['id']}`: {i['decision']}")

    return "\n".join(lines)


def cmd_status(args: argparse.Namespace) -> int:
    repo_root = get_repo_root()
    state = load_state(repo_root)
    live_wt = list_live_worktrees(repo_root)
    items = [
        inspect_task(repo_root, task, live_wt, stale_minutes=args.stale_minutes)
        for task in state.get("tasks", {}).values()
    ]
    if not args.all:
        visible = [i for i in items if i["status"] not in {"landed", "dropped"}]
    else:
        visible = items

    if args.json:
        print(json.dumps({"repo_root": str(repo_root), "tasks": visible}, indent=2))
    else:
        print(format_status_table(items if args.all else items, brief=args.brief))
    return 0


def cmd_watch(args: argparse.Namespace) -> int:
    repo_root = get_repo_root()
    prev_snapshot: str | None = None
    while True:
        state = load_state(repo_root)
        live_wt = list_live_worktrees(repo_root)
        items = [
            inspect_task(repo_root, task, live_wt, stale_minutes=args.stale_minutes)
            for task in state.get("tasks", {}).values()
            if task.get("status") not in {"landed", "dropped"}
        ]
        # Snapshot omits volatile fractional minutes_since_activity so we only print on real state change
        stable = [
            {k: v for k, v in item.items() if k != "minutes_since_activity"}
            for item in items
        ]
        snapshot = json.dumps(stable, sort_keys=True)
        if snapshot != prev_snapshot:
            print(f"[{now_iso()}]")
            print(format_status_table(items, brief=True))
            sys.stdout.flush()
            prev_snapshot = snapshot
        if args.once:
            return 0
        time.sleep(args.interval)


def cmd_land(args: argparse.Namespace) -> int:
    repo_root = get_repo_root()
    state = load_state(repo_root)
    task = state["tasks"].get(args.task_id)
    if not task:
        raise SystemExit(f"Error: unknown task {args.task_id!r}")
    if task.get("mode") != "ship":
        raise SystemExit(f"Error: task {args.task_id!r} is a scout task and cannot be landed.")

    wt_rel = task.get("worktree")
    wt_abs = (repo_root / wt_rel).resolve() if wt_rel else None
    if not wt_abs or not wt_abs.exists():
        raise SystemExit(f"Error: worktree for {args.task_id!r} does not exist.")

    st = run_git(["status", "--porcelain"], cwd=wt_abs, check=False)
    if st.stdout.strip():
        raise SystemExit(f"Error: worktree {wt_rel} has uncommitted changes. Commit or clean before landing.")

    base = task.get("base_branch") or state.get("default_branch") or get_default_branch(repo_root)
    branch = task["branch"]
    rev = run_git(["rev-list", "--count", f"{base}..{branch}"], cwd=repo_root, check=False)
    ahead = int(rev.stdout.strip()) if rev.returncode == 0 and rev.stdout.strip().isdigit() else 0
    if ahead == 0:
        raise SystemExit(f"Error: branch {branch!r} has 0 commits ahead of {base!r}.")

    plan: dict[str, Any] = {
        "task_id": args.task_id,
        "strategy": args.strategy,
        "branch": branch,
        "base": base,
        "commits_ahead": ahead,
        "dry_run": args.dry_run,
    }

    if args.dry_run:
        print(json.dumps(plan, indent=2))
        return 0

    if args.strategy == "merge":
        # Verify main repo working tree is clean before merging
        root_st = run_git(["status", "--porcelain"], cwd=repo_root, check=False)
        if root_st.stdout.strip():
            raise SystemExit("Error: primary repository working tree is dirty; refusing to merge.")
        cur = run_git(["rev-parse", "--abbrev-ref", "HEAD"], cwd=repo_root, check=False).stdout.strip()
        if cur != base:
            raise SystemExit(f"Error: primary repo is on {cur!r}, expected base branch {base!r}.")
        merge_res = run_git(["merge", "--no-ff", branch, "-m", f"Merge {branch}: {task['title']}"], cwd=repo_root, check=False)
        if merge_res.returncode != 0:
            raise SystemExit(f"Error merging {branch}: {merge_res.stderr.strip()}")
        task["status"] = "landed"
        task["updated_at"] = now_iso()
        save_state(repo_root, state)
        plan["merged"] = True
        print(json.dumps(plan, indent=2))
        return 0

    if args.strategy == "pr":
        push_res = run_git(["push", "-u", "origin", branch], cwd=wt_abs, check=False)
        if push_res.returncode != 0:
            raise SystemExit(f"Error pushing {branch}: {push_res.stderr.strip()}")
        pr_title = args.title or task["title"]
        pr_body = args.body or task.get("summary") or f"Dispatched via Copilot Control Session (`{args.task_id}`)."
        gh_res = subprocess.run(
            ["gh", "pr", "create", "--base", base, "--head", branch, "--title", pr_title, "--body", pr_body],
            cwd=str(wt_abs),
            text=True,
            capture_output=True,
            check=False,
        )
        if gh_res.returncode != 0:
            raise SystemExit(f"Error creating PR via gh: {gh_res.stderr.strip()}")
        pr_url = gh_res.stdout.strip().splitlines()[-1]
        task["pr"] = pr_url
        task["status"] = "landed"
        task["updated_at"] = now_iso()
        save_state(repo_root, state)
        plan["pr_url"] = pr_url
        print(json.dumps(plan, indent=2))
        return 0

    raise SystemExit(f"Error: unknown strategy {args.strategy!r}")


def cmd_cleanup(args: argparse.Namespace) -> int:
    repo_root = get_repo_root()
    state = load_state(repo_root)
    task = state["tasks"].get(args.task_id)
    if not task:
        raise SystemExit(f"Error: unknown task {args.task_id!r}")

    wt_rel = task.get("worktree")
    wt_abs = (repo_root / wt_rel).resolve() if wt_rel else None
    branch = task.get("branch")

    if wt_abs and wt_abs.exists():
        st = run_git(["status", "--porcelain"], cwd=wt_abs, check=False)
        if st.stdout.strip() and not args.force:
            raise SystemExit(
                f"Error: worktree {wt_rel} has uncommitted changes. Re-run with --force to discard."
            )
        if task.get("status") not in {"landed", "dropped"} and not args.force:
            raise SystemExit(
                f"Error: task {args.task_id!r} has status {task.get('status')!r} (not landed/dropped). "
                "Re-run with --force to discard."
            )
        rm_args = ["worktree", "remove"]
        if args.force:
            rm_args.append("--force")
        rm_args.append(str(wt_abs))
        rm_res = run_git(rm_args, cwd=repo_root, check=False)
        if rm_res.returncode != 0:
            raise SystemExit(f"Error removing worktree: {rm_res.stderr.strip()}")

    branch_deleted = False
    if args.delete_branch and branch:
        flag = "-D" if args.force else "-d"
        del_res = run_git(["branch", flag, branch], cwd=repo_root, check=False)
        if del_res.returncode == 0:
            branch_deleted = True

    if task.get("status") not in {"landed", "dropped"}:
        task["status"] = "dropped"
    task["updated_at"] = now_iso()
    save_state(repo_root, state)
    sync_decisions_file(repo_root, state)

    print(
        json.dumps(
            {
                "ok": True,
                "task_id": args.task_id,
                "worktree_removed": bool(wt_rel),
                "branch_deleted": branch_deleted,
                "status": task["status"],
            },
            indent=2,
        )
    )
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="control-session.py",
        description="Deterministic state, worktree, and watcher CLI for Copilot Control Session.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_init = sub.add_parser("init", help="Initialize .copilot-control/ state directory and git exclude.")
    p_init.add_argument("--branch-prefix", default=None, help="Branch prefix for ship tasks (default: cs/).")
    p_init.add_argument("--default-branch", default=None, help="Default base branch (auto-detected if omitted).")
    p_init.set_defaults(func=cmd_init)

    p_disp = sub.add_parser("dispatch", help="Register a task and (for ship mode) create an isolated git worktree.")
    p_disp.add_argument("--mode", choices=["ship", "scout"], required=True)
    p_disp.add_argument("--title", required=True, help="Short human-readable task title.")
    p_disp.add_argument("--id", default=None, help="Optional explicit task slug.")
    p_disp.add_argument("--base", default=None, help="Base branch for ship worktree.")
    p_disp.add_argument("--branch-prefix", default=None, help="Override branch prefix.")
    p_disp.set_defaults(func=cmd_dispatch)

    p_upd = sub.add_parser("update", help="Update a task's status, summary, PR URL, or open decision.")
    p_upd.add_argument("task_id")
    p_upd.add_argument("--status", choices=sorted(VALID_STATUSES), default=None)
    p_upd.add_argument("--summary", default=None)
    p_upd.add_argument("--pr", default=None)
    p_upd.add_argument("--decision", default=None, help="Record an open decision requiring captain input.")
    p_upd.add_argument("--clear-decision", action="store_true", help="Clear any open decision on this task.")
    p_upd.set_defaults(func=cmd_update)

    p_rep = sub.add_parser("report", help="Persist a scout investigation report to .copilot-control/reports/.")
    p_rep.add_argument("task_id")
    p_rep.add_argument("--file", default=None, help="Read report markdown from file instead of stdin.")
    p_rep.add_argument("--mark-ready", action="store_true", help="Also transition task status to ready.")
    p_rep.set_defaults(func=cmd_report)

    p_st = sub.add_parser("status", help="Reconcile disk state against live git worktrees (zero-token).")
    p_st.add_argument("--json", action="store_true", help="Output structured JSON.")
    p_st.add_argument("--brief", action="store_true", help="Compact digest suitable for sessionStart hooks.")
    p_st.add_argument("--all", action="store_true", help="Include landed and dropped tasks.")
    p_st.add_argument("--stale-minutes", type=int, default=20, help="Minutes without file activity before STALE.")
    p_st.set_defaults(func=cmd_status)

    p_watch = sub.add_parser("watch", help="Zero-token watcher loop emitting updates only on state changes.")
    p_watch.add_argument("--interval", type=int, default=15, help="Poll interval in seconds.")
    p_watch.add_argument("--once", action="store_true", help="Run one reconciliation pass and exit.")
    p_watch.add_argument("--stale-minutes", type=int, default=20)
    p_watch.set_defaults(func=cmd_watch)

    p_land = sub.add_parser("land", help="Guarded landing of a completed ship task via local merge or PR.")
    p_land.add_argument("task_id")
    p_land.add_argument("--strategy", choices=["pr", "merge"], required=True)
    p_land.add_argument("--dry-run", action="store_true", help="Verify preflight checks without mutating git/GitHub.")
    p_land.add_argument("--title", default=None, help="PR title override.")
    p_land.add_argument("--body", default=None, help="PR body override.")
    p_land.set_defaults(func=cmd_land)

    p_clean = sub.add_parser("cleanup", help="Safely remove a task's worktree (and optionally its branch).")
    p_clean.add_argument("task_id")
    p_clean.add_argument("--force", action="store_true", help="Force removal even if dirty or unlanded.")
    p_clean.add_argument("--delete-branch", action="store_true", help="Also delete the local task branch.")
    p_clean.set_defaults(func=cmd_cleanup)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return int(args.func(args))


if __name__ == "__main__":
    raise SystemExit(main())
