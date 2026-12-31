#!/usr/bin/env python3
"""Plan and measure lead programmes. Standard library only. No network. It never sends anything.

Subcommands:
  segment  --events E --sends S --params P                  head of each send, decided on the send date
  lists    --people PE --events E --sends S --replies R --suppression X --params P --today YYYY-MM-DD --out DIR
  credit   --events E --sends S --params P [--outcome purchased]

CSV columns (header names, any order):
  people.csv       person_id, email, audience, lawful_basis
  events.csv       person_id, event, date          (event = a stage name from params, or "purchased")
  sends.csv        person_id, date, channel, template, status   (status = failed, delivered or read)
  replies.csv      person_id, date, class          (interested, future_need, not_interested, stop, other)
  suppression.csv  value                           (an email, a person_id or "@domain")

Every number comes from the params JSON. A missing parameter stops the run.
"""
import argparse
import csv
import datetime as dt
import json
import pathlib
import sys

REQUIRED = {
    "segment": ["stages", "active_cutoff_days"],
    "lists": ["stages", "late_stages", "active_cutoff_days", "interested_stale_days", "stuck_days",
              "read_no_reply_min", "future_need_days", "future_nudge_template", "never_reached_days",
              "quiet_days", "internal_domains"],
    "credit": ["stages", "active_cutoff_days", "credit_window_days"],
}
STOP_CLASSES = {"stop"}


class ParamError(Exception):
    pass


def need(params, cmd):
    missing = [k for k in REQUIRED[cmd] if k not in params]
    if missing:
        raise ParamError("set these parameters first: " + ", ".join(missing))


def read_csv(path):
    if not path:
        return []
    with open(path, newline="", encoding="utf-8") as fh:
        return [{k.strip(): (v or "").strip() for k, v in row.items()} for row in csv.DictReader(fh)]


def when(text, end_of_day=False):
    """Parse a date or datetime. A date alone is taken at the end of the day when end_of_day is set."""
    text = text.strip()
    if "T" in text or " " in text:
        return dt.datetime.fromisoformat(text.replace(" ", "T"))
    d = dt.date.fromisoformat(text)
    return dt.datetime.combine(d, dt.time(23, 59, 59) if end_of_day else dt.time(0, 0))


def by_person(rows):
    out = {}
    for r in rows:
        out.setdefault(r["person_id"], []).append(r)
    for v in out.values():
        v.sort(key=lambda r: when(r["date"]))
    return out


def head_at(person_events, moment, params):
    """Return (head, detail, journey_key) for one person at one moment."""
    stages = set(params["stages"])
    past = [e for e in person_events if when(e["date"]) <= moment]
    buys = [e for e in past if e["event"] == "purchased"]
    if buys:
        last = when(buys[-1]["date"])
        active = (moment - last).days <= int(params["active_cutoff_days"])
        return "existing", "active" if active else "inactive", "existing:" + buys[0]["date"]
    funnel = [e for e in past if e["event"] in stages]
    if funnel:
        latest = funnel[-1]
        return "funnel", latest["event"], "funnel:%s:%s" % (latest["event"], latest["date"])
    return "cold", "", "cold"


def is_internal(email, params):
    dom = email.rsplit("@", 1)[-1].lower() if "@" in email else ""
    return dom in {d.lower().lstrip("@") for d in params.get("internal_domains", [])}


def suppressed_set(rows):
    return {r.get("value", "").lower() for r in rows if r.get("value")}


def is_suppressed(person, supp):
    email = person.get("email", "").lower()
    dom = "@" + email.rsplit("@", 1)[-1] if "@" in email else None
    return person["person_id"].lower() in supp or email in supp or (dom in supp if dom else False)


def segment(events, sends, params):
    need(params, "segment")
    ev = by_person(events)
    out = []
    for s in sends:
        h, d, j = head_at(ev.get(s["person_id"], []), when(s["date"], end_of_day=True), params)
        out.append(dict(s, head=h, detail=d, journey=j))
    return out


