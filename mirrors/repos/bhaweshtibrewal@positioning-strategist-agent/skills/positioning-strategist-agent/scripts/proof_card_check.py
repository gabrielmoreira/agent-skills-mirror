#!/usr/bin/env python3
"""Check a Proof Card (JSON) and the deal data behind it for gaps, broken rules and claims too weak to print.

Usage:
    python3 proof_card_check.py card.json [--json] [--scale-max N] [--statement-max N] [--min-deals N]
        [--min-reach N] [--min-sources N]
    python3 proof_card_check.py guess.json --no-customers [--min-talks N]

--no-customers (or "mode": "talks" in the file) checks a card made before the first deal: talks in place of deals, and
every field marked as a guess. It never lets a guess look like proof.

Exit codes: 0 = no findings, 1 = findings, 2 = the card could not be read.
Standard library only. No network. The format is in references/proof-card.md.
"""
from __future__ import annotations

import argparse
import json
import re
import sys

CARD_FIELDS = ["trigger", "people", "old_routine", "promise", "proof_grade", "shelf_phrase", "depth", "turn_away"]
GRADES = {"measured", "seen", "said"}
PUBLIC_GRADES = {"measured", "seen"}
DEPTHS = {"teach", "show", "prove"}
OUTCOMES = {"win", "loss"}
DEAL_FIELDS = ["trigger", "first_question", "old_routine", "signer", "days_to_close"]
VAGUE = ["everyone", "anyone", "any business", "all teams", "all sizes", "best", "world-class", "seamless",
         "revolutionary", "next-generation", "cutting-edge", "game-changing", "unlock", "supercharge", "effortless"]
DEFAULTS = {"scale_max": 5, "statement_max": 75, "min_deals": 12, "min_reach": 50, "min_sources": 3, "min_talks": 5}
TALK_FIELDS = ["who", "trigger", "first_question", "old_routine"]
GUESS = "guess:"


def _has(text: str, phrase: str) -> bool:
    pat = r"(?<![a-z0-9])" + re.escape(phrase.lower()) + r"(?![a-z0-9])"
    return re.search(pat, (text or "").lower()) is not None


def _blank(value) -> bool:
    return not str(value if value is not None else "").strip()


def _obj(value) -> dict:
    return value if isinstance(value, dict) else {}


def _list(value) -> list:
    return value if isinstance(value, list) else []


def depth_from(noticed_trigger: bool, believes_tool: bool, heard_of_us: bool) -> str:
    """The one depth rule: not noticed = teach; noticed, believes a tool can and heard of us = prove; else show."""
    if not noticed_trigger:
        return "teach"
    if believes_tool and heard_of_us:
        return "prove"
    return "show"


def lead_by_rules(clusters: list[dict], min_reach: int) -> str | None:
    """Most wins, then shortest close, then the reach gate, then lowest loss rate, then the costliest old routine."""
    able = [c for c in clusters if isinstance(c.get("reachable_accounts"), (int, float))
            and c["reachable_accounts"] >= min_reach]
    if not able:
        return None

    def key(c: dict):
        wins = c.get("wins") or 0
        losses = c.get("losses") or 0
        rate = losses / (wins + losses) if wins + losses else 1.0
        return (-wins, c.get("median_days", 10 ** 6), rate, -(c.get("old_routine_cost") or 0))

    return sorted(able, key=key)[0].get("name")


