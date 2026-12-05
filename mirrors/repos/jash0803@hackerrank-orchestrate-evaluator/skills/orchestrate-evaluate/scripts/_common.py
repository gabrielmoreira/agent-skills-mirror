"""Shared helpers for the HackerRank Orchestrate evaluator scripts (stdlib only)."""
from __future__ import annotations

import csv
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

SCRIPTS_DIR = Path(__file__).resolve().parent
SKILL_DIR = SCRIPTS_DIR.parent
REFERENCES_DIR = SKILL_DIR / "references"
REGISTRY_PATH = REFERENCES_DIR / "months.json"

csv.field_size_limit(min(sys.maxsize, 2**31 - 1))

MONTH_ALIASES = {
    "jan": "january", "feb": "february", "mar": "march", "apr": "april",
    "jun": "june", "jul": "july", "aug": "august", "sep": "september",
    "sept": "september", "oct": "october", "nov": "november", "dec": "december",
}
ALL_MONTHS = ["january", "february", "march", "april", "may", "june", "july",
              "august", "september", "october", "november", "december"]


def load_registry() -> dict[str, Any]:
    with REGISTRY_PATH.open(encoding="utf-8") as fh:
        return json.load(fh)


EVAL_FILES = (".orchestrate-eval/", "orchestrate_eval_report.md", "orchestrate_eval_scores.json")


def normalize_month(value: str) -> str:
    """'aug', 'August', 'august26', 'hackerrank-orchestrate-august26' -> 'august'."""
    v = value.strip().lower()
    m = re.search(r"hackerrank[-_]orchestrate[-_]([a-z]+)", v)
    if m:
        v = m.group(1)
    v = re.sub(r"\d+$", "", v)
    return MONTH_ALIASES.get(v, v)


def month_config(month: str, registry: dict[str, Any] | None = None) -> dict[str, Any]:
    """Return the registry entry, or a generic entry for unregistered months."""
    registry = registry or load_registry()
    month = normalize_month(month)
    if month in registry["months"]:
        cfg = dict(registry["months"][month])
        cfg["month"] = month
        cfg["generic"] = False
        return cfg
    if month not in ALL_MONTHS:
        raise SystemExit(f"Unknown month '{month}'. Known: {', '.join(registry['months'])}")
    org = registry["github_org"]
    return {
        "month": month,
        "generic": True,
        "repo": f"https://github.com/{org}/hackerrank-orchestrate-{month}26",
        "branch": "main",
        "title": f"HackerRank Orchestrate ({month.title()} 2026)",
        "domain_summary": "Unregistered edition: read problem_statement.md for the task.",
        "input_file": None,
        "key": None,
        "output_template": None,
        "output_columns": None,
        "sample_files": [],
        "enums": {},
        "required_nonempty": [],
        "rules": [],
        "required_deliverables": [],
        "transcript_paths": ["{root}/log.txt", f"~/hackerrank_orchestrate_{month}26/log.txt"],
        "sparse_paths": ["/*.md", "/dataset/*.csv", "/*/*.csv"],
        "media_paths": ["/dataset/media/", "/dataset/images/"],
    }


def ignore_eval_files(root: Path) -> None:
    """Add the evaluator's own files to the project's .gitignore (git repos only)."""
    try:
        if subprocess.run(["git", "-C", str(root), "rev-parse", "--is-inside-work-tree"], capture_output=True, timeout=10).returncode:
            return
        path = root / ".gitignore"
        text = path.read_text(encoding="utf-8") if path.exists() else ""
        missing = [e for e in EVAL_FILES if e not in text.splitlines()]
        if missing:
            gap = "" if not text else "\n" if text.endswith("\n") else "\n\n"
            with path.open("a", encoding="utf-8") as fh:
                fh.write(gap + "# HackerRank Orchestrate evaluator\n" + "\n".join(missing) + "\n")
    except (OSError, UnicodeDecodeError, subprocess.SubprocessError):
        pass


def cache_root() -> Path:
    base = os.environ.get("ORCHESTRATE_EVAL_CACHE")
    if base:
        return Path(base).expanduser()
    xdg = os.environ.get("XDG_CACHE_HOME")
    return (Path(xdg) if xdg else Path.home() / ".cache") / "orchestrate-eval"


def month_cache_dir(month: str) -> Path:
    return cache_root() / normalize_month(month)


def read_csv(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    """Read a CSV robustly (BOM, quoted multi-line fields). Returns (header, rows)."""
    with Path(path).open(encoding="utf-8-sig", newline="") as fh:
        reader = csv.reader(fh)
        try:
            header = next(reader)
        except StopIteration:
            return [], []
        header = [h.strip() for h in header]
        rows = []
        for raw in reader:
            if not any(cell.strip() for cell in raw):
                continue
            raw = raw + [""] * (len(header) - len(raw))
            row = {header[i]: raw[i] for i in range(len(header))}
            if len(raw) > len(header):
                row["__extra__"] = raw[len(header):]
            rows.append(row)
        return header, rows


def norm_text(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "")).strip().lower()


def find_column(header: list[str], name: str) -> str | None:
    """Case/space-insensitive column lookup ('Product Area' == 'product_area')."""
    target = re.sub(r"[\s_]+", "_", name.strip().lower())
    for h in header:
        if re.sub(r"[\s_]+", "_", h.strip().lower()) == target:
            return h
    return None


def row_keys(cfg: dict[str, Any], rows: list[dict[str, str]], header: list[str]) -> list[str]:
    """Stable key per row according to the month's key mode."""
    key = cfg.get("key") or {}
    if key.get("mode") == "column":
        col = find_column(header, key["column"]) or key["column"]
        return [(r.get(col) or "").strip() for r in rows]
    return [f"row_{i + 1:03d}" for i in range(len(rows))]


def expand_path(p: str, root: Path) -> Path:
    return Path(os.path.expanduser(p.replace("{root}", str(root))))


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def emit(data: Any) -> None:
    print(json.dumps(data, indent=2, ensure_ascii=False))
