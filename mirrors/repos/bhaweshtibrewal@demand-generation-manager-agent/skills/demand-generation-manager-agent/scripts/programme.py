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
  suppression.csv  value                           (an email, a person_id or "@domain". Columns named email or
                   person_id work too. So does a plain list of emails with no header line)

Every number comes from the params JSON. A missing parameter stops the run. So does a suppression list that is empty or
has no known column, a date that cannot be read and a class or status that is not in the lists above (any case is fine).

What it does not see: opt-outs that never reached the suppression list or the replies file, the same person under another
address and subdomains of a listed domain. An outcome on the day of a send is not credited when one of the two has no
time: the run says how many there were.
Exit codes: 0 done, 2 stopped, with the reason.
"""
import argparse
import csv
import datetime as dt
import io
import json
import pathlib
import re
import sys

REQUIRED = {
    "segment": ["stages", "active_cutoff_days"],
    "lists": ["stages", "late_stages", "active_cutoff_days", "interested_stale_days", "stuck_days",
              "read_no_reply_min", "future_need_days", "future_nudge_template", "never_reached_days",
              "quiet_days", "internal_domains"],
    "credit": ["stages", "active_cutoff_days", "credit_window_days"],
}
STOP_CLASSES = {"stop"}
CLASSES = {"interested", "future_need", "not_interested", "stop", "other"}
STATUSES = {"failed", "delivered", "read"}
NO_BASIS = {"", "no", "n", "none", "n/a", "na", "unknown", "false", "0", "-", "?", "tbd"}
COLUMNS = {"people": ("person_id", "email", "lawful_basis"), "events": ("person_id", "event", "date"),
           "sends": ("person_id", "date", "template"), "replies": ("person_id", "date", "class")}
KNOWN = {"person_id", "email", "audience", "lawful_basis", "event", "date", "channel", "template", "status", "class"}
EMAIL = re.compile(r"[^@\s<>,;:\"'()\[\]]+@[\w-]+(?:\.[\w-]+)+")
DOMAIN = re.compile(r"(?:\*?@|\*\.)?([\w-]+(?:\.[\w-]+)+)")
SUPP_EMAIL = {"email", "e mail", "email address", "e mail address", "domain"}
SUPP_ID = {"value", "person id", "id"}
INVISIBLE = dict.fromkeys(map(ord, "\u200b\u200c\u200d\u2060\ufeff"))


class ParamError(Exception):
    pass


def need(params, cmd):
    missing = [k for k in REQUIRED[cmd] if k not in params]
    if missing:
        raise ParamError("set these parameters first: " + ", ".join(missing))


def norm(text):
    return str(text or "").translate(INVISIBLE).strip().lower()


def fold(text):
    """Compare words without case, and with a space, a hyphen and an underscore taken as the same."""
    return re.sub(r"[\s_-]+", "_", norm(text))


def read_text(path):
    """Text of a file saved as UTF-8 (with or without a mark) or UTF-16 with a mark. Anything else stops the run."""
    raw = pathlib.Path(path).read_bytes()
    try:
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    except UnicodeDecodeError:
        text = "\0"
    if "\0" in text:
        raise ParamError("%s is not UTF-8 text: save it again as CSV UTF-8" % path)
    return text


def read_csv(path, kind):
    """Rows of one input file, checked: known columns in any case, no shifted cells, every date readable."""
    if not path:
        return []
    reader = csv.DictReader(io.StringIO(read_text(path), newline=""))
    names = {k: fold(k) if fold(k) in KNOWN else k.strip() for k in reader.fieldnames or []}
    missing = [c for c in COLUMNS[kind] if c not in names.values()]
    if missing:
        raise ParamError("%s has no column named %s" % (path, ", ".join(missing)))
    rows = []
    for r in reader:
        if r.get(None):
            raise ParamError("%s, line %d: more cells than the header" % (path, reader.line_num))
        row = {names[k]: (v or "").strip() for k, v in r.items()}
        if not row["person_id"]:
            raise ParamError("%s, line %d: person_id is blank" % (path, reader.line_num))
        if kind == "people" and row["email"] and not EMAIL.search(norm(row["email"])):
            raise ParamError("%s, line %d: %r is not an email, so nobody can look it up in the suppression list. Correct it or leave it blank" % (
                path, reader.line_num, row["email"]))
        if kind != "people":
            try:
                when(row["date"])
            except ValueError:
                raise ParamError("%s, line %d: date %r cannot be read, write it as YYYY-MM-DD" % (
                    path, reader.line_num, row["date"]))
        rows.append(row)
    return rows


def entries(cell):
    """The emails in a cell, or its domain written as "@x.example". Empty when the cell is neither."""
    found = EMAIL.findall(norm(cell))
    m = DOMAIN.fullmatch(norm(cell))
    return found or (["@" + m.group(1)] if m else [])


def read_suppression(path):
    """Every entry of the list as {"value": ...}. Stops on a list it cannot read in full: it protects people."""
    text = read_text(path)
    first = text.lstrip().split("\n", 1)[0]
    delim = next((d for d in ",;\t" if d in first), ",")
    lines = [(i, [c.strip() for c in r]) for i, r in enumerate(csv.reader(io.StringIO(text, newline=""), delimiter=delim), 1)]
    lines = [(i, r) for i, r in lines if any(r)]
    hint = "If nobody has opted out yet, add one line: @nobody.invalid"
    if not lines:
        raise ParamError("suppression list %s is empty. %s" % (path, hint))
    head = None
    if not any(entries(c) for c in lines[0][1]):
        head = [fold(c).replace("_", " ") for c in lines[0][1]]
        cols = [i for i, h in enumerate(head) if h in SUPP_EMAIL | SUPP_ID] or [
            i for i, h in enumerate(head) if h in ("address", "name")]
        if not cols:
            raise ParamError('suppression list %s has no column named "value", "email" or "person_id" (found: %s)' % (
                path, ", ".join(lines[0][1])))
        lines = lines[1:]
    out = []
    for i, r in lines:
        cells = [(head[c], r[c]) for c in cols if c < len(r) and r[c]] if head else [
            ("email", c) for c in r if "@" in c] or [("email", r[0])]
        if not cells:
            raise ParamError("suppression list %s, row %d: no email and no person_id" % (path, i))
        for name, cell in cells:
            got = entries(cell)
            if name not in SUPP_ID and not got:
                raise ParamError("suppression list %s, row %d: %r is not an email or a domain" % (path, i, cell))
            out += [{"value": v} for v in got + ([norm(cell)] if name in SUPP_ID and norm(cell) not in got else [])]
    if not out:
        raise ParamError("suppression list %s has a header and no entries. %s" % (path, hint))
    return out


def when(text, end_of_day=False):
    """Parse a date or datetime. A date alone is taken at the end of the day when end_of_day is set."""
    text = text.strip()
    if "T" in text or " " in text:
        moment = dt.datetime.fromisoformat(text.replace(" ", "T"))
        return moment.astimezone(dt.timezone.utc).replace(tzinfo=None) if moment.tzinfo else moment
    d = dt.date.fromisoformat(text)
    return dt.datetime.combine(d, dt.time(23, 59, 59) if end_of_day else dt.time(0, 0))


def has_time(text):
    return "T" in text.strip() or " " in text.strip()


def clean_params(params, cmd):
    """The params with their shapes checked and late stages spelled as in stages."""
    need(params, cmd)
    for k in ("stages", "late_stages", "internal_domains"):
        if k in REQUIRED[cmd] and (not isinstance(params[k], list) or any(not isinstance(v, str) for v in params[k])):
            raise ParamError("parameter %s must be a list of names" % k)
    for k in REQUIRED[cmd]:
        if k.endswith(("_days", "_min")):
            try:
                int(params[k])
            except (TypeError, ValueError):
                raise ParamError("parameter %s must be a whole number" % k)
    params = dict(params)
    if "late_stages" in REQUIRED[cmd]:
        spelled = {fold(x): x for x in params["stages"]}
        unknown = [x for x in params["late_stages"] if fold(x) not in spelled]
        if unknown:
            raise ParamError("late_stages holds a name that is not in stages: " + ", ".join(unknown))
        params["late_stages"] = [spelled[fold(x)] for x in params["late_stages"]]
    return params


def spell_events(events, params, outcome="purchased"):
    """Events with the spelling of the params. An event that is in no list is kept as it is, and unknown_events names it."""
    spelled = {fold(x): x for x in ["purchased", outcome] + list(params["stages"])}
    return [dict(e, event=spelled.get(fold(e["event"]), e["event"])) for e in events]


def unknown_events(events, params, outcome="purchased"):
    known = {fold(x) for x in ["purchased", outcome] + list(params["stages"])}
    out = {}
    for e in events:
        if fold(e["event"]) not in known:
            out[e["event"]] = out.get(e["event"], 0) + 1
    return out


def spell_words(rows, key, known):
    """Rows with one column in lower case. A word that is not in the list stops the run and is named."""
    bad = sorted({r.get(key, "") for r in rows if fold(r.get(key, "")) not in known})
    if bad:
        raise ParamError("%s holds %s. Use one of: %s" % (
            key, ", ".join(repr(b) for b in bad), ", ".join(sorted(known))))
    return [dict(r, **{key: fold(r[key])}) for r in rows]


def same_day_unordered(events, sends, outcome):
    """Outcomes on the day of a send of the same person where one of the two has no time, so nobody can say which was first."""
    days = {}
    for s in sends:
        days.setdefault((s["person_id"], when(s["date"]).date()), []).append(has_time(s["date"]))
    return sum(1 for e in events if e["event"] == outcome and (e["person_id"], when(e["date"]).date()) in days
               and not (has_time(e["date"]) and all(days[(e["person_id"], when(e["date"]).date())])))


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


def addresses(cell):
    """Every email in a cell of the people file: Name <address> and two emails in one cell are read too."""
    return EMAIL.findall(norm(cell))


def is_internal(email, params):
    inside = {d.lower().lstrip("@") for d in params.get("internal_domains", [])}
    return any(e.rsplit("@", 1)[-1] in inside for e in addresses(email))


def suppressed_set(rows):
    out = set()
    for r in rows:
        if norm(r.get("value")):
            out.add(norm(r["value"]))
            out.update(entries(r["value"]))
    return out


def is_suppressed(person, supp):
    return norm(person["person_id"]) in supp or any(
        e in supp or "@" + e.rsplit("@", 1)[-1] in supp for e in addresses(person.get("email", "")))


def segment(events, sends, params):
    params = clean_params(params, "segment")
    ev = by_person(spell_events(events, params))
    out = []
    for s in sends:
        h, d, j = head_at(ev.get(s["person_id"], []), when(s["date"], end_of_day=True), params)
        out.append(dict(s, head=h, detail=d, journey=j))
    return out


def build_lists(people, events, sends, replies, supp_rows, params, today):
    params = clean_params(params, "lists")
    events = spell_events(events, params)
    sends, replies = spell_words(sends, "status", STATUSES), spell_words(replies, "class", CLASSES)
    now = dt.datetime.combine(today, dt.time(23, 59, 59))
    ev, sd, rp = by_person(events), by_person(sends), by_person(replies)
    supp = suppressed_set(supp_rows)
    for pid, rs in rp.items():  # a stop reply joins suppression at once
        if any(r["class"] in STOP_CLASSES for r in rs):
            supp.add(norm(pid))
    size = -1
    while size != len(supp):  # the same person on two rows, by id or by email, is suppressed on both
        size = len(supp)
        for p in people:
            if is_suppressed(p, supp):
                supp.update([norm(p["person_id"])] + addresses(p.get("email", "")))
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
        if norm(p.get("lawful_basis")) in NO_BASIS:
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
    params = clean_params(params, "credit")
    events = spell_events(events, params, outcome)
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
    note = lambda text: print("note: " + text, file=sys.stderr)
    try:
        params = json.loads(read_text(a.params))
        if not isinstance(params, dict):
            raise ParamError("%s is not a set of parameters" % a.params)
        if a.cmd != "lists" and not (a.events and a.sends):
            print("%s needs --events and --sends" % a.cmd, file=sys.stderr)
            return 2
        if a.cmd == "lists" and not (a.today and a.out and a.suppression and a.people):
            print("lists needs --people, --today, --out and --suppression", file=sys.stderr)
            return 2
        events, sends = read_csv(a.events, "events"), read_csv(a.sends, "sends")
        if a.cmd != "lists" and not sends:
            raise ParamError("%s has no rows: nothing to measure" % a.sends)
        outcome = a.outcome if a.cmd == "credit" else "purchased"
        need(params, a.cmd)
        clean_params(params, a.cmd)
        odd = unknown_events(events, params, outcome)
        if odd:
            note("events that are in no list of the params and count for nothing: " + ", ".join(
                "%s (%d)" % (k or "blank", odd[k]) for k in sorted(odd)))
        if a.cmd == "segment":
            for r in segment(events, sends, params):
                print("\t".join([r["person_id"], r["date"], r["template"], r["head"], r["detail"]]))
            unordered = same_day_unordered(spell_events(events, params), sends, "purchased")
            if unordered:
                note("%d purchase(s) fell on the day of a send and one of the two has no time: counted as before it" % unordered)
        elif a.cmd == "lists":
            people, replies = read_csv(a.people, "people"), read_csv(a.replies, "replies")
            if not people:
                raise ParamError("%s has no rows: nobody to put on a list" % a.people)
            supp = read_suppression(a.suppression)
            try:
                today = dt.date.fromisoformat(a.today)
            except ValueError:
                raise ParamError("--today %s is not a date like 2027-01-31" % a.today)
            lists, counts = build_lists(people, events, sends, replies, supp, params, today)
            out = pathlib.Path(a.out)
            for name in [n + ".csv" for n in lists] + ["counts.txt"]:
                for p in (a.people, a.events, a.sends, a.replies, a.suppression, a.params):
                    if p and (out / name).resolve() == pathlib.Path(p).resolve():
                        raise ParamError("--out would overwrite the input file %s: choose another folder" % p)
            old = [n for n in [n + ".csv" for n in lists] + ["counts.txt"] if (out / n).exists() or (out / n).is_symlink()]
            if old:
                raise ParamError("%s already holds lists (%s) and maybe notes somebody wrote into them. Give a new folder, for example --out %s-%s" % (
                    a.out, ", ".join(old[:3]), str(out), today))
            out.mkdir(parents=True, exist_ok=True)
            lines = ["removed suppressed: %d" % counts["suppressed"], "removed internal or test: %d" % counts["internal"]]
            for name, rows in lists.items():
                write_csv(out / (name + ".csv"), rows)
                lines.append("%s: %d" % (name, len(rows)))
            (out / "counts.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
            print("\n".join(lines))
            note("read %d people, %d suppression entries, events %s, sends %s, replies %s" % (
                len(people), len(supp), *("%d" % len(r) if f else "NOT GIVEN" for f, r in (
                    (a.events, events), (a.sends, sends), (a.replies, replies)))))
            if not a.replies:
                note("no --replies file: stop replies were not checked")
            ids = {norm(p["person_id"]) for p in people}
            blank = sum(1 for p in people if not norm(p["email"]))
            if blank:
                note("%d people have no email: only their person_id was checked against the suppression list" % blank)
            lost = sorted({s["value"] for s in supp if not entries(s["value"]) and s["value"] not in ids})
            if lost:
                note("%d suppression entries are no email, no domain and no person_id in the people file: %s" % (
                    len(lost), ", ".join(lost[:5])))
            stopped = {norm(r["person_id"]) for r in replies if fold(r["class"]) in STOP_CLASSES} - ids
            if stopped:
                note("%d stop replies belong to nobody in the people file" % len(stopped))
        else:
            rows, organic = credit(events, sends, params, outcome)
            print(summarise_credit(rows))
            print("organic (outcome before any send, not credited): %d" % organic)
            spelled = spell_events(events, params, outcome)
            if not any(e["event"] == outcome for e in spelled):
                note("no event named %r in %s: every rate above is 0 for that reason" % (outcome, a.events))
            unordered = same_day_unordered(spelled, sends, outcome)
            if unordered:
                print("same day as a send with no time on one of them, order unknown, not credited to that send: %d" % unordered)
    except ParamError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    except (OSError, ValueError, csv.Error) as exc:
        print("stopped, a file could not be read: %s" % exc, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