def check_card(doc: dict, scale_max: int = DEFAULTS["scale_max"], statement_max: int = DEFAULTS["statement_max"],
               min_deals: int = DEFAULTS["min_deals"], min_reach: int = DEFAULTS["min_reach"],
               min_sources: int = DEFAULTS["min_sources"]) -> list[dict]:
    """Return findings as {"field", "rule", "message"}."""
    out: list[dict] = []

    def add(field: str, rule: str, message: str) -> None:
        out.append({"field": field, "rule": rule, "message": message})

    if _blank(doc.get("product")):
        add("product", "missing", "product is empty")

    # Step 1: the win file.
    deals = [d for d in _list(doc.get("deals")) if isinstance(d, dict)]
    if len(deals) < min_deals:
        add("deals", "thin-win-file", f"{len(deals)} deals in the win file; use the last {min_deals} wins and losses")
    by_id = {}
    for n, d in enumerate(deals, 1):
        tag = str(d.get("id") or n)
        by_id[tag] = d
        if d.get("outcome") not in OUTCOMES:
            add(f"deals/{tag}", "outcome", "outcome must be 'win' or 'loss'")
        for key in DEAL_FIELDS:
            if _blank(d.get(key)):
                add(f"deals/{tag}", f"missing-{key}", f"record the {key.replace('_', ' ')}")
        if d.get("outcome") == "loss" and _blank(d.get("loss_reason")):
            add(f"deals/{tag}", "missing-loss_reason", "a loss needs its reason")

    # Step 2: trigger clusters and the lead pick.
    clusters = [c for c in _list(doc.get("clusters")) if isinstance(c, dict)]
    names = {c.get("name") for c in clusters}
    lead_name = doc.get("lead_cluster")
    if not clusters:
        add("clusters", "missing", "group the deals into trigger clusters")
    for c in clusters:
        for key in ("trigger", "first_question"):
            if _blank(c.get(key)):
                add(f"clusters/{c.get('name') or '?'}", f"missing-{key}", f"a cluster is a trigger plus a first question")
    if _blank(lead_name):
        add("lead_cluster", "missing", "name the lead cluster")
    elif lead_name not in names:
        add("lead_cluster", "unknown-cluster", "lead_cluster is not one of the clusters")
    elif clusters:
        expected = lead_by_rules(clusters, min_reach)
        if expected is None:
            add("lead_cluster", "no-reachable-cluster", f"no cluster has {min_reach} accounts you can list")
        elif expected != lead_name:
            add("lead_cluster", "lead-not-by-rules", f"the pick rules choose '{expected}'; change the pick or the data")

    # Step 3: the proof ledger.
    claims = [c for c in _list(doc.get("claims")) if isinstance(c, dict)]
    if not claims:
        add("claims", "missing", "grade at least one claim in the proof ledger")
    for n, c in enumerate(claims, 1):
        if str(c.get("grade") or "").lower() not in GRADES:
            add(f"claims/{n}", "grade", "grade must be measured, seen or said")
        if _blank(c.get("source")):
            add(f"claims/{n}", "no-source", "every claim names where it came from")

    # The card itself.
    card = _obj(doc.get("card"))
    for key in CARD_FIELDS:
        if _blank(card.get(key)):
            add(f"card/{key}", "missing", f"{key.replace('_', ' ')} is empty")
    present = [k for k in card if k in CARD_FIELDS]
    if present != [k for k in CARD_FIELDS if k in card]:
        add("card", "field-order", "keep the card fields in order: " + ", ".join(CARD_FIELDS))
    for key in ("people", "promise"):
        for word in VAGUE:
            if _has(str(card.get(key) or ""), word):
                add(f"card/{key}", "vague-word", f"'{word}' says nothing a buyer can check")

    lead = next((c for c in clusters if c.get("name") == lead_name), None)
    if lead and not _blank(card.get("trigger")) and str(card["trigger"]).strip().lower() != str(lead.get("trigger") or "").strip().lower():
        add("card/trigger", "trigger-mismatch", "the card trigger must be the lead cluster's trigger")

    # Step 4: promise and swap test.
    unit = str(doc.get("promise_unit") or "")
    if _blank(unit):
        add("promise_unit", "missing", "name the buyer's own unit for the promise")
    elif not _has(str(card.get("promise") or ""), unit):
        add("card/promise", "unit-missing", f"the promise does not use the buyer's unit '{unit}'")
    swap = _obj(doc.get("swap_test"))
    for side in ("rival", "old_routine"):
        if not isinstance(swap.get(side), bool):
            add("swap_test", f"missing-{side}", f"swap_test.{side} must be true or false")
        elif swap[side]:
            add("swap_test", "swap-fails", f"the promise stays true with the {side.replace('_', ' ')} in its place; drop it")

    # Proof grade: only Measured or Seen in public.
    grade = str(card.get("proof_grade") or "").lower()
    if grade and grade not in GRADES:
        add("card/proof_grade", "grade", "proof grade must be measured, seen or said")
    elif grade == "said":
        add("card/proof_grade", "said-in-public", "Said proof stays internal; find Measured or Seen proof")
    proof = str(doc.get("proof") or "")
    if _blank(proof):
        add("proof", "missing", "quote the ledger claim the card stands on")
    else:
        match = [c for c in claims if str(c.get("text") or "").strip().lower() == proof.strip().lower()]
        if not match:
            add("proof", "not-in-ledger", "the proof must be a claim from the ledger, word for word")
        elif str(match[0].get("grade") or "").lower() != grade:
            add("proof", "grade-mismatch", "the card grade must match the ledger grade of its proof")

    # Step 5: the search shelf.
    shelf = _obj(doc.get("shelf"))
    sources = [s for s in _list(shelf.get("sources")) if str(s).strip()]
    if len(sources) < min_sources and shelf.get("plain_noun_phrase") is not True:
        add("shelf", "shelf-unsourced",
            f"{len(sources)} sources for the shelf phrase; find {min_sources} or fall back to a plain noun phrase")

    # Step 6: explain depth.
    answers = _obj(doc.get("depth_answers"))
    keys = ("noticed_trigger", "believes_tool", "heard_of_us")
    if not all(isinstance(answers.get(k), bool) for k in keys):
        add("depth_answers", "missing", "answer all three depth questions with true or false")
    else:
        want = depth_from(*(answers[k] for k in keys))
        got = str(card.get("depth") or "").lower()
        if got and got not in DEPTHS:
            add("card/depth", "depth-value", "depth must be teach, show or prove")
        elif got and got != want:
            add("card/depth", "depth-mismatch", f"the three answers give '{want}', not '{got}'")

    # Step 7: the turn-away line rests on lost or churned deals.
    basis = [str(x) for x in _list(doc.get("turn_away_from"))]
    if not basis:
        add("turn_away_from", "turn-away-unsupported", "list the lost or churned deals the turn-away line comes from")
    for tag in basis:
        d = by_id.get(tag)
        if d is None:
            add("turn_away_from", "unknown-deal", f"deal '{tag}' is not in the win file")
        elif d.get("outcome") != "loss" and d.get("churned") is not True:
            add("turn_away_from", "not-lost", f"deal '{tag}' was neither lost nor churned")

    # The statement.
    statement = str(doc.get("statement") or "")
    if _blank(statement):
        add("statement", "missing", "write the statement from the card")
    else:
        n = len(re.findall(r"[A-Za-z0-9']+", statement))
        if n > statement_max:
            add("statement", "too-long", f"statement has {n} words; keep it to {statement_max}")
        parts = [("product", doc.get("product")), ("shelf_phrase", card.get("shelf_phrase")),
                 ("people", card.get("people")), ("trigger", card.get("trigger")),
                 ("turn_away", card.get("turn_away"))]
        for key, val in parts:
            if not _blank(val) and not _has(statement, str(val)):
                add("statement", f"no-{key}", f"the statement does not use the card's {key.replace('_', ' ')}")
        for marker in ("right after", "Proof:", "Not for"):
            if marker.lower() not in statement.lower():
                add("statement", "template", f"the statement is missing '{marker}'")
        for word in VAGUE:
            if _has(statement, word):
                add("statement", "vague-word", f"'{word}' in the statement")

    # Optional reader scores: one 1..scale_max score per card field from each reader.
    reviews = [r for r in _list(doc.get("reviews")) if isinstance(r, dict)]
    for r in reviews:
        who = r.get("reader") or "?"
        for key, s in _obj(r.get("scores")).items():
            if key not in CARD_FIELDS:
                add(f"reviews/{who}", "unknown-field", f"'{key}' is not a card field")
            elif not isinstance(s, int) or not 1 <= s <= scale_max:
                add(f"reviews/{who}", "score-range", f"{key} must be a whole number from 1 to {scale_max}")
    if len(reviews) >= 2:
        for key in CARD_FIELDS:
            vals = [_obj(r.get("scores")).get(key) for r in reviews]
            vals = [v for v in vals if isinstance(v, int)]
            if len(vals) >= 2 and max(vals) - min(vals) >= 2:
                add(f"reviews/{key}", "review-gap", "readers differ by 2 or more; talk it through before you sign off")
    return out


