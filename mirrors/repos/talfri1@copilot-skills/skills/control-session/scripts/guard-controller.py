#!/usr/bin/env python3
"""GitHub Copilot preToolUse hook enforcing the Control Session read-only boundary.

Allows the Control Session coordinator to:
- Read/search project files and inspect git/GitHub state
- Delegate tasks via subagents (task / runSubagent)
- Manage task state, worktrees, and guarded landing via control-session.py

Blocks the Control Session from directly editing project files or running mutating
shell commands so only isolated Ship Worker subagents modify repository code.
"""

from __future__ import annotations

import json
import re
import shlex
import sys
from pathlib import Path
from typing import Any

CONTROL_DIR_NAME = ".copilot-control"

WRITE_TOOL_PATTERNS = (
    "edit",
    "write",
    "create_file",
    "replace",
    "insert",
    "delete_file",
    "apply_patch",
    "patch",
    "notebook_edit",
)

SHELL_TOOL_NAMES = {
    "execute",
    "bash",
    "shell",
    "terminal",
    "run_in_terminal",
    "powershell",
    "run_command",
}

READONLY_GIT_SUBCOMMANDS = {
    "status",
    "log",
    "diff",
    "show",
    "rev-parse",
    "rev-list",
    "merge-base",
    "describe",
    "ls-files",
    "shortlog",
}

READONLY_GH_SUBCOMMANDS = {
    ("pr", "list"),
    ("pr", "view"),
    ("pr", "status"),
    ("pr", "checks"),
    ("pr", "diff"),
    ("issue", "list"),
    ("issue", "view"),
    ("issue", "status"),
    ("run", "list"),
    ("run", "view"),
}

READONLY_SIMPLE_BINS = {
    "ls",
    "pwd",
    "cat",
    "head",
    "tail",
    "wc",
    "rg",
    "grep",
    "find",
    "tree",
    "stat",
    "which",
    "echo",
}

SHELL_METACHAR_RE = re.compile(r"(?:[;&|><`]|\$\()")


def deny(reason: str) -> dict[str, str]:
    return {
        "permissionDecision": "deny",
        "permissionDecisionReason": reason,
    }


def allow() -> dict[str, Any]:
    return {}


def parse_tool_args(raw: Any) -> dict[str, Any]:
    if isinstance(raw, dict):
        return raw
    if isinstance(raw, str):
        try:
            parsed = json.loads(raw)
            return parsed if isinstance(parsed, dict) else {"raw": raw}
        except json.JSONDecodeError:
            return {"raw": raw}
    return {}


def is_control_dir_path(path_str: str) -> bool:
    if not path_str:
        return False
    parts = Path(path_str.replace("\\", "/")).parts
    if ".." in parts:
        return False
    return CONTROL_DIR_NAME in parts


def is_write_tool(tool_name: str) -> bool:
    lower = tool_name.lower()
    if lower in SHELL_TOOL_NAMES:
        return False
    return any(pat in lower for pat in WRITE_TOOL_PATTERNS)


def is_shell_tool(tool_name: str) -> bool:
    lower = tool_name.lower()
    if lower in SHELL_TOOL_NAMES:
        return True
    return lower.endswith(("/execute", "/bash", "/shell", "/run_in_terminal", "/terminal"))


def extract_target_paths(args: dict[str, Any]) -> list[str]:
    paths: list[str] = []
    for key in ("path", "filePath", "file_path", "targetFile", "TargetFile", "filename", "file"):
        val = args.get(key)
        if isinstance(val, str) and val.strip():
            paths.append(val.strip())
    return paths


