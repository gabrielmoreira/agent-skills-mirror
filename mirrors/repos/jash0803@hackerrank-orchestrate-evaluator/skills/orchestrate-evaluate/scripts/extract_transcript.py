#!/usr/bin/env python3
"""Normalize the contest log.txt into one markdown file of participant turns for the transcript judge.

The log has one block per turn: ## [timestamp] title / User Prompt / Agent Response Summary / Actions / Context.
May and June share one log file, so with --month, turns whose repo_root names another month's repo are left out.
A log without these blocks is kept verbatim (clipped).

Usage:
  extract_transcript.py --month may --out .orchestrate-eval/transcript.md LOG_TXT
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import ALL_MONTHS, emit, normalize_month  # noqa: E402

SECRET_RE = re.compile(r"(sk-[A-Za-z0-9_\-]{16,}|sk-ant-[A-Za-z0-9_\-]{16,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|"
                       r"AIza[0-9A-Za-z_\-]{30,}|xox[abp]-[A-Za-z0-9\-]{10,})")


def clean(text: str) -> str:
    text = re.sub(r"<system-reminder>.*?</system-reminder>", "", text, flags=re.S)
    text = re.sub(r"<command-name>(.*?)</command-name>\s*<command-message>.*?</command-message>\s*<command-args>(.*?)</command-args>",
                  lambda m: f"{m.group(1)} {m.group(2)}".strip(), text, flags=re.S)
    return SECRET_RE.sub("[REDACTED]", text).strip()


def clip(s: str, n: int) -> str:
    return s if len(s) <= n else s[:n] + f" …[+{len(s) - n} chars]"


def other_month(block: str, month: str | None) -> bool:
    """True if the turn was logged from a different month's contest repo."""
    m = re.search(r"^repo_root=(.+)$", block, re.M)
    if not (month and m):
        return False
    folder = re.split(r"[/\\]", m.group(1).strip().rstrip("/\\"))[-1]
    logged = normalize_month(folder)
    return logged in ALL_MONTHS and logged != month


def parse_log(path: Path, month: str | None) -> tuple[list[dict], int]:
    """Return the participant turns and how many turns from other months were left out."""
    text = path.read_text(encoding="utf-8", errors="ignore")
    if not re.search(r"^## \[", text, re.M):
        raw = clip(clean(text), 60000)
        return ([{"source": path.name, "timestamp": "", "user": raw, "assistant": "", "actions": ""}] if raw else []), 0
    turns, skipped = [], 0
    for block in re.split(r"\n(?=## \[)", "\n" + text):
        m = re.match(r"\s*## \[([^\]]+)\]\s*(.*)", block)
        if not m:
            continue
        ts, title = m.group(1), m.group(2).strip()
        if title.upper().startswith(("ONBOARDING COMPLETE", "SESSION START")):
            continue
        if other_month(block, month):
            skipped += 1
            continue
        up = re.search(r"User Prompt[^\n]*:\s*\n(.*?)(?=\n(?:Agent Response Summary|Actions|Context)\s*:|\Z)", block, re.S)
        ar = re.search(r"Agent Response Summary\s*:\s*\n(.*?)(?=\n(?:Actions|Context)\s*:|\Z)", block, re.S)
        ac = re.search(r"Actions\s*:\s*\n(.*?)(?=\nContext\s*:|\Z)", block, re.S)
        user = clean(up.group(1)) if up else clean(block)
        turns.append({"source": path.name, "timestamp": ts, "title": title, "user": user,
                      "assistant": clean(ar.group(1)) if ar else "", "actions": clean(ac.group(1)) if ac else ""})
    return turns, skipped


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("log", help="path to log.txt")
    ap.add_argument("--month")
    ap.add_argument("--out", required=True)
    ap.add_argument("--max-assistant", type=int, default=600, help="chars of assistant text kept per turn")
    ap.add_argument("--max-user", type=int, default=4000, help="chars of participant text kept per turn (long pastes are clipped)")
    args = ap.parse_args()

    log = Path(args.log).expanduser()
    month = normalize_month(args.month) if args.month else None
    turns, skipped = parse_log(log, month) if log.exists() else ([], 0)

    lines = ["# Participant ↔ AI transcript (normalized)",
             f"Turns: {len(turns)}. Only the participant's own prompts are evidence of how they directed the AI; "
             "assistant excerpts and actions are context.", ""]
    for i, t in enumerate(turns, 1):
        lines.append(f"## Turn {i} — {t['source']} — {t.get('timestamp', '')}" + (f" — {t['title']}" if t.get("title") else ""))
        lines.append("**Participant:**\n" + "\n".join("> " + ln for ln in clip(t["user"], args.max_user).splitlines()))
        if t.get("assistant"):
            lines.append("**AI (excerpt):** " + clip(t["assistant"].strip().replace("\n", " "), args.max_assistant))
        if t.get("actions"):
            lines.append("**Actions:**\n" + clip(t["actions"].strip(), 800))
        lines.append("")
    out = Path(args.out).expanduser()
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(lines), encoding="utf-8")
    user_chars = sum(len(t["user"]) for t in turns)
    emit({"out": str(out), "turns": len(turns), "participant_chars": user_chars,
          "avg_prompt_chars": round(user_chars / max(1, len(turns))), "empty": not turns,
          "other_month_turns_skipped": skipped})
    return 0


if __name__ == "__main__":
    sys.exit(main())