def check_talks(doc: dict, min_talks: int = DEFAULTS["min_talks"], statement_max: int = DEFAULTS["statement_max"]) -> list[dict]:
    """The card before the first customer. Findings as in check_card."""
    out: list[dict] = []

    def add(field: str, rule: str, message: str) -> None:
        out.append({"field": field, "rule": rule, "message": message})

    if _blank(doc.get("product")):
        add("product", "missing", "product is empty")
    if _list(doc.get("deals")):
        add("deals", "has-deals", "there are deals in the file: run the check without --no-customers")
    talks = [t for t in _list(doc.get("talks")) if isinstance(t, dict)]
    if len(talks) < min_talks:
        add("talks", "thin-talks", f"{len(talks)} talks; have {min_talks} with people who could buy")
    counts: dict[str, int] = {}
    for n, t in enumerate(talks, 1):
        for key in TALK_FIELDS:
            if _blank(t.get(key)):
                add(f"talks/{t.get('id') or n}", f"missing-{key}", f"record the {key.replace('_', ' ')}, or 'Unknown'")
        trigger = str(t.get("trigger") or "").strip().lower()
        if trigger and trigger != "unknown":
            counts[trigger] = counts.get(trigger, 0) + 1
    lead = str(doc.get("lead_trigger") or "").strip().lower()
    if not lead:
        add("lead_trigger", "missing", "name the trigger most talks share")
    elif counts and counts.get(lead, 0) < max(counts.values()):
        add("lead_trigger", "lead-not-by-talks", "another trigger came up in more talks")

    card = _obj(doc.get("card"))
    for key in CARD_FIELDS:
        value = str(card.get(key) or "").strip()
        if not value:
            add(f"card/{key}", "missing", f"{key.replace('_', ' ')} is empty")
        elif key == "proof_grade":
            if value.lower() != "guess":
                add("card/proof_grade", "proof-too-strong", "with no customers the proof grade is 'guess'")
        elif not value.lower().startswith(GUESS):
            add(f"card/{key}", "not-marked-guess", "start the field with 'Guess:'")
    for key in ("people", "promise"):
        for word in VAGUE:
            if _has(str(card.get(key) or ""), word):
                add(f"card/{key}", "vague-word", f"'{word}' says nothing a buyer can check")
    if re.search(r"\d", str(card.get("promise") or "")):
        add("card/promise", "number-without-proof", "no number in the promise before someone has measured one")
    swap = _obj(doc.get("swap_test"))
    for side in ("rival", "old_routine"):
        if not isinstance(swap.get(side), bool):
            add("swap_test", f"missing-{side}", f"swap_test.{side} must be true or false")
        elif swap[side]:
            add("swap_test", "swap-fails", f"the promise stays true with the {side.replace('_', ' ')} in its place; drop it")
    if _blank(doc.get("next_proof")):
        add("next_proof", "missing", "name the one thing that would turn a guess into proof")
    statement = str(doc.get("statement") or "").strip()
    if not statement:
        add("statement", "missing", "write the statement from the card")
    else:
        n = len(re.findall(r"[A-Za-z0-9']+", statement))
        if n > statement_max:
            add("statement", "too-long", f"statement has {n} words; keep it to {statement_max}")
        if not statement.lower().startswith(GUESS):
            add("statement", "not-marked-guess", "start the statement with 'Guess:'")
        if "proof: none yet" not in statement.lower():
            add("statement", "proof-too-strong", "the statement says 'Proof: none yet'")
        for word in VAGUE:
            if _has(statement, word):
                add("statement", "vague-word", f"'{word}' in the statement")
    return out


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "positioning-strategist-agent"
CREW_KEYS = {'scale_max': ('--scale-max', None), 'statement_max': ('--statement-max', None)}


