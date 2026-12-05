#!/usr/bin/env python3
"""Auto-detect a participant's submission: month, code, output.csv and chat transcript.

Run from (or point --root at) the participant's project folder. Prints JSON and writes
<root>/.orchestrate-eval/detect.json. Outside .orchestrate-eval/, only .gitignore may change (to list these files).

Usage:
  detect.py [--root DIR] [--month august] [--code-zip code.zip] [--output out.csv] [--transcript log.txt]
"""
from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import (ALL_MONTHS, emit, expand_path, ignore_eval_files, load_registry, month_config,  # noqa: E402
                     normalize_month, read_csv, write_json)

SOURCE_EXT = {".py", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".go", ".rs", ".java", ".kt", ".rb",
              ".cs", ".cpp", ".c", ".h", ".swift", ".php", ".scala", ".sh", ".ipynb", ".yaml", ".yml",
              ".toml", ".json", ".md", ".txt", ".prompt", ".j2", ".jinja", ".sql"}
SKIP_DIRS = {".git", "node_modules", ".venv", "venv", "env", "__pycache__", ".mypy_cache", ".pytest_cache",
             ".orchestrate-eval", "dist", "build", ".next", ".idea", ".vscode", "site-packages", ".ruff_cache",
             "media", "images", "audio", "evidence", "data"}
MAX_SCAN = 20000


def walk(root: Path):
    count = 0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith(".")]
        for f in filenames:
            count += 1
            if count > MAX_SCAN:
                return
            yield Path(dirpath) / f


def safe_extract(zip_path: Path, dest: Path) -> Path:
    dest.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path) as zf:
        for info in zf.infolist():
            name = info.filename
            if name.startswith("__MACOSX/") or ".." in Path(name).parts or Path(name).is_absolute():
                continue
            target = dest / name
            if info.is_dir():
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(zf.read(info))
    # unwrap a single top-level folder
    entries = [p for p in dest.iterdir() if not p.name.startswith(".")]
    return entries[0] if len(entries) == 1 and entries[0].is_dir() else dest


def month_votes(root: Path, registry: dict) -> dict[str, list[str]]:
    votes: dict[str, list[str]] = {}

    def vote(month: str, why: str) -> None:
        month = normalize_month(month)
        if month in ALL_MONTHS and why not in votes.get(month, []):
            votes.setdefault(month, []).append(why)

    try:
        remotes = subprocess.run(["git", "-C", str(root), "remote", "-v"], capture_output=True, text=True, timeout=10).stdout
        for m in re.finditer(r"hackerrank[-_]orchestrate[-_]([a-z]+)\d*", remotes, re.I):
            vote(m.group(1), f"git remote mentions hackerrank-orchestrate-{m.group(1)}")
    except (OSError, subprocess.SubprocessError):
        pass
    m = re.search(r"hackerrank[-_]orchestrate[-_]([a-z]+)", root.name, re.I)
    if m:
        vote(m.group(1), f"folder name {root.name}")
    ps = root / "problem_statement.md"
    if ps.exists():
        head = ps.read_text(encoding="utf-8", errors="ignore")[:400].lower()
        for month, cfg in registry["months"].items():
            if cfg["title"].lower() in head:
                vote(month, f"problem_statement.md title '{cfg['title']}'")
    for month, cfg in registry["months"].items():
        cols = [c.lower() for c in cfg["output_columns"]]
        for csv_path in (root / "output.csv", root / cfg["output_template"]):
            if csv_path.exists():
                header, _ = read_csv(csv_path)
                if [h.lower() for h in header] == cols:
                    vote(month, f"{csv_path.relative_to(root)} header matches {month} schema")
    home = Path.home()
    for d in home.glob("hackerrank_orchestrate_*"):
        if (d / "log.txt").exists():
            m = re.match(r"hackerrank_orchestrate_([a-z]+)", d.name)
            if m:
                vote(m.group(1), f"transcript log exists at {d}/log.txt (weak signal)")
    return votes