def build_lists(people, events, sends, replies, supp_rows, params, today):
    need(params, "lists")
    now = dt.datetime.combine(today, dt.time(23, 59, 59))
    ev, sd, rp = by_person(events), by_person(sends), by_person(replies)
    supp = suppressed_set(supp_rows)
    for pid, rs in rp.items():  # a stop reply joins suppression at once
        if any(r["class"] in STOP_CLASSES for r in rs):
            supp.add(pid.lower())
    lists = {k: [] for k in ["interested_no_action", "stuck_late_stage", "open_never_messaged", "read_no_reply",
                             "all_failed", "bought_no_message", "future_need_nudge", "never_reached",
                             "not_interested_hold", "needs_basis"]}
    counts = {"suppressed": 0, "internal": 0}
    days = lambda a: (now - when(a)).days
    for p in people:
        pid = p["person_id"]
        if is_suppressed(p, supp):
            counts["suppressed"] += 1
            continue
        if is_internal(p.get("email", ""), params):
            counts["internal"] += 1
            continue
        if not p.get("lawful_basis"):
            lists["needs_basis"].append(p)
            continue
        pe, ps, pr = ev.get(pid, []), sd.get(pid, []), rp.get(pid, [])
        no_int = [r for r in pr if r["class"] == "not_interested"]
        if no_int and days(no_int[-1]["date"]) <= int(params["quiet_days"]):
            lists["not_interested_hold"].append(p)
            continue
        last_event = pe[-1] if pe else None
        h, d, _ = head_at(pe, now, params)
        interested = [r for r in pr if r["class"] == "interested"]
        if interested:
            r = interested[-1]
            moved = last_event and when(last_event["date"]) > when(r["date"])
            if not moved and days(r["date"]) >= int(params["interested_stale_days"]):
                lists["interested_no_action"].append(p)
        if h == "funnel":
            entered = [e for e in pe if e["event"] == d][-1]["date"]
            if d in params["late_stages"] and days(entered) >= int(params["stuck_days"]):
                lists["stuck_late_stage"].append(p)
            if not any(when(s["date"], True) >= when(entered) for s in ps):
                lists["open_never_messaged"].append(p)
        reads = [s for s in ps if s["status"] == "read"]
        if reads and len(reads) >= int(params["read_no_reply_min"]) and not pr:
            lists["read_no_reply"].append(p)
        if ps and all(s["status"] == "failed" for s in ps):
            lists["all_failed"].append(p)
        if h == "existing":
            last_buy = [e for e in pe if e["event"] == "purchased"][-1]["date"]
            if not any(when(s["date"], True) > when(last_buy, True) for s in ps):
                lists["bought_no_message"].append(p)
        future = [r for r in pr if r["class"] == "future_need"]
        if future:
            sig = future[-1]["date"]
            has_journey = any(e["event"] in params["stages"] or e["event"] == "purchased" for e in pe)
            bought_after = any(e["event"] == "purchased" and when(e["date"]) >= when(sig) for e in pe)
            acted = any(when(e["date"]) > when(sig) for e in pe) or any(when(r["date"]) > when(sig) for r in pr)
            nudged = any(s["template"] == params["future_nudge_template"] and when(s["date"]) >= when(sig)
                         for s in ps)
            if has_journey and not bought_after and not acted and not nudged \
                    and days(sig) >= int(params["future_need_days"]):
                lists["future_need_nudge"].append(p)
        if ps:
            cutoff = now - dt.timedelta(days=int(params["never_reached_days"]))
            recent = [s for s in ps if when(s["date"], True) >= cutoff]
            if recent and not any(s["status"] in ("delivered", "read") for s in recent):
                lists["never_reached"].append(p)
    return lists, counts


