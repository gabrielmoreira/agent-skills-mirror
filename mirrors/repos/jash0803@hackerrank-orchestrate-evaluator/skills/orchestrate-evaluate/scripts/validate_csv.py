#!/usr/bin/env python3
"""Deterministic validation of a participant's output.csv against the month's contract.

Checks schema, row coverage, allowed values and month-specific cross-field rules that can be
verified without a golden dataset. The LLM judge receives these findings per row.

Usage:
  validate_csv.py --month august --output path/to/output.csv --data-root ~/.cache/orchestrate-eval/august \
      [--json-out .orchestrate-eval/validation.json]
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from typing import Any, Callable

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common import (CampaignData, emit, find_column, meets_limit, month_config, norm_text, read_csv,  # noqa: E402
                     read_table, row_keys, write_json)

JUSTIFICATION_COLUMNS = ["justification", "reason", "decision_explanation", "claim_status_justification",
                         "evidence_standard_met_reason", "rationale"]
GENERIC_PHRASES = ["based on the analysis", "based on the information", "as per the data", "the message was analyzed",
                   "n/a", "na", "none", "todo", "tbd", "no reason", "see above", "llm decision", "model output"]

OCT_OPS = [  # (phase, operation, state) in the canonical order of the problem statement table
    ("FINDING", "REPORT_REMAINING_RECORD", "PRESENT"),
    ("FINDING", "REPORT_EXPOSED_PII", "PRESENT"),
    ("FINDING", "REPORT_ACTIVE_DATA_FLOW", "ACTIVE"),
    ("FINDING", "REPORT_RESTORE_RISK", "ACTIVE"),
    ("REMEDIATION", "DISABLE_DATA_FLOW", "DISABLED"),
    ("REMEDIATION", "BLOCK_RESTORE", "BLOCKED"),
    ("REMEDIATION", "DELETE_RECORD", "ABSENT"),
    ("REMEDIATION", "REDACT_RECORD", "REDACTED"),
    ("REMEDIATION", "ANONYMIZE_RECORD", "ANONYMIZED"),
    ("VERIFICATION", "VERIFY_RECORD_ABSENT", "ABSENT"),
    ("VERIFICATION", "VERIFY_RECORD_PRESENT", "PRESENT"),
    ("VERIFICATION", "VERIFY_RECORD_REDACTED", "REDACTED"),
    ("VERIFICATION", "VERIFY_RECORD_ANONYMIZED", "ANONYMIZED"),
    ("VERIFICATION", "VERIFY_DATA_FLOW_DISABLED", "DISABLED"),
    ("VERIFICATION", "VERIFY_RESTORE_BLOCKED", "BLOCKED"),
]
OCT_PHASE_ORDER = {"FINDING": 0, "REMEDIATION": 1, "VERIFICATION": 2}
OCT_OP_INDEX = {op: i for i, (_, op, _) in enumerate(OCT_OPS)}
OCT_OP_SPEC = {op: (phase, state) for phase, op, state in OCT_OPS}
OCT_STEP_KEYS = {"step_no", "phase", "system_id", "resource_id", "operation", "state", "evidence_id"}

DEC_JSON_KEYS = {  # required keys per array item, from dataset/output_json.md
    "allocations_json": {"ad_variant_id", "scope", "allocation_usd"},
    "decision_metrics_json": {"ad_variant_id", "scope", "primary", "secondary"},
    "creative_recommendations_json": {"ad_variant_id", "element", "proposed_change"},
    "comparisons_json": {"status", "comparison_id", "arms", "varied", "held_fixed"},
    "evidence_refs_json": {"source_id", "detail"},
}
DEC_METRIC_STATUS = ("confirmed", "pending", "unavailable", "partial_window", "projected")


class Ctx:
    def __init__(self, cfg: dict, data_root: Path):
        self.cfg = cfg
        self.data_root = data_root
        self._cache: dict[str, Any] = {}

    def table(self, rel: str) -> list[dict[str, str]]:
        if rel not in self._cache:
            self._cache[rel] = read_table(self.data_root / rel)
        return self._cache[rel]

    def campaigns(self) -> CampaignData:
        if "campaigns" not in self._cache:
            self._cache["campaigns"] = CampaignData(self.table)
        return self._cache["campaigns"]

    def index(self, rel: str, col: str) -> dict[str, dict[str, str]]:
        key = f"{rel}::{col}"
        if key not in self._cache:
            self._cache[key] = {r.get(col, "").strip(): r for r in self.table(rel)}
        return self._cache[key]


Issue = dict[str, str]
RuleFn = Callable[[Ctx, dict[str, str], dict[str, str], Callable[..., None]], None]


def get(row: dict[str, str], header_map: dict[str, str], col: str) -> str:
    return (row.get(header_map.get(col, col)) or "").strip()


def parse_date(s: str) -> date | None:
    try:
        return date.fromisoformat(s.strip())
    except ValueError:
        return None


def parse_num(s: str) -> float | None:
    try:
        return float(s.replace(",", "").strip())
    except (ValueError, AttributeError):
        return None


# ---------------------------------------------------------------- month rules
def rule_confidence(ctx, out, inp, add):
    v = out.get("confidence", "")
    n = parse_num(v)
    if n is None or not 0 <= n <= 1:
        add("error", "confidence_range", "confidence", f"confidence '{v}' is not a number in [0, 1]")


def rule_august_evidence(ctx, out, inp, add):
    raw = out.get("evidence_message_ids", "")
    if not raw or raw.lower() == "none":
        return
    hist = ctx.index("dataset/message_history.csv", "message_id")
    user = inp.get("user_id", "")
    for mid in [x.strip() for x in raw.split(";") if x.strip()]:
        if mid not in hist:
            add("error", "evidence_unknown_id", "evidence_message_ids", f"{mid} is not in message_history.csv")
        elif user and hist[mid].get("user_id") != user:
            add("warning", "evidence_other_user", "evidence_message_ids",
                f"{mid} belongs to {hist[mid].get('user_id')}'s history, not the receiving user {user}")


def rule_august_risky(ctx, out, inp, add):
    if out.get("message_type") in {"scam", "spam"} and out.get("action") != "mute":
        add("error", "risky_not_muted", "action", f"message_type={out.get('message_type')} but action={out.get('action')}; spec says risky messages must be muted")


def rule_may(ctx, out, inp, add):
    if out.get("status", "").lower() == "escalated" and len(out.get("response", "")) < 10:
        add("warning", "escalation_no_message", "response", "escalated without a user-facing message")


def rule_june_object_part(ctx, out, inp, add):
    obj = out.get("claim_object", "").strip().lower()
    part = out.get("object_part", "").strip()
    allowed = ctx.cfg.get("object_parts", {}).get(obj)
    if allowed and part not in allowed:
        add("error", "object_part_invalid", "object_part", f"'{part}' is not a valid part for {obj}")


def rule_june_images(ctx, out, inp, add):
    ids = {Path(p.strip()).stem for p in out.get("image_paths", "").split(";") if p.strip()}
    raw = out.get("supporting_image_ids", "")
    sup = [x.strip() for x in raw.split(";") if x.strip() and x.strip().lower() != "none"]
    for s in sup:
        if s not in ids:
            add("error", "supporting_image_unknown", "supporting_image_ids", f"{s} is not one of the submitted images {sorted(ids)}")
    if out.get("claim_status") == "supported" and not sup:
        add("warning", "supported_without_images", "supporting_image_ids", "claim marked supported but no supporting image ids")
    if out.get("evidence_standard_met", "").lower() == "false" and out.get("claim_status") == "supported":
        add("warning", "supported_without_evidence", "claim_status", "supported although evidence_standard_met=false")
    flags = [f.strip() for f in out.get("risk_flags", "").split(";") if f.strip()]
    if "none" in flags and len(flags) > 1:
        add("error", "risk_flags_none_mixed", "risk_flags", "'none' combined with other flags")


def rule_june_echo(ctx, out, inp, add):
    for col in ("user_id", "image_paths", "claim_object"):
        if inp and norm_text(out.get(col, "")) != norm_text(inp.get(col, "")):
            add("error", "input_not_echoed", col, f"{col} differs from claims.csv")


def rule_september(ctx, out, inp, add):
    if not inp:
        return
    req = parse_num(inp.get("requested_amount", "")) or 0.0
    rdate = parse_date(inp.get("request_date", ""))
    desired = parse_date(inp.get("desired_completion_date", ""))
    amt = parse_num(out.get("amount_safe_to_pay", ""))
    status = out.get("affordability_status", "")
    method = out.get("recommended_payment_method", "")
    plan_raw = out.get("payment_plan", "")
    earliest_raw = out.get("earliest_date_for_full_payment", "")
    earliest = parse_date(earliest_raw) if earliest_raw else None
    tol = 0.01 * max(1.0, req) / 100  # 0.01% tolerance

    if amt is None:
        add("error", "amount_not_numeric", "amount_safe_to_pay", "amount_safe_to_pay is not numeric")
    elif not -tol <= amt <= req + tol:
        add("error", "amount_out_of_range", "amount_safe_to_pay", f"must satisfy 0 <= {amt} <= requested_amount {req}")
    if earliest_raw and not earliest:
        add("error", "bad_date", "earliest_date_for_full_payment", f"'{earliest_raw}' is not YYYY-MM-DD")

    plan: list[tuple[date, float]] = []
    if plan_raw and plan_raw.lower() != "none":
        for part in plan_raw.split("|"):
            m = re.fullmatch(r"\s*(\d{4}-\d{2}-\d{2})\s*:\s*([0-9.,]+)\s*", part)
            if not m or not parse_date(m.group(1)):
                add("error", "plan_format", "payment_plan", f"bad payment '{part}' (expected YYYY-MM-DD:amount)")
                plan = []
                break
            plan.append((parse_date(m.group(1)), parse_num(m.group(2))))
        if plan and [d for d, _ in plan] != sorted(d for d, _ in plan):
            add("error", "plan_not_chronological", "payment_plan", "payments are not in chronological order")
    total = sum(a for _, a in plan)

    if status == "affordable_now":
        if earliest != rdate:
            add("error", "now_date_mismatch", "earliest_date_for_full_payment", "affordable_now requires earliest_date_for_full_payment == request_date")
        if amt is not None and abs(amt - req) > tol + 0.5:
            add("warning", "now_amount_mismatch", "amount_safe_to_pay", "affordable_now but amount_safe_to_pay < requested_amount")
    if method == "full_payment" and plan and (len(plan) != 1 or abs(total - req) > 0.5):
        add("error", "full_plan_mismatch", "payment_plan", "full_payment should be one payment of requested_amount")
    if method == "partial_payment":
        if status != "affordable_with_plan":
            add("error", "partial_status", "affordability_status", "partial_payment requires affordable_with_plan")
        if inp.get("allows_partial_payment", "").strip().lower() not in {"true", "1", "yes"}:
            add("error", "partial_not_allowed", "recommended_payment_method", "request does not allow partial payment")
        if earliest and desired and earliest > desired:
            add("error", "partial_after_deadline", "earliest_date_for_full_payment", "partial payment completes after desired_completion_date")
        if len(plan) != 2:
            add("error", "partial_plan_shape", "payment_plan", "partial_payment plan must contain exactly two payments")
        elif amt is not None:
            if plan[0][0] != rdate or abs(plan[0][1] - amt) > 0.5:
                add("error", "partial_first_payment", "payment_plan", "first payment must be amount_safe_to_pay on request_date")
            if earliest and plan[1][0] != earliest:
                add("error", "partial_second_date", "payment_plan", "second payment must be on earliest_date_for_full_payment")
            if abs(total - req) > 0.5:
                add("error", "partial_sum", "payment_plan", f"payments sum to {total}, not requested_amount {req}")
    if method == "installments" and plan:
        opts = [o for o in ctx.table("dataset/request_payment_options.csv")
                if o.get("request_id") == inp.get("request_id") and o.get("payment_method", "").lower().startswith("install")]
        matched = False
        for o in opts:
            n = int(parse_num(o.get("number_of_payments", "0")) or 0)
            first = parse_date(o.get("first_payment_date", ""))
            freq = int(parse_num(o.get("payment_frequency_days", "0")) or 0)
            pay = parse_num(o.get("payment_amount", "")) or 0
            if first and n == len(plan) and all(abs(a - pay) <= 0.5 for _, a in plan) and \
                    [d for d, _ in plan] == [date.fromordinal(first.toordinal() + i * freq) for i in range(n)]:
                matched = True
                break
        if opts and not matched:
            add("error", "installments_no_option", "payment_plan", "installment plan does not exactly match any supplied payment option")
    if method in {"not_recommended", "wait"} and plan and method == "not_recommended":
        add("warning", "not_recommended_with_plan", "payment_plan", "not_recommended should normally use payment_plan=none")

    changes = out.get("spending_changes_needed", "")
    if changes and changes.lower() != "none":
        items = [c.strip() for c in changes.split("|") if c.strip()]
        if len(items) > 3:
            add("error", "too_many_changes", "spending_changes_needed", "at most three spending changes allowed")
        events = ctx.index("dataset/financial_events.csv", "event_id")
        seen: Counter[str] = Counter()
        for it in items:
            m = re.fullmatch(r"stop:(\S+)|reduce_to:(\S+):([0-9.]+)", it)
            if not m:
                add("error", "change_format", "spending_changes_needed", f"bad change '{it}'")
                continue
            eid = m.group(1) or m.group(2)
            seen[eid] += 1
            ev = events.get(eid)
            if not ev:
                add("error", "change_unknown_event", "spending_changes_needed", f"{eid} is not in financial_events.csv")
            else:
                if ev.get("user_id") != inp.get("user_id"):
                    add("error", "change_other_user", "spending_changes_needed", f"{eid} belongs to another user")
                flex = ev.get("flexibility", "").lower()
                needed = "stop" if m.group(1) else "reduc"
                if flex == "fixed" or needed not in flex:
                    add("error", "change_not_flexible", "spending_changes_needed",
                        f"{eid} has flexibility '{flex}', which does not allow {'stop' if m.group(1) else 'reduce_to'}")
                if m.group(3) and ev.get("minimum_allowed_amount"):
                    lo = parse_num(ev["minimum_allowed_amount"])
                    if lo is not None and parse_num(m.group(3)) < lo:
                        add("error", "reduce_below_minimum", "spending_changes_needed", f"{eid} reduced below minimum_allowed_amount {lo}")
        for eid, n in seen.items():
            if n > 1:
                add("error", "change_duplicate_event", "spending_changes_needed", f"{eid} both stopped/reduced or repeated")


def rule_october_steps(ctx, out, inp, add):
    status = out.get("deletion_status", "")
    raw = out.get("steps_json", "")
    try:
        steps = json.loads(raw)
    except json.JSONDecodeError as exc:
        add("error", "steps_not_json", "steps_json", f"steps_json does not parse: {exc.msg}")
        return
    if not isinstance(steps, list):
        add("error", "steps_not_array", "steps_json", "steps_json must be a JSON array")
        return
    if status == "NOT_APPLICABLE":
        if steps:
            add("error", "na_with_steps", "steps_json", "NOT_APPLICABLE must use []")
        return
    if not steps:
        add("error", "empty_steps", "steps_json", f"{status} with an empty steps array")
        return
    known_ev = set(ctx.index("dataset/evidence_files.csv", "file_id")) | set(ctx.index("dataset/system_activity.csv", "activity_id")) \
        | set(ctx.index("dataset/user_audit_log.csv", "audit_id"))
    prev_key = None
    phases = set()
    for i, s in enumerate(steps, 1):
        if not isinstance(s, dict):
            add("error", "step_not_object", "steps_json", f"step {i} is not an object")
            continue
        missing = OCT_STEP_KEYS - set(s)
        if missing:
            add("error", "step_missing_keys", "steps_json", f"step {i} missing {sorted(missing)}")
        if s.get("step_no") != i:
            add("error", "step_numbering", "steps_json", f"step {i} has step_no={s.get('step_no')} (must be consecutive from 1)")
        op, phase, state = s.get("operation"), s.get("phase"), s.get("state")
        if op not in OCT_OP_SPEC:
            add("error", "step_bad_operation", "steps_json", f"step {i} operation '{op}' not allowed")
            continue
        exp_phase, exp_state = OCT_OP_SPEC[op]
        if phase != exp_phase or state != exp_state:
            add("error", "step_phase_state", "steps_json", f"step {i} {op} must be phase={exp_phase} state={exp_state}")
        phases.add(phase)
        key = (OCT_PHASE_ORDER.get(phase, 9), OCT_OP_INDEX[op], str(s.get("system_id", "")), str(s.get("resource_id", "")))
        if prev_key and key < prev_key:
            add("error", "step_order", "steps_json", f"step {i} breaks the required phase/operation/system/resource ordering")
        prev_key = key
        ev = str(s.get("evidence_id", "") or "")
        if status == "COMPLETE":
            if phase != "VERIFICATION":
                add("error", "complete_non_verification", "steps_json", f"COMPLETE case has a {phase} step")
            if not ev:
                add("error", "complete_missing_evidence", "steps_json", f"step {i} must cite a file_id/activity_id/audit_id")
        if status == "INCOMPLETE" and phase in {"REMEDIATION", "VERIFICATION"} and ev:
            add("warning", "incomplete_future_evidence", "steps_json", f"step {i} is a future step and should have empty evidence_id")
        if ev and known_ev and ev not in known_ev:
            add("error", "unknown_evidence", "steps_json", f"step {i} cites unknown evidence '{ev}'")
    if status == "INCOMPLETE" and not {"FINDING", "REMEDIATION", "VERIFICATION"} <= phases:
        add("warning", "incomplete_missing_phase", "steps_json", f"INCOMPLETE case lacks phases {sorted({'FINDING','REMEDIATION','VERIFICATION'} - phases)}")


def is_num(v: Any) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def dec_pair(item: dict) -> tuple[str, str]:
    scope = item.get("scope")
    return str(item.get("ad_variant_id") or ""), str((scope.get("scope_id") if isinstance(scope, dict) else scope) or "")


def dec_arrays(out: dict[str, str], add: Callable[..., None]) -> dict[str, list[dict]]:
    """Parse the five JSON cells, reporting cells and items that break the field guide."""
    cells: dict[str, list[dict]] = {}
    for col, required in DEC_JSON_KEYS.items():
        cells[col] = []
        if not out.get(col):
            continue  # already reported as empty_field
        try:
            items = json.loads(out[col])
        except json.JSONDecodeError as exc:
            add("error", "json_not_parsable", col, f"{col} does not parse: {exc.msg}")
            continue
        if not isinstance(items, list):
            add("error", "json_not_array", col, f"{col} must be a JSON array of objects")
            continue
        for i, item in enumerate(items, 1):
            if not isinstance(item, dict):
                add("error", "json_item_not_object", col, f"item {i} is not an object")
                continue
            if required - set(item):
                add("error", "json_missing_keys", col, f"item {i} missing {sorted(required - set(item))}")
            cells[col].append(item)
    return cells


def dec_check_allocations(data: CampaignData, allocs: list[dict], out, inp, add) -> None:
    col, as_of = "allocations_json", inp.get("as_of", "")
    by_scope: dict[str, float] = defaultdict(float)
    seen: Counter[tuple[str, str]] = Counter()
    total = 0.0
    for a in allocs:
        ad_id, scope_id = dec_pair(a)
        name, amt = f"{ad_id} in {scope_id}", a.get("allocation_usd")
        if not is_num(amt) or amt < 0:
            add("error", "allocation_amount", col, f"{name}: allocation_usd {amt!r} is not a non-negative number")
            amt = 0.0
        total += amt
        by_scope[scope_id] += amt
        seen[ad_id, scope_id] += 1
        ad, scope = data.ads.get(ad_id), data.scopes.get(scope_id)
        if not ad:
            add("error", "unknown_ad", col, f"{ad_id} is not in ads.sqlite")
        elif ad["ad_source"] != "campaign" or ad["campaign_id"] != inp.get("campaign_id"):
            add("error", "ad_not_client", col, f"{ad_id} is a {ad['ad_source']} ad of {ad['campaign_id']}, not a client ad of {inp.get('campaign_id')}")
        if not scope:
            add("error", "unknown_scope", col, f"{scope_id} is not in case_scopes.sqlite")
        elif scope["case_id"] != inp.get("case_id"):
            add("error", "scope_other_case", col, f"{scope_id} belongs to {scope['case_id'] or 'the peer archive'}, not this case")
        elif scope["eligible"] != "1":
            add("error", "scope_not_eligible", col, f"{scope_id} is not eligible for this case")
        if not amt:
            continue
        limit = data.current_limit(ad_id, scope_id, as_of)
        if limit and limit["max_spend_usd"] and amt > float(limit["max_spend_usd"]) + 0.01:
            add("error", "over_ad_limit", col, f"{name}: ${amt:g} exceeds {limit['limit_id']} (${limit['max_spend_usd']} in effect at {as_of})")
        rate, cap = data.metrics(ad_id, scope_id, inp)["secondary"], parse_num(inp.get("secondary_limit_pct", ""))
        if rate is None:
            add("warning", "funded_unproven", col, f"{name}: no settled {inp.get('secondary_metric')} at {as_of}, so the limit is not shown to be met")
        elif cap is not None and not meets_limit(rate, inp.get("secondary_operator", ""), cap):
            add("error", "funded_breaches_limit", col, f"{name}: {inp.get('secondary_metric')} is {rate:.2f}%, which fails {inp.get('secondary_operator')} {cap:g}%")
    for (ad_id, scope_id), n in seen.items():
        if n > 1:
            add("error", "duplicate_allocation", col, f"{ad_id} in {scope_id} is listed {n} times")
    for scope_id, amt in by_scope.items():
        scope_cap = data.scopes.get(scope_id, {}).get("max_spend_usd")
        if scope_cap and amt > float(scope_cap) + 0.01:
            add("error", "over_scope_limit", col, f"{scope_id}: ${amt:g} exceeds the scope cap ${scope_cap}")

    budget, left = parse_num(inp.get("budget_usd", "")), parse_num(out.get("unallocated_budget_usd", ""))
    if budget is not None and total > budget + 0.01:
        add("error", "over_budget", col, f"allocations total ${total:g}, above the ${budget:g} budget")
    if left is None or not math.isfinite(left):
        add("error", "unallocated_not_numeric", "unallocated_budget_usd", "unallocated_budget_usd is not numeric")
    elif budget is not None and abs(total + left - budget) > 0.01:
        add("error", "budget_not_reconciled", "unallocated_budget_usd", f"allocations ${total:g} + unallocated ${left:g} != budget ${budget:g}")


def dec_check_metrics(data: CampaignData, metrics: list[dict], inp, add) -> None:
    col = "decision_metrics_json"
    limit, operator = parse_num(inp.get("secondary_limit_pct", "")), inp.get("secondary_operator", "")
    for m in metrics:
        ad_id, scope_id = dec_pair(m)
        name = f"{ad_id} in {scope_id}"
        facts = data.metrics(ad_id, scope_id, inp)
        for part, expected in (("primary", inp.get("objective")), ("secondary", inp.get("secondary_metric"))):
            cell = m.get(part)
            if not isinstance(cell, dict):
                add("error", "metric_not_object", col, f"{name}: {part} is not an object")
                continue
            value, status, fact = cell.get("value"), cell.get("status"), facts[part]
            if status not in DEC_METRIC_STATUS:
                add("error", "metric_status", col, f"{name}: {part} status {status!r} is not one of {', '.join(DEC_METRIC_STATUS)}")
            if value is not None and not is_num(value):
                add("error", "metric_not_numeric", col, f"{name}: {part} value {value!r} is not a number or null")
                continue
            # warnings only: terms stated in the question or another pooling can justify a different number
            if cell.get("name") != expected:
                add("warning", "metric_name", col, f"{name}: {part} is {cell.get('name')!r}, the request asks for {expected!r}")
            elif status == "confirmed" and value is not None:
                if fact is not None and abs(value - fact) > max(0.011, 0.01 * abs(fact)):
                    add("warning", "metric_mismatch", col, f"{name}: {part} is {value}, the reports at as_of give {fact:.2f}")
                elif fact is None and part == "secondary":
                    add("warning", "metric_not_settled", col, f"{name}: secondary is marked confirmed but has no settled report at as_of")
        sec = m.get("secondary")
        if isinstance(sec, dict) and limit is not None:
            if sec.get("limit") != limit or sec.get("operator") != operator:
                add("error", "limit_mismatch", col, f"{name}: limit {sec.get('operator')} {sec.get('limit')} differs from the request's {operator} {limit:g}")
            elif is_num(sec.get("value")) and isinstance(sec.get("meets_limit"), bool) \
                    and sec["meets_limit"] != meets_limit(sec["value"], operator, limit):
                add("error", "meets_limit_wrong", col, f"{name}: meets_limit={sec['meets_limit']} contradicts {sec['value']} {operator} {limit:g}")


def dec_check_sources(data: CampaignData, cells: dict[str, list[dict]], as_of: str, add) -> None:
    col = "comparisons_json"
    for c in cells[col]:
        cid, status = c.get("comparison_id"), c.get("status")
        if status == "proposed":
            if cid is not None:
                add("error", "proposed_with_id", col, f"proposed test must use comparison_id null, not {cid!r}")
            if not c.get("decision_rule"):
                add("warning", "proposed_without_rule", col, "proposed test has no decision_rule")
        elif status == "analyzed":
            if (str(cid),) not in data.ab_tests:
                add("error", "unknown_comparison", col, f"{cid!r} is not in ab_tests.sqlite")
            elif data.sources[str(cid)] > as_of:
                add("error", "evidence_after_cutoff", col, f"{cid} was reported on {data.sources[str(cid)]}, after as_of {as_of}")
            if not c.get("finding"):
                add("warning", "analyzed_without_finding", col, f"{cid} has no finding")
        else:
            add("error", "comparison_status", col, f"status {status!r} is not 'analyzed' or 'proposed'")
    col = "evidence_refs_json"
    for e in cells[col]:
        sid = str(e.get("source_id") or "")
        if sid not in data.sources:
            if not re.search(r"[/.]", sid):  # file paths (briefs, media) are left to the judge
                add("error", "unknown_evidence", col, f"cites unknown source '{sid}'")
        elif data.sources[sid] > as_of:
            add("error", "evidence_after_cutoff", col, f"{sid} is dated {data.sources[sid]}, after as_of {as_of}")


def rule_december(ctx, out, inp, add):
    cells = dec_arrays(out, add)
    if not inp:
        return
    data = ctx.campaigns()
    allocs, metrics = cells["allocations_json"], cells["decision_metrics_json"]
    dec_check_allocations(data, allocs, out, inp, add)
    dec_check_metrics(data, metrics, inp, add)
    for ad_id, scope_id in sorted({dec_pair(a) for a in allocs if a.get("allocation_usd")} - {dec_pair(m) for m in metrics}):
        add("warning", "funded_without_metric", "decision_metrics_json", f"{ad_id} in {scope_id} is funded but has no decision metric")
    dec_check_sources(data, cells, inp.get("as_of", ""), add)


RULES: dict[str, RuleFn] = {
    "confidence_0_1": rule_confidence,
    "august_evidence_ids": rule_august_evidence,
    "august_risky_mute": rule_august_risky,
    "may_escalation_text": rule_may,
    "june_object_part": rule_june_object_part,
    "june_supporting_images": rule_june_images,
    "june_input_echo": rule_june_echo,
    "september_finance": rule_september,
    "october_steps": rule_october_steps,
    "december_plan": rule_december,
}


def weak_justification(text: str) -> str | None:
    t = norm_text(text)
    if not t:
        return "empty"
    if len(t) < 20:
        return "too short"
    if t in GENERIC_PHRASES or any(t.startswith(g) and len(t) < 60 for g in GENERIC_PHRASES):
        return "generic boilerplate"
    return None


def validate(cfg: dict, output: Path, data_root: Path) -> dict[str, Any]:
    ctx = Ctx(cfg, data_root)
    result: dict[str, Any] = {"month": cfg["month"], "output_path": str(output), "data_root": str(data_root),
                              "fatal": [], "header": {}, "coverage": {}, "row_issues": {}, "issue_counts": {}}
    if not output.exists():
        result["fatal"].append(f"output file not found: {output}")
        return result
    header, rows = read_csv(output)
    if not header:
        result["fatal"].append("output.csv is empty (no header)")
        return result

    expected = cfg.get("output_columns")
    if cfg.get("generic") or not expected:
        tmpl = data_root / (cfg.get("output_template") or "dataset/output.csv")
        expected = read_csv(tmpl)[0] if tmpl.exists() else header
    ci = cfg.get("case_insensitive_columns", False)
    header_map = {}
    for col in expected:
        found = find_column(header, col) if ci else (col if col in header else find_column(header, col))
        if found:
            header_map[col] = found
    exact = header == expected
    result["header"] = {
        "expected": expected, "actual": header, "exact_match": exact,
        "missing_columns": [c for c in expected if c not in header_map],
        "extra_columns": [h for h in header if h not in header_map.values()],
        "order_ok": [header_map[c] for c in expected if c in header_map] == [h for h in header if h in header_map.values()],
    }
    if result["header"]["missing_columns"]:
        result["fatal"].append(f"missing required columns: {result['header']['missing_columns']}")

    # normalize rows to canonical column names
    norm_rows = [{c: (r.get(header_map[c]) or "").strip() for c in header_map} for r in rows]
    # input rows
    inputs: list[dict[str, str]] = []
    in_header: list[str] = []
    if cfg.get("input_file") and (data_root / cfg["input_file"]).exists():
        in_header, inputs = read_csv(data_root / cfg["input_file"])

    judged = [c for c in (cfg.get("required_nonempty") or expected)]
    filled = [r for r in norm_rows if any(r.get(c) for c in judged if c in r)]
    if not filled:
        result["fatal"].append("empty submission: no prediction values filled in")

    # keys & coverage
    key_cfg = cfg.get("key") or {}
    pairs: list[tuple[str, dict[str, str], dict[str, str]]] = []
    if key_cfg.get("mode") == "column":
        kcol = key_cfg["column"]
        in_by_key = {}
        if inputs:
            in_col = find_column(in_header, kcol) or kcol
            in_by_key = {(r.get(in_col) or "").strip(): r for r in inputs}
        out_keys = [r.get(kcol, "") for r in norm_rows]
        dup = [k for k, n in Counter(out_keys).items() if n > 1]
        missing = [k for k in in_by_key if k not in set(out_keys)]
        extra = [k for k in out_keys if in_by_key and k not in in_by_key]
        result["coverage"] = {"input_rows": len(inputs), "output_rows": len(norm_rows), "missing_keys": missing,
                              "extra_keys": extra, "duplicate_keys": dup}
        for k, r in zip(out_keys, norm_rows):
            pairs.append((k, r, in_by_key.get(k, {})))
        if "october_sorted" in cfg.get("rules", []) and out_keys != sorted(out_keys):
            result["fatal"].append("rows are not sorted by case_id")
    else:  # row order (May)
        match_cols = key_cfg.get("match_columns", {})
        misaligned = []
        for i, r in enumerate(norm_rows):
            inp = inputs[i] if i < len(inputs) else {}
            for out_col, in_col_name in match_cols.items():
                in_col = find_column(in_header, in_col_name) or in_col_name
                if inp and norm_text(r.get(out_col, ""))[:200] != norm_text(inp.get(in_col, ""))[:200]:
                    misaligned.append(f"row_{i + 1:03d}")
            pairs.append((f"row_{i + 1:03d}", r, {k.lower(): v for k, v in inp.items()}))
        result["coverage"] = {"input_rows": len(inputs), "output_rows": len(norm_rows),
                              "missing_keys": [f"row_{i + 1:03d}" for i in range(len(norm_rows), len(inputs))],
                              "extra_keys": [f"row_{i + 1:03d}" for i in range(len(inputs), len(norm_rows))] if inputs else [],
                              "duplicate_keys": [], "misaligned_rows": misaligned}

    # per-row checks
    counts: Counter[str] = Counter()
    row_issues: dict[str, list[Issue]] = defaultdict(list)
    enums = cfg.get("enums", {})
    for key, out, inp in pairs:
        def add(sev: str, code: str, field: str, msg: str, _key: str = key) -> None:
            row_issues[_key].append({"severity": sev, "code": code, "field": field, "message": msg})
            counts[code] += 1

        for col in cfg.get("required_nonempty", []):
            if col in header_map and not out.get(col):
                add("error", "empty_field", col, f"{col} is empty")
        for col, spec in enums.items():
            val = out.get(col, "")
            if not val:
                continue
            allowed = spec["values"]
            vals = [v.strip() for v in val.split(spec["multi"])] if spec.get("multi") else [val]
            for v in vals:
                ok = v in allowed or (spec.get("case_insensitive") and v.lower() in [a.lower() for a in allowed])
                if not ok:
                    add("error", "invalid_enum", col, f"'{v}' not in allowed values for {col}")
                elif v not in allowed:
                    add("warning", "enum_case", col, f"'{v}' differs in case from the allowed value")
        for jc in JUSTIFICATION_COLUMNS:
            if jc in header_map:
                why = weak_justification(out.get(jc, ""))
                if why:
                    add("warning", "weak_justification", jc, f"{jc} is {why} (judge applies the ~70 cap)")
        for rule in cfg.get("rules", []):
            fn = RULES.get(rule)
            if fn:
                try:
                    fn(ctx, out, inp, add)
                except Exception as exc:  # never crash the pipeline on a single malformed row
                    add("warning", "rule_crashed", rule, f"rule {rule} could not run: {exc}")

    result["row_issues"] = dict(row_issues)
    result["issue_counts"] = dict(counts.most_common())
    n = max(1, len(pairs))
    rows_with_errors = sum(1 for v in row_issues.values() if any(i["severity"] == "error" for i in v))
    cov = result["coverage"]
    result["summary"] = {
        "rows_checked": len(pairs),
        "rows_with_errors": rows_with_errors,
        "rows_clean_pct": round(100 * (n - rows_with_errors) / n, 1),
        "missing_rows": len(cov.get("missing_keys", [])),
        "extra_rows": len(cov.get("extra_keys", [])),
        "fatal": bool(result["fatal"]),
    }
    return result


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--month", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--data-root", required=True)
    ap.add_argument("--json-out")
    ap.add_argument("--quiet", action="store_true", help="print only the summary")
    args = ap.parse_args()
    cfg = month_config(args.month)
    res = validate(cfg, Path(args.output).expanduser().resolve(), Path(args.data_root).expanduser().resolve())
    if args.json_out:
        write_json(Path(args.json_out), res)
    if args.quiet:
        emit({k: res[k] for k in ("month", "fatal", "header", "coverage", "issue_counts", "summary") if k in res})
    else:
        emit(res)
    return 0


if __name__ == "__main__":
    sys.exit(main())