def _read_crew_keys(path):
    """Read `key: value` lines above the first `## ` heading of a .crew/ file. Missing file: no keys."""
    import re as _re
    keys = {}
    try:
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
    except OSError:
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
        subs = (sub,) if isinstance(sub, str) else tuple(sub or ())
        if key not in keys or (subs and not any(x in rest for x in subs)) or "-h" in rest or "--help" in rest:
            continue
        if any(x == flag or x.startswith(flag + "=") for x in rest):
            continue
        rest += [flag, keys[key]]
    return rest


def main(argv: list[str] | None = None) -> int:
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("card")
    ap.add_argument("--json", action="store_true", help="print findings as JSON")
    ap.add_argument("--scale-max", type=int, default=DEFAULTS["scale_max"])
    ap.add_argument("--statement-max", type=int, default=DEFAULTS["statement_max"])
    ap.add_argument("--min-deals", type=int, default=DEFAULTS["min_deals"])
    ap.add_argument("--min-reach", type=int, default=DEFAULTS["min_reach"])
    ap.add_argument("--min-sources", type=int, default=DEFAULTS["min_sources"])
    ap.add_argument("--no-customers", action="store_true", help="talks in place of deals, every field marked as a guess")
    ap.add_argument("--min-talks", type=int, default=DEFAULTS["min_talks"])
    args = ap.parse_args(argv)
    try:
        with open(args.card, encoding="utf-8") as fh:
            doc = json.load(fh)
        if not isinstance(doc, dict):
            raise ValueError("top level must be an object")
    except (OSError, ValueError) as exc:
        print(f"cannot read card: {exc}", file=sys.stderr)
        return 2
    if args.no_customers or doc.get("mode") == "talks":
        findings = check_talks(doc, args.min_talks, args.statement_max)
    else:
        findings = check_card(doc, args.scale_max, args.statement_max, args.min_deals, args.min_reach,
                              args.min_sources)
    if args.json:
        print(json.dumps(findings, indent=2))
    else:
        for f in findings:
            print(f"{f['field']}: {f['rule']}: {f['message']}")
        print(f"{len(findings)} finding(s)")
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