def credit(events, sends, params, outcome="purchased"):
    """Credit outcomes to messages.

    Each outcome event goes to the earliest send of that person (any journey) that it falls inside the window of.
    If that send's journey already holds a credit, the event is a repeat and earns nothing more. So every event is
    credited at most once and every journey holds at most one credited outcome. Outcomes before a person's first
    send are organic and are counted once each, apart from credit.
    """
    need(params, "credit")
    window = dt.timedelta(days=int(params["credit_window_days"]))
    seg = segment(events, sends, params)
    ev = by_person(events)
    journeys, per_person = {}, {}
    for s in seg:
        journeys.setdefault((s["person_id"], s["journey"]), []).append(s)
    for (pid, jkey), ss in journeys.items():
        ss.sort(key=lambda s: when(s["date"], True))
        for n, s in enumerate(ss, 1):
            s["message_no"] = n
            per_person.setdefault(pid, []).append(s)
    credited, organic = {}, 0
    for pid, ss in per_person.items():
        ss.sort(key=lambda s: when(s["date"], True))
        first_send = when(ss[0]["date"], True)
        for o in [e for e in ev.get(pid, []) if e["event"] == outcome]:
            om = when(o["date"])
            if om < first_send:
                organic += 1
                continue
            hit = next((s for s in ss if when(s["date"], True) <= om <= when(s["date"], True) + window), None)
            if hit is not None and (pid, hit["journey"]) not in credited:
                credited[(pid, hit["journey"])] = (hit, o)
    rows = []
    for (pid, jkey), ss in journeys.items():
        hit = credited.get((pid, jkey))
        rows.append({"person_id": pid, "journey": jkey, "head": ss[0]["head"], "detail": ss[0]["detail"],
                     "messages": len(ss), "credited_message_no": hit[0]["message_no"] if hit else "",
                     "credited_template": hit[0]["template"] if hit else "",
                     "outcome_date": hit[1]["date"] if hit else ""})
    return rows, organic


def summarise_credit(rows):
    heads = {}
    for r in rows:
        k = r["head"] + (":" + r["detail"] if r["detail"] else "")
        tot, won = heads.get(k, (0, 0))
        heads[k] = (tot + 1, won + (1 if r["credited_message_no"] != "" else 0))
    moves = {}
    for r in rows:
        if r["credited_message_no"] != "":
            moves[r["credited_message_no"]] = moves.get(r["credited_message_no"], 0) + 1
    lines = ["head\tjourneys\tcredited\trecovery_rate"]
    for k in sorted(heads):
        tot, won = heads[k]
        lines.append("%s\t%d\t%d\t%.1f%%" % (k, tot, won, 100.0 * won / tot))
    lines.append("message_no\tcredited_outcomes")
    for k in sorted(moves):
        lines.append("%s\t%d" % (k, moves[k]))
    return "\n".join(lines)


def write_csv(path, rows):
    path = pathlib.Path(path)
    if not rows:
        path.write_text("", encoding="utf-8")
        return
    keys = list(rows[0].keys())
    with open(path, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=keys)
        w.writeheader()
        w.writerows(rows)


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "demand-generation-manager-agent"
CREW_KEYS = {'params_file': ('--params', None), 'suppression_file': ('--suppression', 'lists'), 'outcome': ('--outcome', 'credit')}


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


def main(argv=None):
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["segment", "lists", "credit"])
    for f in ("people", "events", "sends", "replies", "suppression", "params", "out", "today"):
        ap.add_argument("--" + f)
    ap.add_argument("--outcome", default="purchased")
    a = ap.parse_args(argv)
    if not a.params:
        print("--params is required: every rule number is yours to set", file=sys.stderr)
        return 2
    params = json.loads(pathlib.Path(a.params).read_text(encoding="utf-8"))
    try:
        if a.cmd == "segment":
            for r in segment(read_csv(a.events), read_csv(a.sends), params):
                print("\t".join([r["person_id"], r["date"], r["template"], r["head"], r["detail"]]))
        elif a.cmd == "lists":
            if not (a.today and a.out and a.suppression):
                print("lists needs --today, --out and --suppression (an empty file is fine)", file=sys.stderr)
                return 2
            lists, counts = build_lists(read_csv(a.people), read_csv(a.events), read_csv(a.sends),
                                        read_csv(a.replies), read_csv(a.suppression), params,
                                        dt.date.fromisoformat(a.today))
            out = pathlib.Path(a.out)
            out.mkdir(parents=True, exist_ok=True)
            lines = ["removed suppressed: %d" % counts["suppressed"], "removed internal or test: %d" % counts["internal"]]
            for name, rows in lists.items():
                write_csv(out / (name + ".csv"), rows)
                lines.append("%s: %d" % (name, len(rows)))
            (out / "counts.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
            print("\n".join(lines))
        else:
            rows, organic = credit(read_csv(a.events), read_csv(a.sends), params, a.outcome)
            print(summarise_credit(rows))
            print("organic (outcome before any send, not credited): %d" % organic)
    except ParamError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
