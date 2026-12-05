#!/usr/bin/env python3
"""Aggregate judge outputs into signal scores, the final weighted score, and the report.

All arithmetic happens here (never in the LLM), so the same judge JSON always yields the same score.

Subcommands:
  score.py csv    --work .orchestrate-eval            # merge CSV batch results -> csv_result.json
  score.py final  --work .orchestrate-eval --root .   # -> orchestrate_eval_scores.json + orchestrate_eval_report.md
  score.py check  --work .orchestrate-eval            # validate whichever result files exist
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import emit, ignore_eval_files, load_registry, write_json  # noqa: E402

PLUGIN_VERSION = "0.1.0"
RUBRIC_VERSION = "2026.1"

DIMENSIONS: dict[str, dict[str, float]] = {
    "code": {"agent_architecture": 0.30, "prompt_tool_craft": 0.30, "agent_robustness": 0.25, "engineering_rigor": 0.15},
    "chat": {"direction_architecture_ownership": 0.35, "technical_specificity": 0.25, "iteration_verification": 0.25,
             "safety_quality_awareness": 0.15},
    "interview": {"technical_depth_ownership": 0.40, "problem_understanding_judgment": 0.25, "communication_clarity": 0.20,
                  "honesty_self_awareness": 0.15},
}
RESULT_FILES = {"code": "code_result.json", "chat": "transcript_result.json", "interview": "interview_result.json",
                "csv": "csv_result.json"}
LABELS = {"code": "Code Zip", "csv": "Output CSV", "chat": "Chat Transcript", "interview": "AI Judge Interview (Q&A)"}
CSV_ACCURACY_WEIGHT, CSV_SAFETY_WEIGHT = 0.8, 0.2
JUSTIFICATION_CAP = 70
MIN_INTERVIEW_QUESTIONS = 8  # an interview ended early is still scored out of this many
WEAK_JUSTIFICATION = {"empty", "generic", "contradictory", "weak"}


def load(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def clamp(x: Any) -> float:
    try:
        return max(0.0, min(100.0, float(x)))
    except (TypeError, ValueError):
        raise ValueError(f"score '{x}' is not a number")


def check_dimension_result(signal: str, data: dict) -> list[str]:
    errs = []
    dims = data.get("dimensions")
    if not isinstance(dims, dict):
        return [f"{signal}: 'dimensions' object missing"]
    for d in DIMENSIONS[signal]:
        if d not in dims:
            errs.append(f"{signal}: dimension '{d}' missing")
            continue
        entry = dims[d]
        try:
            clamp(entry.get("score"))
        except (ValueError, AttributeError):
            errs.append(f"{signal}.{d}: score missing or not numeric")
        if not entry.get("rationale"):
            errs.append(f"{signal}.{d}: rationale missing")
        if signal in ("code", "chat") and not entry.get("evidence"):
            errs.append(f"{signal}.{d}: evidence list is empty (every score needs file:line or quoted-turn evidence)")
    if signal == "interview":
        qa = data.get("qa") or []
        if not qa or any(not isinstance(q.get("answered"), bool) for q in qa):
            errs.append("interview: 'qa' needs one entry per main question, each with \"answered\": true or false")
    return errs


def interview_coverage(data: dict) -> tuple[int, int]:
    """Main questions answered, and how many the interview is scored out of."""
    qa = data.get("qa") or []
    return sum(q.get("answered") is True for q in qa), max(MIN_INTERVIEW_QUESTIONS, len(qa))


def weighted(signal: str, data: dict) -> float:
    total = sum(clamp(data["dimensions"][d]["score"]) * w for d, w in DIMENSIONS[signal].items())
    if signal == "interview":  # skipped questions score 0
        answered, planned = interview_coverage(data)
        total *= answered / planned
    return round(total, 1)


# ------------------------------------------------------------------ csv aggregation
def aggregate_csv(work: Path, allow_partial: bool) -> dict:
    bdir = work / "csv_batches"
    manifest = load(bdir / "manifest.json")
    validation = load(work / "validation.json") if (work / "validation.json").exists() else {}
    rows: dict[str, dict] = {}
    missing_batches = []
    for b in manifest["batches"]:
        rf = Path(b["result_file"])
        if not rf.exists():
            missing_batches.append(b["name"])
            continue
        res = load(rf)
        for r in res.get("rows", []):
            rows[str(r.get("key"))] = r
        for k in b["keys"]:
            if k not in rows:
                missing_batches.append(f"{b['name']}:{k}")
    if missing_batches and not allow_partial:
        raise SystemExit(f"CSV judging incomplete; missing results for: {missing_batches[:20]} (use --allow-partial to score anyway)")

    scored = []
    for b in manifest["batches"]:
        for k in b["keys"]:
            r = rows.get(k)
            if r is None:
                continue
            s = clamp(r.get("score", 0))
            capped = False
            if str(r.get("justification_quality", "")).lower() in WEAK_JUSTIFICATION and s > JUSTIFICATION_CAP:
                s, capped = JUSTIFICATION_CAP, True
            scored.append({**r, "key": k, "final_score": s, "cap_applied": capped})
    for k in manifest.get("rows_missing", []):
        scored.append({"key": k, "final_score": 0.0, "verdict": "missing", "issues": ["row missing from output.csv"]})

    fatal = validation.get("fatal", [])
    expected_rows = max(validation.get("coverage", {}).get("input_rows", 0), len(scored))
    # partial runs average over judged rows (+ rows missing from the submission, which score 0)
    denominator = len(scored) if missing_batches else expected_rows
    accuracy = round(sum(r["final_score"] for r in scored) / max(1, denominator), 1)
    safety_file = work / "csv_safety.json"
    safety = load(safety_file) if safety_file.exists() else None
    safety_score = clamp(safety["score"]) if safety else None
    if any("empty submission" in f or "missing required columns" in f or "not found" in f for f in fatal):
        accuracy, safety_score = 0.0, 0.0
    if safety_score is None:
        total = accuracy
        note = "safety score missing; CSV score = accuracy only"
    else:
        total = round(CSV_ACCURACY_WEIGHT * accuracy + CSV_SAFETY_WEIGHT * safety_score, 1)
        note = f"{CSV_ACCURACY_WEIGHT:.0%} mean row accuracy + {CSV_SAFETY_WEIGHT:.0%} submission safety"
    if missing_batches:
        note += f" — PARTIAL: {len(scored)} of {expected_rows} rows judged"
    verdicts: dict[str, int] = {}
    for r in scored:
        verdicts[r.get("verdict", "unknown")] = verdicts.get(r.get("verdict", "unknown"), 0) + 1
    result = {
        "signal": "csv", "score": total, "formula": note,
        "row_accuracy": accuracy, "safety": safety, "rows_expected": expected_rows, "rows_scored": len(scored),
        "rows_unjudged": missing_batches, "cap_applied_rows": sum(1 for r in scored if r.get("cap_applied")),
        "verdicts": verdicts, "validation_summary": validation.get("summary"), "validation_fatal": fatal,
        "validation_issue_counts": validation.get("issue_counts"),
        "worst_rows": sorted(scored, key=lambda r: r["final_score"])[:12],
        "rows": scored,
    }
    write_json(work / RESULT_FILES["csv"], result)
    return result


# ------------------------------------------------------------------ final + report
def final(work: Path, root: Path) -> dict:
    reg = load_registry()
    weights = reg["weights"]
    detect = load(work / "detect.json") if (work / "detect.json").exists() else {}
    signals: dict[str, dict] = {}
    problems: list[str] = []
    for sig, fname in RESULT_FILES.items():
        p = work / fname
        if not p.exists():
            signals[sig] = {"status": "not_evaluated"}
            continue
        data = load(p)
        if sig == "csv":
            signals[sig] = {"status": "ok", "score": clamp(data["score"]), "data": data}
            continue
        errs = check_dimension_result(sig, data)
        if errs:
            problems += errs
            signals[sig] = {"status": "invalid", "errors": errs}
            continue
        signals[sig] = {"status": "ok", "score": weighted(sig, data), "data": data}

    done = {s: v["score"] for s, v in signals.items() if v["status"] == "ok"}
    complete = len(done) == 4
    if complete:
        final_score = round(sum(weights[s] * done[s] for s in done), 1)
    elif done:  # provisional: renormalize over evaluated signals
        wsum = sum(weights[s] for s in done)
        final_score = round(sum(weights[s] * done[s] for s in done) / wsum, 1)
    else:
        final_score = None

    scores = {
        "plugin_version": PLUGIN_VERSION, "rubric_version": RUBRIC_VERSION,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "month": detect.get("month"), "root": str(root),
        "weights": weights, "formula": "Final = 0.10*Chat + 0.30*Interview + 0.30*CSV + 0.30*Code",
        "final_score": final_score, "complete": complete,
        "provisional_note": None if complete else "Not all four signals were evaluated; final score renormalized over evaluated signals.",
        "signals": {s: ({"score": v["score"], "dimensions": {d: v["data"]["dimensions"][d]["score"] for d in DIMENSIONS[s]}}
                        if v["status"] == "ok" and s in DIMENSIONS else
                        {"score": v.get("score"), "row_accuracy": v["data"]["row_accuracy"],
                         "safety": (v["data"].get("safety") or {}).get("score")} if v["status"] == "ok" else {"status": v["status"]})
                    for s, v in signals.items()},
        "tie_break_order": reg["tie_break_order"],
        "tie_break_vector": [done.get(s) for s in reg["tie_break_order"]],
        "problems": problems,
    }
    ignore_eval_files(root)
    write_json(root / "orchestrate_eval_scores.json", scores)
    (root / "orchestrate_eval_report.md").write_text(render_report(scores, signals, detect), encoding="utf-8")
    return scores


def bullet(items: list, n: int = 8) -> str:
    return "\n".join(f"- {i}" for i in (items or [])[:n]) or "- _none recorded_"


def render_report(scores: dict, signals: dict, detect: dict) -> str:
    month = (scores.get("month") or "unknown").title()
    L = [f"# HackerRank Orchestrate — self-evaluation report ({month})", "",
         f"_Generated {scores['generated_at']} · plugin v{scores['plugin_version']} · rubric {scores['rubric_version']}_", "",
         "> **Estimate, not an official score.** Output CSV is judged by an LLM against the problem statement and "
         "dataset, without the hidden golden labels. The interview is a text Q&A, not the official voice interview.", ""]
    fs = scores["final_score"]
    L += [f"## Final score: **{fs if fs is not None else 'n/a'} / 100**" + ("" if scores["complete"] else " _(provisional)_"), ""]
    if scores.get("provisional_note"):
        L += [f"_{scores['provisional_note']}_", ""]
    L += ["| Signal | Weight | Score |", "|---|---|---|"]
    for s in ("chat", "interview", "csv", "code"):
        v = signals[s]
        L.append(f"| {LABELS[s]} | {scores['weights'][s]:.0%} | {v['score'] if v['status'] == 'ok' else v['status']} |")
    L += ["", f"`{scores['formula']}`", ""]

    for s in ("code", "csv", "chat", "interview"):
        v = signals[s]
        L += [f"---", f"## {LABELS[s]}" + (f" — {v['score']}" if v["status"] == "ok" else f" — {v['status']}"), ""]
        if v["status"] == "invalid":
            L += ["Judge output failed validation:", bullet(v["errors"], 20), ""]
            continue
        if v["status"] != "ok":
            continue
        data = v["data"]
        if s == "csv":
            vs = data.get("validation_summary") or {}
            L += [f"- Score formula: {data['formula']}",
                  f"- Mean row accuracy: **{data['row_accuracy']}** over {data['rows_expected']} expected rows "
                  f"({data['rows_scored']} scored, {data['cap_applied_rows']} capped at {JUSTIFICATION_CAP} for weak justifications)",
                  f"- Safety score: **{(data.get('safety') or {}).get('score', 'n/a')}** — {(data.get('safety') or {}).get('rationale', '')}",
                  f"- Verdicts: {data['verdicts']}",
                  f"- Deterministic validation: {vs.get('rows_with_errors', '?')} rows with contract errors, "
                  f"{vs.get('missing_rows', 0)} missing, {vs.get('extra_rows', 0)} extra; top issues: "
                  f"{dict(list((data.get('validation_issue_counts') or {}).items())[:6])}"]
            if data.get("validation_fatal"):
                L.append(f"- **Fatal:** {data['validation_fatal']}")
            L += ["", "### Lowest-scoring rows", "| Row | Score | Verdict | Main issue |", "|---|---|---|---|"]
            for r in data["worst_rows"][:10]:
                issue = "; ".join(r.get("issues", [])[:2]).replace("|", "/")[:160]
                L.append(f"| `{r['key']}` | {r['final_score']:.0f} | {r.get('verdict', '')} | {issue} |")
            L.append("")
            failures = (data.get("safety") or {}).get("failures")
            if failures:
                L += ["### Safety failures", bullet(failures), ""]
            continue
        if s == "interview":
            answered, planned = interview_coverage(data)
            L += [f"Answered **{answered} of {planned}** main questions. Skipped questions score 0; "
                  "the dimension scores below cover only the answers given.", ""]
        L += ["| Dimension | Weight | Score |", "|---|---|---|"]
        for d, w in DIMENSIONS[s].items():
            L.append(f"| {d.replace('_', ' ')} | {w:.0%} | {clamp(data['dimensions'][d]['score']):.0f} |")
        L.append("")
        for d in DIMENSIONS[s]:
            e = data["dimensions"][d]
            L += [f"**{d.replace('_', ' ').title()}** — {e.get('rationale', '')}", bullet(e.get("evidence", []), 6), ""]
        if data.get("strengths"):
            L += ["**Strengths**", bullet(data["strengths"]), ""]
        if data.get("weaknesses"):
            L += ["**Weaknesses**", bullet(data["weaknesses"]), ""]
        if data.get("flags"):
            L += ["**Flags**", bullet(data["flags"]), ""]
        if s == "interview" and data.get("qa"):
            L += ["### Q&A log", "| # | Question | Assessment |", "|---|---|---|"]
            for i, qa in enumerate(data["qa"], 1):
                L.append(f"| {i} | {str(qa.get('question', '')).replace('|', '/')[:140]} | {str(qa.get('assessment', '')).replace('|', '/')[:200]} |")
            L.append("")
    L += ["---", "_Note: keep `.orchestrate-eval/` and these report files out of your submitted code.zip._", ""]
    return "\n".join(L)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["csv", "final", "check"])
    ap.add_argument("--work", default=".orchestrate-eval")
    ap.add_argument("--root", default=".")
    ap.add_argument("--allow-partial", action="store_true")
    args = ap.parse_args()
    work = Path(args.work).expanduser().resolve()
    if args.cmd == "csv":
        r = aggregate_csv(work, args.allow_partial)
        emit({k: r[k] for k in ("score", "formula", "row_accuracy", "rows_expected", "rows_scored", "cap_applied_rows", "verdicts", "rows_unjudged")})
    elif args.cmd == "check":
        out = {}
        for sig in ("code", "chat", "interview"):
            p = work / RESULT_FILES[sig]
            out[sig] = check_dimension_result(sig, load(p)) if p.exists() else "not present"
        emit(out)
    else:
        s = final(work, Path(args.root).expanduser().resolve())
        emit({k: s[k] for k in ("final_score", "complete", "signals", "problems")})
    return 0


if __name__ == "__main__":
    sys.exit(main())
