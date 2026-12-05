#!/usr/bin/env python3
"""Fetch a month's public HackerRank Orchestrate starter repo into the local cache.

Uses a shallow, blob-less, sparse git clone so only text + CSV files are downloaded.
Media (images/audio) are pulled lazily with --media or --paths.
Falls back to the GitHub tarball when git is unavailable.

Usage:
  fetch_month.py august
  fetch_month.py june --media
  fetch_month.py august --paths /dataset/media/images/img_001.jpg
  fetch_month.py november --repo https://github.com/interviewstreet/hackerrank-orchestrate-november26
"""
from __future__ import annotations

import argparse
import io
import shutil
import subprocess
import sys
import tarfile
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import emit, month_cache_dir, month_config  # noqa: E402

GIT_TIMEOUT = 600


def run_git(args: list[str], cwd: Path | None = None) -> str:
    proc = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, timeout=GIT_TIMEOUT)
    if proc.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} failed: {proc.stderr.strip()}")
    return proc.stdout.strip()


def git_fetch(repo: str, branch: str, dest: Path, patterns: list[str], refresh: bool) -> str:
    if refresh and dest.exists():
        shutil.rmtree(dest)
    if not (dest / ".git").exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists():
            shutil.rmtree(dest)
        run_git(["clone", "--depth", "1", "--filter=blob:none", "--sparse", "--branch", branch, repo, str(dest)])
        current: list[str] = []
    else:
        try:
            current = run_git(["sparse-checkout", "list"], cwd=dest).splitlines()
        except RuntimeError:
            current = []
    wanted = sorted(set(current) | set(patterns))
    run_git(["sparse-checkout", "set", "--no-cone", *wanted], cwd=dest)
    return run_git(["rev-parse", "HEAD"], cwd=dest)


def tarball_fetch(repo: str, branch: str, dest: Path, refresh: bool) -> str:
    """Download the full repo tarball (fallback when git is missing)."""
    if dest.exists() and not refresh and (dest / "problem_statement.md").exists():
        return "tarball-cached"
    owner_repo = repo.rstrip("/").removesuffix(".git").split("github.com/")[-1]
    url = f"https://codeload.github.com/{owner_repo}/tar.gz/refs/heads/{branch}"
    with urllib.request.urlopen(url, timeout=GIT_TIMEOUT) as resp:  # noqa: S310 (fixed https host)
        payload = resp.read()
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir(parents=True)
    with tarfile.open(fileobj=io.BytesIO(payload), mode="r:gz") as tar:
        for member in tar.getmembers():
            parts = Path(member.name).parts[1:]  # strip "<repo>-<branch>/" prefix
            if not parts or ".." in parts or member.issym() or member.islnk():
                continue
            target = dest.joinpath(*parts)
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
            elif member.isfile():
                target.parent.mkdir(parents=True, exist_ok=True)
                src = tar.extractfile(member)
                if src:
                    target.write_bytes(src.read())
    return "tarball"


def summarize(root: Path) -> dict:
    files = [p for p in root.rglob("*") if p.is_file() and ".git" not in p.parts]
    return {
        "root": str(root),
        "problem_statement": str(root / "problem_statement.md") if (root / "problem_statement.md").exists() else None,
        "readme": str(root / "README.md") if (root / "README.md").exists() else None,
        "other_docs": sorted(str(p) for p in root.glob("*.md") if p.name not in {"problem_statement.md", "README.md", "AGENTS.md", "CLAUDE.md"}),
        "csv_files": sorted(str(p.relative_to(root)) for p in files if p.suffix == ".csv"),
        "file_count": len(files),
    }


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("month")
    ap.add_argument("--repo", help="Override repo URL (for months not yet in the registry)")
    ap.add_argument("--media", action="store_true", help="Also fetch media folders (images/audio)")
    ap.add_argument("--paths", nargs="*", default=[], help="Extra sparse paths to fetch, e.g. /dataset/media/images/img_001.jpg")
    ap.add_argument("--refresh", action="store_true", help="Discard cache and re-download")
    args = ap.parse_args()

    cfg = month_config(args.month)
    repo = args.repo or cfg["repo"]
    dest = month_cache_dir(cfg["month"])
    patterns = list(cfg["sparse_paths"]) + list(args.paths)
    if args.media:
        patterns += cfg.get("media_paths", [])

    method = "git"
    try:
        if shutil.which("git") is None:
            raise FileNotFoundError("git not installed")
        commit = git_fetch(repo, cfg.get("branch", "main"), dest, patterns, args.refresh)
    except (RuntimeError, FileNotFoundError, subprocess.TimeoutExpired) as exc:
        print(f"[fetch_month] git fetch failed ({exc}); falling back to tarball", file=sys.stderr)
        method = "tarball"
        commit = tarball_fetch(repo, cfg.get("branch", "main"), dest, args.refresh)

    info = summarize(dest)
    if not info["problem_statement"]:
        print(f"[fetch_month] WARNING: problem_statement.md not found in {repo}", file=sys.stderr)
    emit({"month": cfg["month"], "repo": repo, "method": method, "commit": commit, "generic": cfg["generic"], **info})
    return 0


if __name__ == "__main__":
    sys.exit(main())