def is_allowed_shell_command(command: str) -> tuple[bool, str]:
    cmd = command.strip()
    if not cmd:
        return False, "Empty shell command is not permitted in Control Session."

    # Reject shell chaining, redirection, pipes, or subshells that could hide writes
    if SHELL_METACHAR_RE.search(cmd):
        return (
            False,
            "Shell redirection, pipes, or command chaining are blocked in Control Session. "
            "Run a single read-only command, call control-session.py directly, or delegate to Ship Worker.",
        )

    try:
        tokens = shlex.split(cmd)
    except ValueError as exc:
        return False, f"Unparseable shell command blocked by Control Session guard: {exc}"

    if not tokens:
        return False, "Empty shell command is not permitted."

    exe = Path(tokens[0]).name

    # Allow invoking control-session.py directly or via python/python3
    if exe in {"python", "python3"} and len(tokens) >= 2:
        script_name = Path(tokens[1]).name
        if script_name == "control-session.py":
            return True, ""
    if exe == "control-session.py":
        return True, ""

    # Allow strictly read-only git inspection commands
    if exe == "git" and len(tokens) >= 2:
        # Skip optional `-C <dir>` prefix
        idx = 1
        while idx + 1 < len(tokens) and tokens[idx] == "-C":
            idx += 2
        if idx < len(tokens):
            sub = tokens[idx]
            if sub in READONLY_GIT_SUBCOMMANDS:
                return True, ""
            if sub == "worktree" and idx + 1 < len(tokens) and tokens[idx + 1] == "list":
                return True, ""
            if sub == "branch" and not any(
                flag in tokens[idx + 1 :] for flag in ("-d", "-D", "-m", "-M", "-c", "-C", "--delete", "--move")
            ):
                # Allow `git branch`, `git branch -a`, `git branch --list`, etc. (no positional create)
                positional = [t for t in tokens[idx + 1 :] if not t.startswith("-")]
                if not positional:
                    return True, ""
        return (
            False,
            f"Mutating git command {cmd!r} is blocked in Control Session. "
            "Delegate implementation to Ship Worker or use control-session.py land after captain approval.",
        )

    # Allow strictly read-only gh inspection commands
    if exe == "gh" and len(tokens) >= 3:
        if (tokens[1], tokens[2]) in READONLY_GH_SUBCOMMANDS:
            return True, ""
        return (
            False,
            f"Mutating GitHub CLI command {cmd!r} is blocked in Control Session. "
            "Use control-session.py land --strategy pr after captain approval.",
        )

    # Allow simple read-only inspection binaries (excluding `find -delete` / `-exec`)
    if exe in READONLY_SIMPLE_BINS:
        if exe == "find" and any(f in tokens[1:] for f in ("-delete", "-exec", "-execdir", "-ok")):
            return False, "Mutating `find` flags (-delete/-exec) are blocked in Control Session."
        return True, ""

    return (
        False,
        f"Command {cmd!r} is blocked by Control Session read-only guard. "
        "Delegate code changes or build/test execution to Ship Worker in an isolated worktree.",
    )


def evaluate_event(event: dict[str, Any]) -> dict[str, Any]:
    tool_name = str(event.get("toolName") or event.get("tool_name") or "").strip()
    if not tool_name:
        return allow()

    args = parse_tool_args(event.get("toolArgs") or event.get("tool_input"))

    if is_write_tool(tool_name):
        paths = extract_target_paths(args)
        if paths and all(is_control_dir_path(p) for p in paths):
            return allow()
        return deny(
            f"Control Session is read-only over project files (blocked tool: {tool_name}). "
            "Dispatch a Ship Worker subagent in an isolated git worktree via control-session.py dispatch."
        )

    if is_shell_tool(tool_name):
        cmd = str(args.get("command") or args.get("cmd") or args.get("input") or "")
        ok, reason = is_allowed_shell_command(cmd)
        return allow() if ok else deny(reason)

    return allow()


def main() -> int:
    raw = sys.stdin.read().strip()
    if not raw:
        print(json.dumps(allow()))
        return 0
    try:
        event = json.loads(raw)
        if not isinstance(event, dict):
            raise ValueError("Hook payload must be a JSON object.")
        decision = evaluate_event(event)
    except Exception as exc:
        # Fail closed on malformed payloads
        decision = deny(f"Control Session guard failed closed on invalid hook payload: {exc}")
    print(json.dumps(decision))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