def find_outputs(root: Path, cfg: dict | None) -> list[dict]:
    found = []
    for p in walk(root):
        if p.suffix.lower() != ".csv" or p.name.lower().startswith("sample"):
            continue
        if cfg and any(p == root / sf for sf in cfg.get("sample_files", [])):
            continue
        try:
            header, rows = read_csv(p)
        except (UnicodeDecodeError, OSError):
            continue
        filled = 0
        if cfg and cfg.get("output_columns"):
            if [h.lower() for h in header] != [c.lower() for c in cfg["output_columns"]]:
                continue
            judged_cols = [c for c in cfg["output_columns"] if c in (cfg.get("required_nonempty") or [])]
            filled = sum(1 for r in rows if any((r.get(c) or "").strip() for c in judged_cols))
        elif "output" not in p.name.lower():
            continue
        found.append({"path": str(p), "rows": len(rows), "filled_rows": filled, "header": header,
                      "is_template_path": bool(cfg and cfg.get("output_template") and p == root / cfg["output_template"])})
    found.sort(key=lambda d: (-d["filled_rows"], d["is_template_path"], len(d["path"])))
    return found


def find_transcript(root: Path, cfg: dict | None) -> list[dict]:
    """The contest log.txt, at the location the month's instructions give."""
    for p in (cfg or {}).get("transcript_paths", ["{root}/log.txt"]):
        path = expand_path(p, root)
        if path.exists():
            return [{"kind": "log_txt", "path": str(path)}]
    return []


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", default=".")
    ap.add_argument("--month")
    ap.add_argument("--code-zip")
    ap.add_argument("--output")
    ap.add_argument("--transcript", help="path to log.txt")
    args = ap.parse_args()

    root = Path(args.root).expanduser().resolve()
    work = root / ".orchestrate-eval"
    registry = load_registry()

    code_root = root
    code_zip = Path(args.code_zip).expanduser().resolve() if args.code_zip else (root / "code.zip" if (root / "code.zip").exists() else None)
    if code_zip:
        code_root = safe_extract(code_zip, work / "code_zip")

    votes = month_votes(code_root, registry)
    if code_root != root:
        for k, v in month_votes(root, registry).items():
            votes.setdefault(k, []).extend(v)
    ranked = sorted(votes.items(), key=lambda kv: -sum(0.3 if "weak" in w else 1 for w in kv[1]))
    month = normalize_month(args.month) if args.month else (ranked[0][0] if ranked else None)
    cfg = month_config(month, registry) if month else None

    outputs = [{"path": str(Path(args.output).expanduser().resolve()), "explicit": True}] if args.output else find_outputs(root, cfg)
    transcripts = ([{"kind": "explicit", "path": str(Path(args.transcript).expanduser().resolve())}]
                   if args.transcript else find_transcript(root, cfg))

    all_files = list(walk(code_root))
    sources = [p for p in all_files if p.suffix.lower() in SOURCE_EXT and p.suffix.lower() not in {".md", ".txt", ".json"}]
    rel_paths = {p.relative_to(code_root).as_posix() for p in all_files}
    deliverables = {}
    for d in (cfg or {}).get("required_deliverables", []):
        hit = next((r for r in sorted(rel_paths) if r == d or r.endswith("/" + d)), None)
        if hit and (code_root / hit).stat().st_size == 0:
            hit = f"EMPTY:{hit}"
        deliverables[d] = hit

    missing = []
    if not month:
        missing.append("month")
    if not outputs:
        missing.append("output_csv")
    if not transcripts:
        missing.append("transcript")
    if not sources:
        missing.append("code")

    result = {
        "root": str(root),
        "work_dir": str(work),
        "month": month,
        "month_confidence": "explicit" if args.month else ("high" if ranked and len(ranked) == 1 else ("medium" if ranked else "none")),
        "month_candidates": [{"month": m, "evidence": e} for m, e in ranked],
        "registered": bool(cfg and not cfg["generic"]),
        "code": {"root": str(code_root), "from_zip": str(code_zip) if code_zip else None,
                 "source_files": len(sources), "sample": [str(p.relative_to(code_root)) for p in sources[:40]]},
        "required_deliverables": deliverables,
        "output_csv_candidates": outputs[:5],
        "transcript_candidates": transcripts,
        "missing": missing,
    }
    write_json(work / "detect.json", result)
    ignore_eval_files(root)
    emit(result)
    return 0


if __name__ == "__main__":
    sys.exit(main())
