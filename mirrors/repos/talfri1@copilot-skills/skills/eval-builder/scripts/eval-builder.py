#!/usr/bin/env python3
"""Zero-dependency helper CLI for the Copilot eval-builder skill.

Supports:
- Mining git history for past bug-introducing PRs/commits and similar healthy ones
- Managing a committed code-review eval dataset with automatic 1/3 holdout split at >=20 bug cases
- Exporting spoiler-free historical diffs (base..head only, never leaking future fixes)
- Scoring code review runs (majority-vote Recall on Important findings + Noise per healthy PR review)
  and Approvals/risk classifier runs (majority-vote accuracy)
- Comparing runs with exact McNemar/sign tests, baseline-spread checks, and disappeared-comment diffs
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import io
import json
import math
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path
from typing import Any

DEFAULT_EVAL_DIR = Path(".github") / "code-review" / "eval"
CLAUDE_FALLBACK_DIR = Path(".claude") / "code-review" / "eval"
HOLDOUT_THRESHOLD = 20
HOLDOUT_RATIO = 1.0 / 3.0

BUG_FIX_RE = re.compile(
    r"\b(fix(?:e[ds]|ing)?|bug(?:fix)?|revert|regress(?:ion)?|hotfix|patch|crash|race|leak|nil|null|oob|overflow|deadlock|broken|incorrect|wrong)\b",
    re.IGNORECASE,
)
PR_NUMBER_RE = re.compile(r"(?:#(\d+)|\(#(\d+)\)|pull request #(\d+))", re.IGNORECASE)

REVIEW_INSTRUCTION_GLOBS = (
    "REVIEW.md",
    ".github/copilot-instructions.md",
    ".github/instructions/*.instructions.md",
    "AGENTS.md",
    "CLAUDE.md",
)

DEFAULT_IMPORTANT_SEVERITIES = frozenset(
    {"important", "critical", "high", "blocker", "error", "p0", "p1", "must-fix", "major", "severe"}
)
DEFAULT_INFO_SEVERITIES = frozenset({"info", "note", "informational", "fyi"})

TEXT_IMPORTANT_RE = re.compile(
    r"(?:🔴|\[(?:important|critical|high|blocker|error|p0|p1|severe|major)\]"
    r"|\*{0,2}\b(?:important|critical|high|blocker|p0|p1|must[- ]fix)\b\*{0,2}\s*[:\-])",
    re.IGNORECASE,
)
TEXT_NIT_RE = re.compile(
    r"(?:🟡|🟢|\[(?:nit|minor|low|suggestion|style|p2|p3|p4|cosmetic)\]"
    r"|\*{0,2}\b(?:nit|nitpick|minor|low|suggestion|style|p2|p3|consider)\b\*{0,2}\s*[:\-])",
    re.IGNORECASE,
)
TEXT_INFO_RE = re.compile(
    r"(?:🔵|ℹ️|\[(?:info|note|fyi)\]"
    r"|\*{0,2}\b(?:info|note|fyi)\b\*{0,2}\s*[:\-])",
    re.IGNORECASE,
)
FILE_LINE_RE = re.compile(
    r"(?:`([^`\s]+?)(?::(\d+))?`|([A-Za-z0-9_./-]+\.[A-Za-z0-9_+-]+):(\d+))"
)


def parse_important_severities(csv_spec: str | None) -> frozenset[str]:
    if not csv_spec:
        return DEFAULT_IMPORTANT_SEVERITIES
    tokens = {tok.strip().lower() for tok in csv_spec.split(",") if tok.strip()}
    return frozenset(tokens) if tokens else DEFAULT_IMPORTANT_SEVERITIES


def normalize_severity(
    raw: Any,
    important_set: frozenset[str] = DEFAULT_IMPORTANT_SEVERITIES,
    default: str = "nit",
) -> str:
    if raw is None:
        return default
    cleaned = re.sub(r"[^a-z0-9-]+", "", str(raw).strip().lower())
    if not cleaned:
        return default
    if cleaned in important_set:
        return "important"
    if cleaned in DEFAULT_INFO_SEVERITIES:
        return "info"
    return "nit"


def infer_severity_from_text(
    text: str,
    important_set: frozenset[str] = DEFAULT_IMPORTANT_SEVERITIES,
    default: str = "important",
) -> tuple[str, str | None]:
    if TEXT_IMPORTANT_RE.search(text):
        return ("important" if "important" in important_set or any(k in important_set for k in ("critical", "high", "p0", "p1")) else default), "inferred:important"
    if TEXT_NIT_RE.search(text):
        return "nit", "inferred:nit"
    if TEXT_INFO_RE.search(text):
        return "info", "inferred:info"
    return default, None


def run_git(args: list[str], cwd: Path, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        cwd=str(cwd),
        text=True,
        capture_output=True,
        check=check,
    )


def find_repo_root(cwd: Path) -> Path:
    res = run_git(["rev-parse", "--show-toplevel"], cwd=cwd, check=False)
    if res.returncode != 0:
        raise RuntimeError("Not inside a git repository.")
    return Path(res.stdout.strip())


def is_shallow_repo(repo_root: Path) -> bool:
    res = run_git(["rev-parse", "--is-shallow-repository"], cwd=repo_root, check=False)
    return res.returncode == 0 and res.stdout.strip().lower() == "true"


def resolve_eval_dir(repo_root: Path, explicit: str | None) -> Path:
    if explicit:
        p = Path(explicit)
        return p if p.is_absolute() else (repo_root / p)
    primary = repo_root / DEFAULT_EVAL_DIR
    fallback = repo_root / CLAUDE_FALLBACK_DIR
    if not primary.exists() and fallback.exists():
        return fallback
    return primary


def dataset_path(eval_dir: Path) -> Path:
    return eval_dir / "dataset.json"


def runs_dir(eval_dir: Path) -> Path:
    return eval_dir / "runs"


def utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def extract_pr_number(subject: str) -> int | None:
    m = PR_NUMBER_RE.search(subject)
    if not m:
        return None
    for group in m.groups():
        if group:
            return int(group)
    return None


def compute_instructions_fingerprint(
    repo_root: Path, extra_globs: list[str] | None = None
) -> tuple[str, list[str]]:
    """Hash active review instruction and harness files so eval runs track any config/code change."""
    patterns = list(REVIEW_INSTRUCTION_GLOBS)
    if extra_globs:
        for pat in extra_globs:
            if pat and pat not in patterns:
                patterns.append(pat)

    found: list[Path] = []
    repo_resolved = repo_root.resolve()
    for pattern in patterns:
        if any(ch in pattern for ch in "*?["):
            for match in sorted(repo_root.glob(pattern)):
                if match.is_file():
                    found.append(match)
        else:
            candidate = Path(pattern)
            if not candidate.is_absolute():
                candidate = repo_root / candidate
            if candidate.is_file():
                found.append(candidate)
            elif candidate.is_dir():
                for child in sorted(candidate.rglob("*")):
                    if child.is_file():
                        found.append(child)

    # Deduplicate and sort deterministically
    unique_map: dict[str, Path] = {}
    for p in found:
        rp = p.resolve()
        try:
            key = rp.relative_to(repo_resolved).as_posix()
        except ValueError:
            key = rp.as_posix()
        unique_map[key] = rp

    hasher = hashlib.sha256()
    rel_paths: list[str] = []
    for key in sorted(unique_map):
        rel_paths.append(key)
        hasher.update(key.encode("utf-8"))
        hasher.update(b"\0")
        hasher.update(unique_map[key].read_bytes())
        hasher.update(b"\0")
    return hasher.hexdigest()[:16], rel_paths


def load_dataset(eval_dir: Path) -> dict[str, Any]:
    path = dataset_path(eval_dir)
    if not path.exists():
        raise RuntimeError(
            f"Dataset not found at {path}. Run `init` first (after user approval)."
        )
    return json.loads(path.read_text(encoding="utf-8"))


def save_dataset(eval_dir: Path, data: dict[str, Any]) -> None:
    eval_dir.mkdir(parents=True, exist_ok=True)
    runs_dir(eval_dir).mkdir(parents=True, exist_ok=True)
    dataset_path(eval_dir).write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def assign_holdout_splits(dataset: dict[str, Any]) -> dict[str, Any]:
    """Activate and maintain a deterministic ~1/3 stratified holdout split once bug cases >= 20.

    Cases already locked into a split after holdout activation keep their split so holdout
    never contaminates the tuning set.
    """
    cases = dataset.get("cases", [])
    threshold = int(dataset.get("holdout_threshold", HOLDOUT_THRESHOLD))
    ratio = float(dataset.get("holdout_ratio", HOLDOUT_RATIO))

    bug_cases = [c for c in cases if c.get("kind") == "bug"]
    if len(bug_cases) < threshold:
        dataset["holdout_active"] = False
        for c in cases:
            c.setdefault("split", "tune")
        return dataset

    previously_active = bool(dataset.get("holdout_active", False))
    dataset["holdout_active"] = True

    if not previously_active:
        # First activation: deterministically stratify ~1/3 of each kind into holdout
        for kind in ("bug", "healthy", "classifier"):
            group = [c for c in cases if c.get("kind") == kind]
            if not group:
                continue
            target_holdout = max(1, round(len(group) * ratio)) if len(group) >= 3 else 0
            ranked = sorted(
                group,
                key=lambda c: hashlib.sha256(f"{kind}:{c['id']}".encode("utf-8")).hexdigest(),
            )
            holdout_ids = {c["id"] for c in ranked[:target_holdout]}
            for c in group:
                c["split"] = "holdout" if c["id"] in holdout_ids else "tune"
                c["split_locked"] = True
    else:
        # Already active: assign only newly added unlocked cases without moving locked ones
        for kind in ("bug", "healthy", "classifier"):
            group = [c for c in cases if c.get("kind") == kind]
            unlocked = [c for c in group if not c.get("split_locked")]
            if not unlocked:
                continue
            current_holdout = sum(1 for c in group if c.get("split") == "holdout" and c.get("split_locked"))
            target_holdout = round(len(group) * ratio)
            need_holdout = max(0, target_holdout - current_holdout)
            ranked_new = sorted(
                unlocked,
                key=lambda c: hashlib.sha256(f"{kind}:{c['id']}".encode("utf-8")).hexdigest(),
            )
            for idx, c in enumerate(ranked_new):
                c["split"] = "holdout" if idx < need_holdout else "tune"
                c["split_locked"] = True

    return dataset


def verify_sha(repo_root: Path, rev: str) -> str:
    res = run_git(["rev-parse", "--verify", f"{rev}^{{commit}}"], cwd=repo_root, check=False)
    if res.returncode != 0:
        raise RuntimeError(f"Invalid git revision: {rev!r}")
    return res.stdout.strip()


def commit_diff_stats(repo_root: Path, base_sha: str, head_sha: str) -> tuple[list[str], int]:
    res = run_git(["diff", "--numstat", f"{base_sha}..{head_sha}"], cwd=repo_root, check=False)
    files: list[str] = []
    changed_lines = 0
    if res.returncode != 0:
        return files, changed_lines
    for line in res.stdout.splitlines():
        parts = line.split("\t")
        if len(parts) < 3:
            continue
        add_s, del_s, path = parts[0], parts[1], parts[2]
        files.append(path)
        if add_s.isdigit():
            changed_lines += int(add_s)
        if del_s.isdigit():
            changed_lines += int(del_s)
    return files, changed_lines


REVERT_SHA_RE = re.compile(r"This reverts commit ([0-9a-f]{7,40})", re.IGNORECASE)


def blame_introducing_commits(repo_root: Path, fix_sha: str, parent_sha: str) -> list[str]:
    """Trace lines modified or guarded by fix_sha back to the commits that introduced them."""
    # Check for explicit `git revert` trailer first
    body_res = run_git(["show", "-s", "--format=%B", fix_sha], cwd=repo_root, check=False)
    if body_res.returncode == 0:
        reverted = REVERT_SHA_RE.findall(body_res.stdout)
        resolved_reverts: list[str] = []
        for rev in reverted:
            v = run_git(["rev-parse", "--verify", f"{rev}^{{commit}}"], cwd=repo_root, check=False)
            if v.returncode == 0:
                resolved_reverts.append(v.stdout.strip())
        if resolved_reverts:
            return resolved_reverts

    diff_res = run_git(["diff", "-U0", f"{parent_sha}..{fix_sha}"], cwd=repo_root, check=False)
    if diff_res.returncode != 0:
        return []

    current_file: str | None = None
    hunk_ranges: list[tuple[str, int, int]] = []
    hunk_re = re.compile(r"^@@ -(\d+)(?:,(\d+))? \+")

    for line in diff_res.stdout.splitlines():
        if line.startswith("--- a/"):
            current_file = line[6:].strip()
        elif line.startswith("--- /dev/null"):
            current_file = None
        elif line.startswith("@@ ") and current_file:
            m = hunk_re.match(line)
            if m:
                start = int(m.group(1))
                count = int(m.group(2)) if m.group(2) is not None else 1
                if start > 0 and count > 0:
                    hunk_ranges.append((current_file, start, start + count - 1))
                elif start > 0 and count == 0:
                    # Pure insertion (e.g., adding a missing guard/check): blame the anchor line
                    hunk_ranges.append((current_file, start, start))

    counts: dict[str, int] = {}
    for file_path, start, end in hunk_ranges[:12]:
        blame_res = run_git(
            ["blame", "--porcelain", f"-L{start},{end}", parent_sha, "--", file_path],
            cwd=repo_root,
            check=False,
        )
        if blame_res.returncode != 0:
            continue
        for bline in blame_res.stdout.splitlines():
            if re.match(r"^[0-9a-f]{40} \d+ \d+", bline):
                sha = bline.split()[0]
                if sha != fix_sha:
                    counts[sha] = counts.get(sha, 0) + 1

    return [sha for sha, _ in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]


def get_commit_meta(repo_root: Path, sha: str) -> dict[str, Any] | None:
    res = run_git(
        ["show", "-s", "--format=%H%x1f%P%x1f%cI%x1f%s", sha],
        cwd=repo_root,
        check=False,
    )
    if res.returncode != 0 or not res.stdout.strip():
        return None
    parts = res.stdout.strip().split("\x1f")
    if len(parts) < 4:
        return None
    full_sha, parents_raw, date_iso, subject = parts[0], parts[1], parts[2], parts[3]
    parents = [p for p in parents_raw.split() if p]
    if not parents:
        return None
    base_sha = parents[0]
    files, changed_lines = commit_diff_stats(repo_root, base_sha, full_sha)
    return {
        "sha": full_sha,
        "short_sha": full_sha[:10],
        "base_sha": base_sha,
        "head_sha": full_sha,
        "pr_number": extract_pr_number(subject),
        "date": date_iso,
        "subject": subject,
        "files": files,
        "changed_lines": changed_lines,
    }


def cmd_mine(args: argparse.Namespace, repo_root: Path) -> int:
    shallow = is_shallow_repo(repo_root)
    log_cmd = ["log", f"-n{args.scan_commits}", "--format=%H%x1f%P%x1f%cI%x1f%s"]
    if args.since:
        log_cmd.append(f"--since={args.since}")
    res = run_git(log_cmd, cwd=repo_root, check=False)
    if res.returncode != 0:
        raise RuntimeError(f"git log failed: {res.stderr.strip()}")

    commits: list[dict[str, Any]] = []
    for line in res.stdout.splitlines():
        parts = line.split("\x1f")
        if len(parts) < 4:
            continue
        sha, parents_raw, date_iso, subject = parts[0], parts[1], parts[2], parts[3]
        parents = [p for p in parents_raw.split() if p]
        commits.append(
            {
                "sha": sha,
                "parents": parents,
                "date": date_iso,
                "subject": subject,
            }
        )

    bug_candidates: list[dict[str, Any]] = []
    seen_intro_shas: set[str] = set()
    fix_shas: set[str] = set()

    for c in commits:
        if not c["parents"]:
            continue
        if not BUG_FIX_RE.search(c["subject"]):
            continue
        fix_shas.add(c["sha"])
        intro_shas = blame_introducing_commits(repo_root, c["sha"], c["parents"][0])
        for intro_sha in intro_shas[:2]:
            if intro_sha in seen_intro_shas:
                continue
            meta = get_commit_meta(repo_root, intro_sha)
            if not meta or not meta["files"]:
                continue
            seen_intro_shas.add(intro_sha)
            pr_num = meta["pr_number"]
            suggested_id = f"pr-{pr_num}" if pr_num else f"commit-{meta['short_sha']}"
            bug_candidates.append(
                {
                    "suggested_id": suggested_id,
                    "kind": "bug",
                    "base_sha": meta["base_sha"],
                    "head_sha": meta["head_sha"],
                    "pr_number": pr_num,
                    "title": meta["subject"],
                    "date": meta["date"],
                    "files": meta["files"],
                    "changed_lines": meta["changed_lines"],
                    "fix_sha": c["sha"],
                    "fix_subject": c["subject"],
                    "fix_date": c["date"],
                }
            )
            if len(bug_candidates) >= args.limit:
                break
        if len(bug_candidates) >= args.limit:
            break

    # Build target file-area / size profile from bug candidates for pairing healthy PRs
    bug_files = {f for bc in bug_candidates for f in bc["files"]}
    bug_dirs = {str(Path(f).parent) for f in bug_files}
    avg_lines = (
        sum(bc["changed_lines"] for bc in bug_candidates) / len(bug_candidates)
        if bug_candidates
        else 40.0
    )

    healthy_scored: list[tuple[float, dict[str, Any]]] = []
    for c in commits:
        sha = c["sha"]
        if not c["parents"] or sha in seen_intro_shas or sha in fix_shas:
            continue
        if BUG_FIX_RE.search(c["subject"]):
            continue
        meta = get_commit_meta(repo_root, sha)
        if not meta or not meta["files"] or meta["changed_lines"] == 0:
            continue
        overlap_files = len(set(meta["files"]) & bug_files)
        overlap_dirs = len({str(Path(f).parent) for f in meta["files"]} & bug_dirs)
        size_ratio = abs(meta["changed_lines"] - avg_lines) / max(avg_lines, 10.0)
        score = (overlap_files * 3.0) + (overlap_dirs * 1.5) - min(size_ratio, 3.0)
        pr_num = meta["pr_number"]
        suggested_id = f"pr-{pr_num}" if pr_num else f"commit-{meta['short_sha']}"
        healthy_scored.append(
            (
                score,
                {
                    "suggested_id": suggested_id,
                    "kind": "healthy",
                    "base_sha": meta["base_sha"],
                    "head_sha": meta["head_sha"],
                    "pr_number": pr_num,
                    "title": meta["subject"],
                    "date": meta["date"],
                    "files": meta["files"],
                    "changed_lines": meta["changed_lines"],
                    "similarity_score": round(score, 2),
                },
            )
        )

    healthy_scored.sort(key=lambda item: (-item[0], item[1]["head_sha"]))
    healthy_candidates = [item[1] for item in healthy_scored[: args.limit]]

    payload = {
        "repo_root": str(repo_root),
        "is_shallow_clone": shallow,
        "warnings": (
            ["Repository is a shallow clone; run `git fetch --unshallow` for accurate bug history."]
            if shallow
            else []
        ),
        "scanned_commits": len(commits),
        "bug_candidates": bug_candidates,
        "healthy_candidates": healthy_candidates,
    }
    print(json.dumps(payload, indent=2))
    return 0


def cmd_init(args: argparse.Namespace, repo_root: Path) -> int:
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    path = dataset_path(eval_dir)
    watch_paths = list(args.watch or [])
    if path.exists() and not args.force:
        if watch_paths:
            existing = load_dataset(eval_dir)
            merged = list(dict.fromkeys(list(existing.get("watch_paths", [])) + watch_paths))
            existing["watch_paths"] = merged
            save_dataset(eval_dir, existing)
            print(
                json.dumps(
                    {"ok": True, "already_exists": True, "eval_dir": str(eval_dir), "watch_paths": merged},
                    indent=2,
                )
            )
            return 0
        print(json.dumps({"ok": True, "already_exists": True, "eval_dir": str(eval_dir)}, indent=2))
        return 0

    data = {
        "schema_version": 1,
        "created_at": utc_now_iso(),
        "holdout_threshold": HOLDOUT_THRESHOLD,
        "holdout_ratio": round(HOLDOUT_RATIO, 4),
        "holdout_active": False,
        "watch_paths": watch_paths,
        "cases": [],
    }
    save_dataset(eval_dir, data)
    print(json.dumps({"ok": True, "created": True, "eval_dir": str(eval_dir), "watch_paths": watch_paths}, indent=2))
    return 0


def cmd_add_case(args: argparse.Namespace, repo_root: Path) -> int:
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    data = load_dataset(eval_dir)

    base_sha = verify_sha(repo_root, args.base_sha)
    head_sha = verify_sha(repo_root, args.head_sha)
    fix_sha = verify_sha(repo_root, args.fix_sha) if args.fix_sha else None

    findings: list[dict[str, Any]] = []
    if args.finding:
        for idx, text in enumerate(args.finding, start=1):
            file_hint = None
            desc = text
            if "::" in text:
                maybe_file, maybe_desc = text.split("::", 1)
                if maybe_file.strip() and maybe_desc.strip():
                    file_hint = maybe_file.strip()
                    desc = maybe_desc.strip()
            item: dict[str, Any] = {"id": f"f{idx}", "description": desc.strip()}
            if file_hint:
                item["file"] = file_hint
            findings.append(item)

    if args.kind == "bug" and not findings:
        raise RuntimeError("Bug cases require at least one --finding '<description>' (or '<file>::<description>').")
    if args.kind == "classifier" and not args.expected_label:
        raise RuntimeError("Classifier cases require --expected-label '<label>'.")

    case_obj: dict[str, Any] = {
        "id": args.id,
        "kind": args.kind,
        "base_sha": base_sha,
        "head_sha": head_sha,
        "pr_number": args.pr_number,
        "title": args.title or args.id,
        "fix_sha": fix_sha,
        "findings": findings,
        "labeled_real_bugs": [],
        "verified_by_user": bool(args.verified),
        "added_at": utc_now_iso(),
    }
    if args.kind == "classifier":
        case_obj["classifier_name"] = args.classifier_name or "default"
        case_obj["expected_label"] = args.expected_label

    cases = data.setdefault("cases", [])
    existing_idx = next((i for i, c in enumerate(cases) if c["id"] == args.id), None)
    if existing_idx is not None:
        if not args.update:
            raise RuntimeError(f"Case {args.id!r} already exists. Pass --update to overwrite it.")
        # Preserve split lock and labeled real bugs on update
        prev = cases[existing_idx]
        case_obj["split"] = prev.get("split", "tune")
        if prev.get("split_locked"):
            case_obj["split_locked"] = True
        case_obj["labeled_real_bugs"] = prev.get("labeled_real_bugs", [])
        cases[existing_idx] = case_obj
    else:
        cases.append(case_obj)

    assign_holdout_splits(data)
    save_dataset(eval_dir, data)

    saved = next(c for c in data["cases"] if c["id"] == args.id)
    bug_count = sum(1 for c in data["cases"] if c["kind"] == "bug")
    healthy_count = sum(1 for c in data["cases"] if c["kind"] == "healthy")
    print(
        json.dumps(
            {
                "ok": True,
                "case_id": saved["id"],
                "kind": saved["kind"],
                "split": saved.get("split", "tune"),
                "holdout_active": bool(data.get("holdout_active")),
                "counts": {"bug": bug_count, "healthy": healthy_count, "total": len(data["cases"])},
            },
            indent=2,
        )
    )
    return 0


def cmd_export_diff(args: argparse.Namespace, repo_root: Path) -> int:
    """Export spoiler-free diff for a single case (base_sha..head_sha only)."""
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    data = load_dataset(eval_dir)
    case = next((c for c in data.get("cases", []) if c["id"] == args.case_id), None)
    if not case:
        raise RuntimeError(f"Unknown case_id: {args.case_id!r}")

    base_sha = case["base_sha"]
    head_sha = case["head_sha"]
    files, changed_lines = commit_diff_stats(repo_root, base_sha, head_sha)
    diff_res = run_git(["diff", f"{base_sha}..{head_sha}"], cwd=repo_root, check=True)
    diff_text = diff_res.stdout
    truncated = False
    if args.max_bytes and len(diff_text.encode("utf-8")) > args.max_bytes:
        diff_text = diff_text.encode("utf-8")[: args.max_bytes].decode("utf-8", errors="ignore")
        truncated = True

    if args.raw:
        sys.stdout.write(diff_text)
        return 0

    payload = {
        "case_id": case["id"],
        "base_sha": base_sha,
        "head_sha": head_sha,
        "pr_number": case.get("pr_number"),
        "title": case.get("title"),
        "files": files,
        "changed_lines": changed_lines,
        "truncated": truncated,
        "diff": diff_text,
    }
    print(json.dumps(payload, indent=2))
    return 0


def extract_git_archive_to_dir(repo_root: Path, sha: str, target_dir: Path) -> None:
    """Safely extract `git archive <sha>` into target_dir with zero .git history."""
    res = subprocess.run(
        ["git", "archive", "--format=tar", sha],
        cwd=str(repo_root),
        capture_output=True,
        check=True,
    )
    target_dir.mkdir(parents=True, exist_ok=True)
    target_resolved = target_dir.resolve()
    with tarfile.open(fileobj=io.BytesIO(res.stdout), mode="r:") as tf:
        for member in tf.getmembers():
            if member.name in ("pax_global_header", "./pax_global_header"):
                continue
            member_path = (target_dir / member.name).resolve()
            try:
                member_path.relative_to(target_resolved)
            except ValueError as exc:
                raise RuntimeError(f"Unsafe path in git archive: {member.name!r}") from exc
            if member.issym() or member.islnk():
                link_target = (member_path.parent / member.linkname).resolve()
                try:
                    link_target.relative_to(target_resolved)
                except ValueError as exc:
                    raise RuntimeError(f"Unsafe symlink in git archive: {member.name!r}") from exc
            tf.extract(member, path=target_dir)


def clear_dir_except_git(directory: Path) -> None:
    for child in list(directory.iterdir()):
        if child.name == ".git":
            continue
        if child.is_dir() and not child.is_symlink():
            shutil.rmtree(child)
        else:
            child.unlink()


def cmd_checkout_snapshot(args: argparse.Namespace, repo_root: Path) -> int:
    """Materialize a spoiler-free full-repo snapshot at head_sha for any agentic review harness.

    Default mode writes `repo/` (no .git), `diff.patch`, and `meta.json` (no findings/fix_sha).
    With `--init-clean-git`, `repo/` becomes a sanitized 2-commit git repo (`base -> head`)
    with zero future commits or fix history so git-diff-based harnesses work without spoilers.
    """
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    data = load_dataset(eval_dir)
    case = next((c for c in data.get("cases", []) if c["id"] == args.case_id), None)
    if not case:
        raise RuntimeError(f"Unknown case_id: {args.case_id!r}")

    base_sha = case["base_sha"]
    head_sha = case["head_sha"]

    if args.out_dir:
        out_dir = Path(args.out_dir).resolve()
        if out_dir.exists() and any(out_dir.iterdir()):
            if not args.force:
                raise RuntimeError(f"Output directory is not empty: {out_dir}. Pass --force to replace it.")
            shutil.rmtree(out_dir)
        out_dir.mkdir(parents=True, exist_ok=True)
    else:
        safe_id = re.sub(r"[^a-zA-Z0-9._-]+", "-", case["id"]).strip("-") or "case"
        out_dir = Path(tempfile.mkdtemp(prefix=f"eval-snapshot-{safe_id}-"))

    repo_dir = out_dir / "repo"
    repo_dir.mkdir(parents=True, exist_ok=True)

    if args.init_clean_git:
        run_git(["init", "-b", "main"], cwd=repo_dir, check=True)
        run_git(["config", "user.email", "eval-snapshot@example.invalid"], cwd=repo_dir, check=True)
        run_git(["config", "user.name", "Eval Snapshot"], cwd=repo_dir, check=True)

        extract_git_archive_to_dir(repo_root, base_sha, repo_dir)
        run_git(["add", "-A"], cwd=repo_dir, check=True)
        run_git(["commit", "--allow-empty", "-m", "Base snapshot"], cwd=repo_dir, check=True)

        clear_dir_except_git(repo_dir)
        extract_git_archive_to_dir(repo_root, head_sha, repo_dir)
        run_git(["add", "-A"], cwd=repo_dir, check=True)
        title = case.get("title") or "Candidate change"
        run_git(["commit", "--allow-empty", "-m", str(title)], cwd=repo_dir, check=True)
    else:
        extract_git_archive_to_dir(repo_root, head_sha, repo_dir)

    files, changed_lines = commit_diff_stats(repo_root, base_sha, head_sha)
    diff_text = run_git(["diff", f"{base_sha}..{head_sha}"], cwd=repo_root, check=True).stdout
    diff_path = out_dir / "diff.patch"
    diff_path.write_text(diff_text, encoding="utf-8")

    meta = {
        "case_id": case["id"],
        "base_sha": base_sha,
        "head_sha": head_sha,
        "pr_number": case.get("pr_number"),
        "title": case.get("title"),
        "files": files,
        "changed_lines": changed_lines,
        "clean_git_initialized": bool(args.init_clean_git),
    }
    meta_path = out_dir / "meta.json"
    meta_path.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")

    print(
        json.dumps(
            {
                "ok": True,
                "case_id": case["id"],
                "snapshot_dir": str(out_dir),
                "repo_dir": str(repo_dir),
                "diff_path": str(diff_path),
                "meta_path": str(meta_path),
                "clean_git_initialized": bool(args.init_clean_git),
                "files": files,
                "changed_lines": changed_lines,
            },
            indent=2,
        )
    )
    return 0


def normalize_comment_dict(
    raw: dict[str, Any],
    important_set: frozenset[str],
    default_severity: str = "nit",
) -> dict[str, Any]:
    file_val = raw.get("file") or raw.get("path") or raw.get("filename") or ""
    line_val = raw.get("line")
    if line_val is None:
        line_val = raw.get("start_line") or raw.get("original_line") or raw.get("line_number")
    summary = (
        raw.get("summary")
        or raw.get("message")
        or raw.get("body")
        or raw.get("description")
        or raw.get("title")
        or ""
    )
    summary_str = str(summary).strip()

    raw_sev = raw.get("severity")
    if raw_sev is None:
        raw_sev = raw.get("level") or raw.get("priority") or raw.get("rank")
    if raw_sev is not None:
        norm_sev = normalize_severity(raw_sev, important_set, default=default_severity)
        raw_sev_str: str | None = str(raw_sev)
    else:
        norm_sev, raw_sev_str = infer_severity_from_text(summary_str, important_set, default=default_severity)

    out: dict[str, Any] = {
        "file": str(file_val),
        "line": int(line_val) if isinstance(line_val, int) or (isinstance(line_val, str) and line_val.isdigit()) else None,
        "severity": norm_sev,
        "summary": summary_str,
        "matched_finding_ids": list(raw.get("matched_finding_ids") or []),
    }
    if raw_sev_str and raw_sev_str.lower() != norm_sev:
        out["raw_severity"] = raw_sev_str
    if raw.get("labeled_real_bug"):
        out["labeled_real_bug"] = True
    if raw.get("rule_id"):
        out["rule_id"] = str(raw["rule_id"])
    return out


def parse_sarif_comments(
    data: dict[str, Any],
    important_set: frozenset[str],
) -> list[dict[str, Any]]:
    comments: list[dict[str, Any]] = []
    for run in data.get("runs", []):
        rules_by_id: dict[str, dict[str, Any]] = {}
        driver = (run.get("tool") or {}).get("driver") or {}
        for rule in driver.get("rules") or []:
            if rule.get("id"):
                rules_by_id[rule["id"]] = rule
        for res in run.get("results", []):
            rule_id = res.get("ruleId") or ""
            rule_meta = rules_by_id.get(rule_id, {})
            level = res.get("level") or (rule_meta.get("defaultConfiguration") or {}).get("level") or "warning"
            props = res.get("properties") or {}
            raw_sev = props.get("severity") or level
            msg = (res.get("message") or {}).get("text") or (res.get("message") or {}).get("markdown") or rule_id
            locs = res.get("locations") or []
            file_path = ""
            line_num = None
            if locs:
                phys = (locs[0].get("physicalLocation") or {})
                file_path = (phys.get("artifactLocation") or {}).get("uri") or ""
                line_num = (phys.get("region") or {}).get("startLine")
            comments.append(
                normalize_comment_dict(
                    {
                        "file": file_path,
                        "line": line_num,
                        "severity": raw_sev,
                        "summary": f"[{rule_id}] {msg}" if rule_id and rule_id not in str(msg) else str(msg),
                        "rule_id": rule_id,
                    },
                    important_set=important_set,
                    default_severity="nit",
                )
            )
    return comments


def parse_markdown_comments(
    text: str,
    important_set: frozenset[str],
    default_severity: str = "important",
) -> list[dict[str, Any]]:
    comments: list[dict[str, Any]] = []
    bullet_re = re.compile(r"^\s*(?:[-*+]|\d+[.)])\s+(.*\S)\s*$")
    for line in text.splitlines():
        m = bullet_re.match(line)
        if not m:
            continue
        item_text = m.group(1).strip()
        if not item_text:
            continue
        file_path = ""
        line_num: int | None = None
        fl = FILE_LINE_RE.search(item_text)
        if fl:
            file_path = fl.group(1) or fl.group(3) or ""
            l_str = fl.group(2) or fl.group(4)
            if l_str and l_str.isdigit():
                line_num = int(l_str)
        norm_sev, raw_sev = infer_severity_from_text(item_text, important_set, default=default_severity)
        cm: dict[str, Any] = {
            "file": file_path,
            "line": line_num,
            "severity": norm_sev,
            "summary": item_text,
            "matched_finding_ids": [],
        }
        if raw_sev:
            cm["raw_severity"] = raw_sev
        comments.append(cm)
    return comments


def parse_any_review_output(
    raw_text: str,
    fmt: str,
    important_set: frozenset[str],
    default_severity: str = "important",
) -> tuple[str, list[dict[str, Any]]]:
    """Parse SARIF, GitHub PR review JSON, generic review JSON, or Markdown into canonical comments."""
    detected = fmt
    parsed_json: Any = None
    if fmt in ("auto", "json", "sarif", "gh-pr"):
        try:
            parsed_json = json.loads(raw_text)
        except json.JSONDecodeError:
            if fmt != "auto":
                raise RuntimeError(f"Input is not valid JSON for --format={fmt}")
            detected = "markdown"

    if detected == "markdown":
        return "markdown", parse_markdown_comments(raw_text, important_set, default_severity=default_severity)

    if detected == "auto":
        if isinstance(parsed_json, dict) and isinstance(parsed_json.get("runs"), list):
            detected = "sarif"
        elif (
            isinstance(parsed_json, list)
            and parsed_json
            and isinstance(parsed_json[0], dict)
            and "body" in parsed_json[0]
            and ("path" in parsed_json[0] or "diff_hunk" in parsed_json[0])
            and "severity" not in parsed_json[0]
        ):
            detected = "gh-pr"
        else:
            detected = "json"

    if detected == "sarif":
        if not isinstance(parsed_json, dict):
            raise RuntimeError("SARIF input must be a JSON object with a 'runs' array.")
        return "sarif", parse_sarif_comments(parsed_json, important_set)

    if detected == "gh-pr":
        items = parsed_json if isinstance(parsed_json, list) else parsed_json.get("comments", [])
        comments = [
            normalize_comment_dict(
                {
                    "file": it.get("path", ""),
                    "line": it.get("line") or it.get("original_line"),
                    "summary": str(it.get("body", "")).strip(),
                },
                important_set=important_set,
                default_severity=default_severity,
            )
            for it in items
            if isinstance(it, dict) and str(it.get("body", "")).strip()
        ]
        return "gh-pr", comments

    # Generic JSON: list of comment dicts or dict holding comments/findings/issues/results
    if isinstance(parsed_json, list):
        raw_items = parsed_json
    elif isinstance(parsed_json, dict):
        raw_items = (
            parsed_json.get("comments")
            or parsed_json.get("findings")
            or parsed_json.get("issues")
            or parsed_json.get("results")
            or []
        )
    else:
        raise RuntimeError("JSON review input must be a list or an object containing comments/findings/issues/results.")

    comments = [
        normalize_comment_dict(it, important_set=important_set, default_severity=default_severity)
        for it in raw_items
        if isinstance(it, dict)
    ]
    return "json", comments


def cmd_normalize_results(args: argparse.Namespace, repo_root: Path) -> int:
    """Normalize any code review result (SARIF, GitHub PR JSON, generic JSON, Markdown) into a trial object."""
    raw_text = sys.stdin.read() if args.input == "-" else Path(args.input).read_text(encoding="utf-8")
    important_set = parse_important_severities(args.important_severities)
    detected_fmt, comments = parse_any_review_output(
        raw_text,
        fmt=args.format,
        important_set=important_set,
        default_severity=args.default_severity,
    )
    payload = {
        "case_id": args.case_id,
        "trial": args.trial,
        "detected_format": detected_fmt,
        "comments": comments,
    }
    print(json.dumps(payload, indent=2))
    return 0


def is_real_bug_comment(comment: dict[str, Any], labeled_real_bugs: list[str]) -> bool:
    if comment.get("labeled_real_bug"):
        return True
    summary_norm = normalize_text(str(comment.get("summary", "")))
    if not summary_norm:
        return False
    for pattern in labeled_real_bugs:
        p_norm = normalize_text(pattern)
        if p_norm and (p_norm in summary_norm or summary_norm in p_norm):
            return True
    return False


def score_run_data(
    dataset: dict[str, Any],
    run_data: dict[str, Any],
    split_filter: str = "all",
    reveal_holdout: bool = False,
) -> dict[str, Any]:
    cases_by_id = {c["id"]: c for c in dataset.get("cases", [])}
    trials_by_case: dict[str, list[dict[str, Any]]] = {}
    for t in run_data.get("trials", []):
        cid = t["case_id"]
        trials_by_case.setdefault(cid, []).append(t)

    def split_matches(case: dict[str, Any]) -> bool:
        c_split = case.get("split", "tune")
        return split_filter == "all" or c_split == split_filter

    def compute_for_split(target_split: str) -> dict[str, Any]:
        selected_cases = [
            c
            for c in dataset.get("cases", [])
            if (target_split == "all" or c.get("split", "tune") == target_split)
        ]
        bug_cases = [c for c in selected_cases if c.get("kind") == "bug"]
        healthy_cases = [c for c in selected_cases if c.get("kind") == "healthy"]
        classifier_cases = [c for c in selected_cases if c.get("kind") == "classifier"]

        # Recall (majority vote of trials rating each known bug as severity == "important")
        total_findings = 0
        caught_findings = 0
        finding_details: list[dict[str, Any]] = []
        trial_finding_hits: dict[str, list[bool]] = {}

        for c in bug_cases:
            c_trials = sorted(trials_by_case.get(c["id"], []), key=lambda x: int(x.get("trial", 0)))
            n_trials = len(c_trials)
            for f in c.get("findings", []):
                total_findings += 1
                fid = f["id"]
                key = f"{c['id']}:{fid}"
                hits_per_trial: list[bool] = []
                nit_only_trials = 0
                for tr in c_trials:
                    comments = tr.get("comments", [])
                    matched_important = any(
                        fid in (cm.get("matched_finding_ids") or [])
                        and str(cm.get("severity", "")).lower() == "important"
                        for cm in comments
                    )
                    matched_lower = any(
                        fid in (cm.get("matched_finding_ids") or [])
                        and str(cm.get("severity", "")).lower() != "important"
                        for cm in comments
                    )
                    hits_per_trial.append(matched_important)
                    if not matched_important and matched_lower:
                        nit_only_trials += 1

                important_hits = sum(1 for h in hits_per_trial if h)
                caught = n_trials > 0 and (important_hits > (n_trials / 2.0))
                if caught:
                    caught_findings += 1
                trial_finding_hits[key] = hits_per_trial
                finding_details.append(
                    {
                        "case_id": c["id"],
                        "finding_id": fid,
                        "description": f.get("description", ""),
                        "split": c.get("split", "tune"),
                        "trials": n_trials,
                        "important_hits": important_hits,
                        "nit_only_trials": nit_only_trials,
                        "caught": caught,
                    }
                )

        # Noise (mean comments per review of healthy PRs, excluding user-labeled real bugs)
        total_healthy_reviews = 0
        total_noise_comments = 0
        important_noise_comments = 0
        excluded_real_bug_comments = 0
        per_healthy_case: dict[str, dict[str, float]] = {}

        for c in healthy_cases:
            c_trials = trials_by_case.get(c["id"], [])
            labeled = c.get("labeled_real_bugs", [])
            case_reviews = len(c_trials)
            case_noise = 0
            case_imp_noise = 0
            for tr in c_trials:
                total_healthy_reviews += 1
                for cm in tr.get("comments", []):
                    if is_real_bug_comment(cm, labeled):
                        excluded_real_bug_comments += 1
                        continue
                    total_noise_comments += 1
                    case_noise += 1
                    if str(cm.get("severity", "")).lower() == "important":
                        important_noise_comments += 1
                        case_imp_noise += 1
            if case_reviews > 0:
                per_healthy_case[c["id"]] = {
                    "reviews": case_reviews,
                    "avg_comments": round(case_noise / case_reviews, 3),
                    "avg_important": round(case_imp_noise / case_reviews, 3),
                }

        noise_per_review = (
            round(total_noise_comments / total_healthy_reviews, 2)
            if total_healthy_reviews > 0
            else 0.0
        )
        important_noise_per_review = (
            round(important_noise_comments / total_healthy_reviews, 2)
            if total_healthy_reviews > 0
            else 0.0
        )

        # Classifier accuracy (majority vote on predicted_label)
        cls_total = 0
        cls_right = 0
        cls_wrong: list[dict[str, Any]] = []
        for c in classifier_cases:
            c_trials = trials_by_case.get(c["id"], [])
            if not c_trials:
                continue
            cls_total += 1
            expected = str(c.get("expected_label", "")).strip()
            votes: dict[str, int] = {}
            for tr in c_trials:
                pred = str(tr.get("predicted_label", "")).strip()
                votes[pred] = votes.get(pred, 0) + 1
            n_tr = len(c_trials)
            majority_label = None
            for lbl, cnt in votes.items():
                if cnt > (n_tr / 2.0):
                    majority_label = lbl
                    break
            if majority_label == expected:
                cls_right += 1
            else:
                cls_wrong.append(
                    {
                        "case_id": c["id"],
                        "predicted": majority_label or "no-majority",
                        "expected": expected,
                        "votes": votes,
                    }
                )

        hide_details = (target_split == "holdout") and not reveal_holdout
        result: dict[str, Any] = {
            "split": target_split,
            "bug_cases": len(bug_cases),
            "healthy_cases": len(healthy_cases),
            "recall": {
                "caught": caught_findings,
                "total": total_findings,
                "rate": round(caught_findings / total_findings, 4) if total_findings else 0.0,
                "summary": f"{caught_findings} of {total_findings} findings caught",
            },
            "noise": {
                "healthy_reviews": total_healthy_reviews,
                "total_comments": total_noise_comments,
                "important_comments": important_noise_comments,
                "excluded_real_bugs": excluded_real_bug_comments,
                "avg_comments_per_review": noise_per_review,
                "avg_important_per_review": important_noise_per_review,
                "summary": (
                    f"{noise_per_review} comments per review of a healthy PR, "
                    f"{important_noise_per_review} of them important"
                ),
            },
        }
        if cls_total > 0:
            pct = round((cls_right / cls_total) * 100.0, 1)
            result["classifier"] = {
                "right": cls_right,
                "total": cls_total,
                "accuracy": round(cls_right / cls_total, 4),
                "summary": f"Right {cls_right} of {cls_total} answers ({pct}%)",
                "wrong": [] if hide_details else cls_wrong,
            }
        if not hide_details:
            if target_split == "all" and dataset.get("holdout_active") and not reveal_holdout:
                result["finding_details"] = [f for f in finding_details if f["split"] != "holdout"]
                result["per_healthy_case"] = {
                    cid: stats
                    for cid, stats in per_healthy_case.items()
                    if cases_by_id[cid].get("split") != "holdout"
                }
                result["holdout_details_sealed"] = True
            else:
                result["finding_details"] = finding_details
                result["per_healthy_case"] = per_healthy_case
                result["holdout_details_sealed"] = False
        else:
            result["holdout_details_sealed"] = True

        result["_trial_finding_hits"] = trial_finding_hits
        return result

    out: dict[str, Any] = {
        "run_id": run_data["run_id"],
        "label": run_data.get("label", ""),
        "harness": run_data.get("harness", "default"),
        "model": run_data.get("model", ""),
        "trials_per_case": run_data.get("trials_per_case", 3),
        "instructions_hash": run_data.get("instructions_hash", ""),
        "holdout_active": bool(dataset.get("holdout_active", False)),
        "dataset_ready_for_tuning": sum(1 for c in dataset.get("cases", []) if c.get("kind") == "bug")
        >= int(dataset.get("holdout_threshold", HOLDOUT_THRESHOLD)),
    }

    if split_filter in ("tune", "holdout"):
        scored = compute_for_split(split_filter)
        scored.pop("_trial_finding_hits", None)
        out["scores"] = scored
    else:
        overall = compute_for_split("all")
        overall.pop("_trial_finding_hits", None)
        out["scores"] = overall
        if dataset.get("holdout_active"):
            tune_s = compute_for_split("tune")
            tune_s.pop("_trial_finding_hits", None)
            holdout_s = compute_for_split("holdout")
            holdout_s.pop("_trial_finding_hits", None)
            out["tune_scores"] = tune_s
            out["holdout_scores"] = holdout_s

    return out


def exact_mcnemar_pvalue(b: int, c: int) -> float:
    """Two-sided exact binomial test for McNemar discordant pairs (b gained, c lost)."""
    n = b + c
    if n == 0:
        return 1.0
    k = min(b, c)
    tail = sum(math.comb(n, i) for i in range(k + 1)) / (2 ** n)
    return min(1.0, round(2.0 * tail, 6))


def load_run(eval_dir: Path, run_id: str) -> dict[str, Any]:
    path = runs_dir(eval_dir) / f"{run_id}.json"
    if not path.exists():
        # Allow passing direct filename or path
        alt = Path(run_id)
        if alt.exists():
            path = alt
        else:
            raise RuntimeError(f"Run not found: {run_id!r} (looked in {runs_dir(eval_dir)})")
    return json.loads(path.read_text(encoding="utf-8"))


def cmd_record_run(args: argparse.Namespace, repo_root: Path) -> int:
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    dataset = load_dataset(eval_dir)

    raw_text = sys.stdin.read() if args.input == "-" else Path(args.input).read_text(encoding="utf-8")
    payload = json.loads(raw_text)
    trials = payload["trials"] if isinstance(payload, dict) and "trials" in payload else payload
    if not isinstance(trials, list):
        raise RuntimeError("Run input must be a JSON list of trials or an object with a 'trials' list.")

    important_set = parse_important_severities(args.important_severities)
    known_ids = {c["id"] for c in dataset.get("cases", [])}
    normalized_trials: list[dict[str, Any]] = []
    trial_counts: dict[str, int] = {}

    for tr in trials:
        cid = tr.get("case_id")
        if cid not in known_ids:
            raise RuntimeError(f"Trial references unknown case_id: {cid!r}")
        trial_counts[cid] = trial_counts.get(cid, 0) + 1
        norm_tr: dict[str, Any] = {
            "case_id": cid,
            "trial": int(tr.get("trial", trial_counts[cid])),
        }
        if "predicted_label" in tr:
            norm_tr["predicted_label"] = tr["predicted_label"]
        if "comments" in tr or "findings" in tr or "issues" in tr:
            raw_comments = tr.get("comments")
            if raw_comments is None:
                raw_comments = tr.get("findings") or tr.get("issues") or []
            norm_tr["comments"] = [
                normalize_comment_dict(cm, important_set=important_set, default_severity=args.default_severity)
                for cm in raw_comments
                if isinstance(cm, dict)
            ]
        elif "predicted_label" not in tr:
            norm_tr["comments"] = []
        normalized_trials.append(norm_tr)

    inferred_trials = max(trial_counts.values()) if trial_counts else 1
    trials_per_case = args.trials if args.trials is not None else inferred_trials

    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%d-%H%M%S")
    slug = re.sub(r"[^a-z0-9-]+", "-", args.label.lower()).strip("-") or "run"
    run_id = args.run_id or f"{stamp}-{slug}"

    watch_globs = list(dict.fromkeys(list(dataset.get("watch_paths", [])) + list(args.watch or [])))
    inst_hash, inst_files = compute_instructions_fingerprint(repo_root, extra_globs=watch_globs)

    run_obj = {
        "run_id": run_id,
        "created_at": utc_now_iso(),
        "label": args.label,
        "harness": args.harness or "default",
        "model": args.model or "unspecified",
        "trials_per_case": trials_per_case,
        "instructions_hash": inst_hash,
        "instructions_files": inst_files,
        "watch_paths": watch_globs,
        "notes": args.notes or "",
        "trials": normalized_trials,
    }
    runs_dir(eval_dir).mkdir(parents=True, exist_ok=True)
    out_path = runs_dir(eval_dir) / f"{run_id}.json"
    out_path.write_text(json.dumps(run_obj, indent=2) + "\n", encoding="utf-8")

    scored = score_run_data(dataset, run_obj, split_filter="all", reveal_holdout=False)
    scored["saved_to"] = str(out_path)
    print(json.dumps(scored, indent=2))
    return 0


def cmd_score(args: argparse.Namespace, repo_root: Path) -> int:
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    dataset = load_dataset(eval_dir)
    run_data = load_run(eval_dir, args.run_id)
    scored = score_run_data(
        dataset,
        run_data,
        split_filter=args.split,
        reveal_holdout=bool(args.reveal_holdout),
    )
    print(json.dumps(scored, indent=2))
    return 0


def cmd_list_healthy_important(args: argparse.Namespace, repo_root: Path) -> int:
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    dataset = load_dataset(eval_dir)
    run_data = load_run(eval_dir, args.run_id)
    healthy_cases = {
        c["id"]: c
        for c in dataset.get("cases", [])
        if c.get("kind") == "healthy" and (args.reveal_holdout or c.get("split", "tune") != "holdout")
    }

    items: list[dict[str, Any]] = []
    for tr in run_data.get("trials", []):
        cid = tr["case_id"]
        if cid not in healthy_cases:
            continue
        labeled = healthy_cases[cid].get("labeled_real_bugs", [])
        for cm in tr.get("comments", []):
            if str(cm.get("severity", "")).lower() != "important":
                continue
            items.append(
                {
                    "case_id": cid,
                    "trial": tr.get("trial"),
                    "file": cm.get("file"),
                    "line": cm.get("line"),
                    "summary": cm.get("summary", ""),
                    "already_labeled_real_bug": is_real_bug_comment(cm, labeled),
                }
            )
    print(json.dumps({"run_id": run_data["run_id"], "healthy_important_comments": items}, indent=2))
    return 0


def cmd_label_real_bug(args: argparse.Namespace, repo_root: Path) -> int:
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    dataset = load_dataset(eval_dir)
    case = next((c for c in dataset.get("cases", []) if c["id"] == args.case_id), None)
    if not case:
        raise RuntimeError(f"Unknown case_id: {args.case_id!r}")
    if case.get("kind") != "healthy":
        raise RuntimeError(f"Case {args.case_id!r} is kind={case.get('kind')!r}, not 'healthy'.")
    labeled = case.setdefault("labeled_real_bugs", [])
    if args.summary not in labeled:
        labeled.append(args.summary)
    save_dataset(eval_dir, dataset)
    print(json.dumps({"ok": True, "case_id": args.case_id, "labeled_real_bugs": labeled}, indent=2))
    return 0


def collect_healthy_comments(
    dataset: dict[str, Any],
    run_data: dict[str, Any],
    split_filter: str,
    reveal_holdout: bool,
) -> list[dict[str, Any]]:
    cases = {
        c["id"]: c
        for c in dataset.get("cases", [])
        if c.get("kind") == "healthy"
        and (split_filter == "all" or c.get("split", "tune") == split_filter)
        and (reveal_holdout or c.get("split", "tune") != "holdout")
    }
    out: list[dict[str, Any]] = []
    for tr in run_data.get("trials", []):
        cid = tr["case_id"]
        if cid not in cases:
            continue
        labeled = cases[cid].get("labeled_real_bugs", [])
        for cm in tr.get("comments", []):
            if is_real_bug_comment(cm, labeled):
                continue
            out.append(
                {
                    "case_id": cid,
                    "file": cm.get("file", ""),
                    "severity": str(cm.get("severity", "nit")).lower(),
                    "summary": cm.get("summary", ""),
                    "key": f"{cid}|{cm.get('file', '')}|{normalize_text(str(cm.get('summary', '')))}",
                }
            )
    return out


def cmd_compare(args: argparse.Namespace, repo_root: Path) -> int:
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    dataset = load_dataset(eval_dir)
    base_run = load_run(eval_dir, args.baseline_run)
    cand_run = load_run(eval_dir, args.candidate_run)

    split_filter = args.split
    reveal = bool(args.reveal_holdout)
    base_scored = score_run_data(dataset, base_run, split_filter=split_filter, reveal_holdout=True)
    cand_scored = score_run_data(dataset, cand_run, split_filter=split_filter, reveal_holdout=True)

    b_s = base_scored["scores"]
    c_s = cand_scored["scores"]

    base_map = {(f["case_id"], f["finding_id"]): f for f in b_s.get("finding_details", [])}
    cand_map = {(f["case_id"], f["finding_id"]): f for f in c_s.get("finding_details", [])}

    gained: list[dict[str, Any]] = []
    lost: list[dict[str, Any]] = []
    for key, bf in base_map.items():
        cf = cand_map.get(key)
        if not cf:
            continue
        if not bf["caught"] and cf["caught"]:
            gained.append(cf)
        elif bf["caught"] and not cf["caught"]:
            lost.append(cf)

    mcnemar_p = exact_mcnemar_pvalue(len(gained), len(lost))

    # Trial-level paired comparison across (case_id, finding_id, trial)
    def trial_hits_map(run_obj: dict[str, Any]) -> dict[tuple[str, str, int], bool]:
        cases_by_id = {c["id"]: c for c in dataset.get("cases", [])}
        hits: dict[tuple[str, str, int], bool] = {}
        for tr in run_obj.get("trials", []):
            c = cases_by_id.get(tr["case_id"])
            if not c or c.get("kind") != "bug":
                continue
            if split_filter != "all" and c.get("split", "tune") != split_filter:
                continue
            trial_num = int(tr.get("trial", 0))
            comments = tr.get("comments", [])
            for f in c.get("findings", []):
                fid = f["id"]
                matched = any(
                    fid in (cm.get("matched_finding_ids") or [])
                    and str(cm.get("severity", "")).lower() == "important"
                    for cm in comments
                )
                hits[(c["id"], fid, trial_num)] = matched
        return hits

    b_th = trial_hits_map(base_run)
    c_th = trial_hits_map(cand_run)
    trial_gained = sum(1 for k, bv in b_th.items() if k in c_th and (not bv) and c_th[k])
    trial_lost = sum(1 for k, bv in b_th.items() if k in c_th and bv and (not c_th[k]))
    trial_mcnemar_p = exact_mcnemar_pvalue(trial_gained, trial_lost)

    # Healthy-case noise sign test
    b_healthy = b_s.get("per_healthy_case", {})
    c_healthy = c_s.get("per_healthy_case", {})
    noise_up = 0
    noise_down = 0
    for cid, bs in b_healthy.items():
        if cid not in c_healthy:
            continue
        diff = c_healthy[cid]["avg_comments"] - bs["avg_comments"]
        if diff > 1e-9:
            noise_up += 1
        elif diff < -1e-9:
            noise_down += 1
    noise_sign_p = exact_mcnemar_pvalue(noise_up, noise_down)

    # Disappeared healthy-PR comments (visible for non-holdout unless revealed)
    base_h_comments = collect_healthy_comments(dataset, base_run, split_filter, reveal)
    cand_h_keys = {cm["key"] for cm in collect_healthy_comments(dataset, cand_run, split_filter, reveal)}
    seen_disappeared: set[str] = set()
    disappeared: list[dict[str, Any]] = []
    for cm in base_h_comments:
        if cm["key"] not in cand_h_keys and cm["key"] not in seen_disappeared:
            seen_disappeared.add(cm["key"])
            disappeared.append(
                {
                    "case_id": cm["case_id"],
                    "file": cm["file"],
                    "severity": cm["severity"],
                    "summary": cm["summary"],
                }
            )

    recall_delta = round(c_s["recall"]["rate"] - b_s["recall"]["rate"], 4)
    noise_delta = round(
        c_s["noise"]["avg_comments_per_review"] - b_s["noise"]["avg_comments_per_review"], 2
    )
    imp_noise_delta = round(
        c_s["noise"]["avg_important_per_review"] - b_s["noise"]["avg_important_per_review"], 2
    )

    # Optional baseline-pair spread check
    baseline_spread: dict[str, Any] | None = None
    exceeds_baseline_spread = True
    if args.baseline_pair:
        base2_run = load_run(eval_dir, args.baseline_pair)
        base2_scored = score_run_data(dataset, base2_run, split_filter=split_filter, reveal_holdout=True)["scores"]
        rec_spread = round(abs(base2_scored["recall"]["rate"] - b_s["recall"]["rate"]), 4)
        noi_spread = round(
            abs(base2_scored["noise"]["avg_comments_per_review"] - b_s["noise"]["avg_comments_per_review"]),
            2,
        )
        baseline_spread = {
            "baseline_pair_run": base2_run["run_id"],
            "recall_spread": rec_spread,
            "noise_spread": noi_spread,
        }
        exceeds_baseline_spread = (abs(recall_delta) > rec_spread) or (abs(noise_delta) > noi_spread)

    total_bug_cases = sum(1 for c in dataset.get("cases", []) if c.get("kind") == "bug")
    stat_sig = (mcnemar_p < 0.05) or (trial_mcnemar_p < 0.05) or (noise_sign_p < 0.05)

    base_harness = base_run.get("harness", "default")
    cand_harness = cand_run.get("harness", "default")
    harness_changed = base_harness != cand_harness
    model_changed = base_run.get("model") != cand_run.get("model")
    watched_changed = base_run.get("instructions_hash") != cand_run.get("instructions_hash")

    warnings: list[str] = []
    notes: list[str] = []
    if harness_changed:
        notes.append(f"Cross-harness comparison ({base_harness!r} vs {cand_harness!r}).")
    elif model_changed:
        warnings.append(
            f"Model changed between runs ({base_run.get('model')!r} vs {cand_run.get('model')!r}); results may not reflect instruction/harness changes alone."
        )
    if total_bug_cases < int(dataset.get("holdout_threshold", HOLDOUT_THRESHOLD)):
        warnings.append(
            f"Dataset has {total_bug_cases} bug PR(s); grow to at least {HOLDOUT_THRESHOLD} bug PRs (and ~{HOLDOUT_THRESHOLD} healthy PRs) before trusting rule/harness comparisons."
        )
    if baseline_spread and not exceeds_baseline_spread:
        warnings.append("Observed delta does not exceed identical-run baseline spread.")

    if total_bug_cases < int(dataset.get("holdout_threshold", HOLDOUT_THRESHOLD)):
        recommendation = "grow_dataset"
    elif recall_delta > 0 and noise_delta <= 0.5 and stat_sig and exceeds_baseline_spread:
        recommendation = "keep"
    elif recall_delta < 0 or (noise_delta > 1.0 and recall_delta <= 0):
        recommendation = "revert"
    else:
        recommendation = "inconclusive"

    seal_details = (split_filter == "holdout" and not reveal)
    hide_holdout_items = (not reveal) and bool(dataset.get("holdout_active"))

    def filter_visible(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if seal_details:
            return []
        if hide_holdout_items:
            return [i for i in items if i.get("split") != "holdout"]
        return items

    report = {
        "baseline_run": base_run["run_id"],
        "candidate_run": cand_run["run_id"],
        "baseline_harness": base_harness,
        "candidate_harness": cand_harness,
        "baseline_model": base_run.get("model", ""),
        "candidate_model": cand_run.get("model", ""),
        "harness_changed": harness_changed,
        "model_changed": model_changed,
        "split": split_filter,
        "instructions_changed": watched_changed,
        "watched_files_changed": watched_changed,
        "recall": {
            "baseline": b_s["recall"],
            "candidate": c_s["recall"],
            "delta_rate": recall_delta,
            "newly_caught_count": len(gained),
            "newly_missed_count": len(lost),
            "newly_caught": filter_visible(gained),
            "newly_missed": filter_visible(lost),
            "finding_mcnemar_p": mcnemar_p,
            "trial_mcnemar_p": trial_mcnemar_p,
        },
        "noise": {
            "baseline": b_s["noise"],
            "candidate": c_s["noise"],
            "delta_avg_comments": noise_delta,
            "delta_avg_important": imp_noise_delta,
            "sign_test_p": noise_sign_p,
            "disappeared_comments": [] if seal_details else disappeared,
        },
        "baseline_spread": baseline_spread,
        "more_than_chance": bool(stat_sig and exceeds_baseline_spread),
        "recommendation": recommendation,
        "notes": notes,
        "warnings": warnings,
    }
    print(json.dumps(report, indent=2))
    return 0


def cmd_status(args: argparse.Namespace, repo_root: Path) -> int:
    eval_dir = resolve_eval_dir(repo_root, args.eval_dir)
    shallow = is_shallow_repo(repo_root)

    if not dataset_path(eval_dir).exists():
        inst_hash, inst_files = compute_instructions_fingerprint(repo_root, extra_globs=args.watch)
        print(
            json.dumps(
                {
                    "initialized": False,
                    "eval_dir": str(eval_dir),
                    "is_shallow_clone": shallow,
                    "instructions_hash": inst_hash,
                    "instructions_files": inst_files,
                },
                indent=2,
            )
        )
        return 0

    data = load_dataset(eval_dir)
    watch_globs = list(dict.fromkeys(list(data.get("watch_paths", [])) + list(args.watch or [])))
    inst_hash, inst_files = compute_instructions_fingerprint(repo_root, extra_globs=watch_globs)
    cases = data.get("cases", [])
    bug_cases = [c for c in cases if c.get("kind") == "bug"]
    healthy_cases = [c for c in cases if c.get("kind") == "healthy"]
    classifier_cases = [c for c in cases if c.get("kind") == "classifier"]
    saved_runs = sorted(p.stem for p in runs_dir(eval_dir).glob("*.json")) if runs_dir(eval_dir).exists() else []

    payload = {
        "initialized": True,
        "eval_dir": str(eval_dir),
        "is_shallow_clone": shallow,
        "holdout_active": bool(data.get("holdout_active", False)),
        "holdout_threshold": int(data.get("holdout_threshold", HOLDOUT_THRESHOLD)),
        "watch_paths": watch_globs,
        "counts": {
            "bug": len(bug_cases),
            "bug_tune": sum(1 for c in bug_cases if c.get("split", "tune") == "tune"),
            "bug_holdout": sum(1 for c in bug_cases if c.get("split") == "holdout"),
            "healthy": len(healthy_cases),
            "healthy_tune": sum(1 for c in healthy_cases if c.get("split", "tune") == "tune"),
            "healthy_holdout": sum(1 for c in healthy_cases if c.get("split") == "holdout"),
            "classifier": len(classifier_cases),
            "total": len(cases),
        },
        "saved_runs": saved_runs,
        "instructions_hash": inst_hash,
        "instructions_files": inst_files,
    }
    print(json.dumps(payload, indent=2))
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Code review eval builder CLI (any review harness or result)")
    p.add_argument("--eval-dir", help="Eval directory (default: .github/code-review/eval)")
    sub = p.add_subparsers(dest="command", required=True)

    s_status = sub.add_parser("status", help="Show dataset counts, holdout state, and saved runs")
    s_status.add_argument("--watch", action="append", help="Extra harness file/glob to include in fingerprint")
    s_status.set_defaults(func=cmd_status)

    s_init = sub.add_parser("init", help="Initialize eval directory and empty dataset.json")
    s_init.add_argument("--force", action="store_true", help="Overwrite existing dataset.json")
    s_init.add_argument(
        "--watch",
        action="append",
        help="Harness file/dir/glob to track across runs (e.g. .github/agents/*.agent.md)",
    )
    s_init.set_defaults(func=cmd_init)

    s_mine = sub.add_parser("mine", help="Mine git history for bug-introducing and healthy commits/PRs")
    s_mine.add_argument("--limit", type=int, default=3, help="Max candidates of each kind (default: 3)")
    s_mine.add_argument("--scan-commits", type=int, default=200, help="Number of recent commits to scan")
    s_mine.add_argument("--since", help="Optional git log --since filter (e.g. '6 months ago')")
    s_mine.set_defaults(func=cmd_mine)

    s_add = sub.add_parser("add-case", help="Add a user-verified bug, healthy, or classifier case")
    s_add.add_argument("--id", required=True, help="Case ID (e.g. pr-142)")
    s_add.add_argument("--kind", required=True, choices=["bug", "healthy", "classifier"])
    s_add.add_argument("--base-sha", required=True, help="Commit SHA before the PR/change")
    s_add.add_argument("--head-sha", required=True, help="Commit SHA of the PR/change as merged")
    s_add.add_argument("--pr-number", type=int, help="Optional PR number")
    s_add.add_argument("--title", help="Short case title")
    s_add.add_argument("--fix-sha", help="Optional fix/revert commit SHA (provenance only)")
    s_add.add_argument(
        "--finding",
        action="append",
        help="Known bug finding ('description' or 'file::description'); repeat for multiple findings",
    )
    s_add.add_argument("--classifier-name", help="Classifier name (for kind=classifier)")
    s_add.add_argument("--expected-label", help="Expected ordinal/criteria label (for kind=classifier)")
    s_add.add_argument("--verified", action="store_true", default=True, help="Mark verified by user")
    s_add.add_argument("--update", action="store_true", help="Update existing case with same ID")
    s_add.set_defaults(func=cmd_add_case)

    s_diff = sub.add_parser("export-diff", help="Export spoiler-free historical diff (base..head only)")
    s_diff.add_argument("case_id", help="Case ID to export")
    s_diff.add_argument("--max-bytes", type=int, default=120000, help="Max diff bytes (0 = unlimited)")
    s_diff.add_argument("--raw", action="store_true", help="Print raw unified diff instead of JSON")
    s_diff.set_defaults(func=cmd_export_diff)

    s_snap = sub.add_parser(
        "checkout-snapshot",
        help="Materialize a spoiler-free full-repo snapshot at head_sha for any agentic review harness",
    )
    s_snap.add_argument("case_id", help="Case ID to snapshot")
    s_snap.add_argument("--out-dir", help="Target directory (default: new temp directory)")
    s_snap.add_argument(
        "--init-clean-git",
        action="store_true",
        help="Create a sanitized 2-commit git repo (base -> head) with zero future history",
    )
    s_snap.add_argument("--force", action="store_true", help="Overwrite non-empty --out-dir")
    s_snap.set_defaults(func=cmd_checkout_snapshot)

    s_norm = sub.add_parser(
        "normalize-results",
        help="Convert any review output (SARIF, GitHub PR JSON, generic JSON, Markdown) into a canonical trial",
    )
    s_norm.add_argument("--case-id", required=True, help="Case ID this review belongs to")
    s_norm.add_argument("--trial", type=int, default=1, help="Trial number (default: 1)")
    s_norm.add_argument(
        "--format",
        choices=["auto", "json", "sarif", "gh-pr", "markdown"],
        default="auto",
        help="Input format (default: auto)",
    )
    s_norm.add_argument("--input", required=True, help="Input file path, or '-' for stdin")
    s_norm.add_argument(
        "--important-severities",
        help="Comma-separated severity labels that count as Important (e.g. 'error,warning,p0,p1')",
    )
    s_norm.add_argument(
        "--default-severity",
        choices=["important", "nit", "info"],
        default="important",
        help="Fallback severity for unlabeled comments (default: important)",
    )
    s_norm.set_defaults(func=cmd_normalize_results)

    s_rec = sub.add_parser("record-run", help="Save eval trial results from any harness and compute Recall & Noise")
    s_rec.add_argument("--label", required=True, help="Run label (e.g. baseline-1, rule-auth-check, harness-v2)")
    s_rec.add_argument("--harness", default="default", help="Name of the code review harness/tool being evaluated")
    s_rec.add_argument("--model", default="unspecified", help="Model used (optional for non-LLM or hosted tools)")
    s_rec.add_argument("--trials", type=int, help="Trials per case (default: inferred from input)")
    s_rec.add_argument("--input", required=True, help="Path to trials JSON file, or '-' for stdin")
    s_rec.add_argument("--watch", action="append", help="Extra harness file/dir/glob to hash with this run")
    s_rec.add_argument(
        "--important-severities",
        help="Comma-separated severity labels that count as Important",
    )
    s_rec.add_argument(
        "--default-severity",
        choices=["important", "nit", "info"],
        default="nit",
        help="Fallback severity if a comment omits severity (default: nit)",
    )
    s_rec.add_argument("--run-id", help="Optional explicit run ID")
    s_rec.add_argument("--notes", help="Optional notes about the run")
    s_rec.set_defaults(func=cmd_record_run)

    s_score = sub.add_parser("score", help="Score a saved run")
    s_score.add_argument("run_id", help="Saved run ID")
    s_score.add_argument("--split", choices=["all", "tune", "holdout"], default="all")
    s_score.add_argument("--reveal-holdout", action="store_true", help="Reveal per-case holdout details")
    s_score.set_defaults(func=cmd_score)

    s_lhi = sub.add_parser(
        "list-healthy-important",
        help="List Important comments made on healthy PRs so the user can label real bugs",
    )
    s_lhi.add_argument("run_id", help="Saved run ID")
    s_lhi.add_argument("--reveal-holdout", action="store_true")
    s_lhi.set_defaults(func=cmd_list_healthy_important)

    s_lbl = sub.add_parser(
        "label-real-bug",
        help="Label a healthy-PR comment as a real bug so it is excluded from noise",
    )
    s_lbl.add_argument("case_id", help="Healthy case ID")
    s_lbl.add_argument("--summary", required=True, help="Comment summary or substring identifying the real bug")
    s_lbl.set_defaults(func=cmd_label_real_bug)

    s_cmp = sub.add_parser("compare", help="Compare baseline and candidate eval runs (rules, harnesses, or models)")
    s_cmp.add_argument("baseline_run", help="Baseline run ID")
    s_cmp.add_argument("candidate_run", help="Candidate run ID")
    s_cmp.add_argument("--split", choices=["all", "tune", "holdout"], default="all")
    s_cmp.add_argument("--baseline-pair", help="Optional second baseline run ID to measure baseline spread")
    s_cmp.add_argument("--reveal-holdout", action="store_true")
    s_cmp.set_defaults(func=cmd_compare)

    return p


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        repo_root = find_repo_root(Path.cwd())
        return int(args.func(args, repo_root))
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, indent=2), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
