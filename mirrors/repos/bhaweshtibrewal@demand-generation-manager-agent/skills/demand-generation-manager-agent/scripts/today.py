#!/usr/bin/env python3
"""Who to write to today, from ONE table of leads. Standard library only. No network. It never sends anything.

  python3 today.py leads.csv [--today YYYY-MM-DD] [--stop-list FILE]

It needs a name (or email) column and the date you last wrote. A date of their last answer, a stage, a "come back on"
date, an opt-out column and a value make the list better. Your own column names are fine: it says how it read them.
A column such as "Next step" counts as the "come back on" date when most of it is dates. Another column with dates from today on is named.
  --map "last contact=Zuletzt"     when it cannot find a column. Keys: name, email, last contact, last reply, stage,
                                   next date, opt out, value, note
  --stage "Angebot raus=price"     when it does not know a stage word. Kinds: new, talking, trial, price, won, lost
  --dates dmy | mdy                when 03/04/2026 could be read both ways
  --rule price=5                   change a number of days. See RULES below
  --rows-only                      row numbers in place of names, for a list you share

What it does not see: answers and opt-outs you never wrote into the table, the same person under two spellings and
"please stop" in a note in words it does not know. Read the note in your table before you write.
Exit codes: 0 list made, 2 stopped, with the reason.
"""
import argparse
import csv
import datetime as dt
import importlib.util
import io
import pathlib
import re
import sys
import unicodedata

# Days. Rules of thumb of the maker, not measured facts. Change them with --rule once you know your own rhythm.
RULES = {"gap": 3, "price": 4, "trial": 4, "talking": 7, "silent": 7, "asleep": 60, "most": 10}
KINDS = ("new", "talking", "trial", "price", "won", "lost")
COLUMNS = {
    "name": "name|full name|contact|contact name|lead|lead name|person|customer|client|nombre|nom|nome|naam|kunde|kontakt|ansprechpartner|company|firma|empresa|entreprise|azienda|bedrijf|organisation|organization|account",
    "email": "email|e mail|mail|email address|e mail address|correo|correo electronico|courriel|adresse mail",
    "last contact": "last contact|last contacted|last contact date|contacted|contacted on|date contacted|last touch|last email|last emailed|last message|last outreach|i wrote|we wrote|last sent|last activity|letzter kontakt|zuletzt kontaktiert|ultimo contacto|ultimo contato|ultimo contatto|dernier contact|laatste contact",
    "last reply": "last reply|last replied|replied|replied on|reply date|last response|last answer|they wrote|answered|letzte antwort|ultima respuesta|ultima resposta|ultima risposta|derniere reponse|laatste antwoord",
    "stage": "stage|status|lead status|deal stage|pipeline stage|phase|estado|etapa|statut|etape|stato|fase",
    "next date": "next date|next step date|follow up|follow up on|follow up date|followup|next contact|come back on|remind me|wiedervorlage|proximo contacto|proximo contato|prossimo contatto|prochain contact|relance",
    "opt out": "opt out|opted out|unsubscribed|unsubscribe|do not contact|dnc|stop|abgemeldet|nicht kontaktieren|baja|desinscrit|disiscritto|afgemeld",
    "value": "value|deal value|amount|deal size|price|mrr|arr|wert|betrag|valor|importe|montant|valore|bedrag",
    "note": "note|notes|comment|comments|remarks|notiz|notizen|bemerkung|notas|commentaire|commentaires|opmerking",
}
STAGES = {
    "new": "new|new lead|inbound|to contact|not contacted|neu|nuevo|novo|nouveau|nuovo|nieuw",
    "wrote": "contacted|open|active|follow up|lead|contact|prospect|kontaktiert|contactado|contacte|contattato|gecontacteerd",   # says nothing: the dates decide
    "talking": "talking|in contact|in touch|warm|interested|qualified|discovery|call done|call booked|meeting|in gesprach|interessiert|interesado|interessado|interesse|en discussion",
    "trial": "trial|in trial|trialing|trial started|demo|demo done|demoed|pilot|testing|test|testphase|prueba|essai|prova|proefperiode",
    "price": "price|price sent|proposal|proposal sent|quote|quote sent|quoted|offer|offer sent|negotiation|contract sent|invoice sent|angebot|angebot gesendet|angebot raus|presupuesto|propuesta|proposta|devis|devis envoye|preventivo|offerte",
    "won": "won|closed won|customer|client|paid|paying|bought|purchased|signed|active customer|gewonnen|kunde|ganado|cliente|ganho|gagne|vinto|klant",
    "lost": "lost|closed lost|dead|not interested|no|rejected|disqualified|unqualified|bounced|verloren|kein interesse|perdido|perdu|perso|no interesado",
}
NO_DATE = {"", "-", "--", "n a", "na", "never", "none", "no", "not yet", "nie", "nunca", "jamais", "mai", "nooit", "0"}
YES = {"yes", "y", "x", "true", "1", "ja", "si", "sim", "oui", "stop", "unsubscribed", "opted out", "v", "ok"}
NOT = {"", "no", "n", "false", "0", "nein", "nao", "non", "nee", "none", "-"}
EMAIL = re.compile(r"[^@\s<>,;:\"'()\[\]]+@[\w-]+(?:\.[\w-]+)+")
STOP_WORDS = ["unsubscrib", "do not contact", "don t contact", "do not email", "don t email", "opted out", "opt out",
              "stop emailing", "stop writing", "stop messaging", "said stop", "asked to stop", "no more email",
              "no more mail", "remove me", "leave me alone", "abgemeldet", "nicht kontaktieren", "nicht mehr anschreiben",
              "keine mails", "no contactar", "no escribir", "dar de baja", "darse de baja", "ne plus contacter",
              "desinscri", "nao contatar", "non contattare", "disiscri", "niet contacteren", "afgemeld"]
MONTHS = [("juin", 6), ("juil", 7), ("jan", 1), ("ene", 1), ("gen", 1), ("feb", 2), ("fev", 2), ("mar", 3), ("maa", 3),
          ("mrt", 3), ("apr", 4), ("abr", 4), ("avr", 4), ("may", 5), ("mai", 5), ("mag", 5), ("mei", 5), ("jun", 6),
          ("giu", 6), ("jul", 7), ("lug", 7), ("aug", 8), ("ago", 8), ("aou", 8), ("sep", 9), ("set", 9), ("oct", 10),
          ("okt", 10), ("ott", 10), ("out", 10), ("nov", 11), ("dec", 12), ("dez", 12), ("dic", 12), ("des", 12)]
# order of the list: kind -> (rank, words, number of the message in references/today-messages.md)
WHY = {
    "owed": (1, "you owe an answer: they wrote {r} days ago, you have not since", 1),
    "promised": (2, "your own date to come back was {n}", 2),
    "new": (3, "new and never written to", 3),
    "price": (4, "has your price, silent for {c} days", 4),
    "trial": (5, "tried it or saw it, silent for {c} days", 5),
    "talking": (6, "was talking to you, silent for {c} days", 6),
    "silent": (7, "never answered, your message is {c} days old", 7),
    "asleep": (8, "was close, silent for {c} days: one honest last question", 8),
}


class Stop(Exception):
    pass


def fold(text):
    text = unicodedata.normalize("NFKD", str(text or "")).casefold()
    text = "".join(c for c in text if not unicodedata.combining(c) and c not in "​‌‍﻿")
    return re.sub(r"[\W_]+", " ", text).strip() or ("-" if set(text.strip()) & set("-\u2013\u2014") else "")


def programme():
    """read_text and read_suppression of the larger script beside this one: one way to read a list that protects people."""
    path = pathlib.Path(__file__).resolve().parent / "programme.py"
    spec = importlib.util.spec_from_file_location("programme", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def find_columns(header, wanted):
    got, folded = {}, [fold(h) for h in header]
    for key, name in wanted.items():
        if fold(name) not in folded:
            raise Stop('--map: there is no column "%s". Found: %s' % (name, ", ".join(h for h in header if h)))
        got[key] = folded.index(fold(name))
    for key, words in COLUMNS.items():
        if key in got:
            continue
        for word in words.split("|"):       # the first word that fits wins: "name" before "company"
            hits = [i for i, h in enumerate(folded) if h == word and i not in got.values()]
            if len(hits) > 1 and key != "note":
                raise Stop('two columns are called "%s". Rename one' % header[hits[0]])
            if hits:
                got[key] = hits[0]
                break
    return got


def read_table(path, wanted):
    text = programme().read_text(path)
    first = "\n".join(text.splitlines()[:10])
    delim = max(",;\t", key=first.count)
    lines = [(i, [c.strip() for c in r]) for i, r in enumerate(csv.reader(io.StringIO(text, newline=""), delimiter=delim), 1)]
    lines = [(i, r) for i, r in lines if any(r)]
    if not lines:
        raise Stop("%s is empty" % path)
    best = max(range(min(10, len(lines))), key=lambda i: len(find_columns(lines[i][1], {})))   # a title may stand on top
    header = lines[best][1]
    return header, find_columns(header, wanted), lines[best + 1:]


def month(word):
    return next((n for start, n in MONTHS if fold(word).startswith(start)), None)


def parts(text):
    """(kind, a, b, c): iso, dot or slash with its three numbers, None for no date. Raises ValueError when unreadable."""
    t = text.strip()
    if fold(t) in NO_DATE:
        return None
    m = re.fullmatch(r"(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?", t)
    if m:
        return ("date", dt.date(*map(int, m.groups())))
    m = re.fullmatch(r"(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})(?:[ ,]+\d{1,2}:.*)?", t)
    if m:
        a, sep, b, y = int(m[1]), m[2], int(m[3]), int(m[4]) + (2000 if len(m[4]) == 2 else 0)
        return ("date", dt.date(y, b, a)) if sep == "." else ("order", a, b, y)
    m = re.fullmatch(r"(?:[^\W\d]+\.?,? )?(\d{1,2})(?:st|nd|rd|th|\.)?(?: de)?[ -]([^\W\d]+)\.?(?: de)?,?[ -](\d{4})", t)
    if m and month(m[2]):
        return ("date", dt.date(int(m[3]), month(m[2]), int(m[1])))
    m = re.fullmatch(r"([^\W\d]+)\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})", t)
    if m and month(m[1]):
        return ("date", dt.date(int(m[3]), month(m[1]), int(m[2])))
    if re.fullmatch(r"[34]\d{4}|5[0-5]\d{3}", t):       # the number a spreadsheet keeps behind a date
        return ("date", dt.date(1899, 12, 30) + dt.timedelta(int(t)))
    raise ValueError(t)


def dated_columns(header, col, lines):
    """Columns nobody asked for in which most filled cells are dates."""
    out = []
    for j, name in enumerate(header):
        filled = [r[j] for _, r in lines if j < len(r) and fold(r[j]) not in NO_DATE]
        good = 0
        for text in filled:
            try:
                good += bool(parts(text)) and not text.isdigit()    # 45000 is more likely an amount than a day
            except ValueError:
                pass
        if name and j not in col.values() and 2 * good > len(filled):
            out.append(j)
    return out


def date_order(cells, forced):
    """dmy or mdy, decided once for the whole table. Stops when the table cannot tell."""
    firsts = seconds = open_ = False
    for text in cells:
        try:
            p = parts(text)
        except ValueError:
            continue
        if p and p[0] == "order":
            firsts, seconds, open_ = firsts or p[1] > 12, seconds or p[2] > 12, open_ or p[1] != p[2]
    if forced:
        return forced
    if firsts and seconds:
        raise Stop("some dates have the day first and some the month first. Write them all as YYYY-MM-DD")
    if open_ and not (firsts or seconds):
        raise Stop("dates like 03/04/2026 can be read both ways here. Say which: --dates dmy or --dates mdy")
    return "mdy" if seconds else "dmy"


def day(text, order):
    p = parts(text)
    if not p or p[0] == "date":
        return p and p[1]
    _, a, b, y = p
    return dt.date(y, b, a) if order == "dmy" else dt.date(y, a, b)


def number(text):
    """1,234.50 and 1.234,50 and 5k and EUR 900. One separator with three digits after it counts as thousands."""
    t = re.sub(r"[^\d.,kK-]", "", text)
    k = t[-1:] in ("k", "K")
    t = t.rstrip("kK")
    if "." in t and "," in t:
        dec = max(".", ",", key=t.rfind)
        t = t.replace("," if dec == "." else ".", "").replace(dec, ".")
    elif re.fullmatch(r"-?\d{1,3}([.,]\d{3})+", t):
        t = re.sub("[.,]", "", t)
    else:
        t = t.replace(",", ".")
    return float(t) * (1000 if k else 1)


def stage_kind(text, own):
    word = fold(text)
    if word in own:
        return own[word]
    return next((k for k, words in STAGES.items() if word in words.split("|")), None)


def plan(header, col, lines, today, rules, own=None, order=None, stop=None, stop_words=()):
    own, res = own or {}, {"due": [], "away": {}, "hand": [], "notes": [], "rows": len(lines)}
    if not lines:
        raise Stop("there is a header and no row under it")
    for key in ("last contact",):
        if key not in col:
            raise Stop('no column for "%s". Found: %s. Say which: --map "%s=Your Column"' % (key, ", ".join(h for h in header if h), key))
    if "name" not in col and "email" not in col:
        raise Stop('no column for a name. Found: %s. Say which: --map "name=Your Column"' % ", ".join(h for h in header if h))
    cell = lambda r, key: r[col[key]] if key in col and col[key] < len(r) else ""
    others = dated_columns(header, col, lines)
    step = next((j for j in others if re.match("next (step|action|task|call|mail|email|move|todo)", fold(header[j]))), None)
    if "next date" not in col and step is not None:
        col["next date"] = step
        others.remove(step)
    dates = [k for k in ("last contact", "last reply", "next date") if k in col]
    order = date_order([cell(r, k) for _, r in lines for k in dates], order)
    people, unknown, seen_dates, unused = {}, {}, 0, set()
    for i, r in lines:
        if len(r) > len(header) and any(r[len(header):]):
            res["hand"].append((i, "more cells than the header: a comma without quotes?"))
            continue
        p = {"row": i, "rows": [i], "name": cell(r, "name") or cell(r, "email"), "email": (EMAIL.findall(cell(r, "email").lower()) or [cell(r, "email").lower()])[0], "blocked": "", "value": None}
        if not p["name"]:
            res["hand"].append((i, "no name"))
            continue
        bad = []
        for k in dates:
            try:
                p[k] = day(cell(r, k), order)
            except ValueError:
                bad.append('"%s" in %s is not a date' % (cell(r, k)[:20], header[col[k]]))
                p[k] = None
            if p[k] and k != "next date" and p[k] > today:
                bad.append("%s lies in the future: %s" % (header[col[k]], p[k]))
            seen_dates += bool(p[k])
        word = cell(r, "stage")
        p["kind"] = stage_kind(word, own) if word else None
        if word and not p["kind"]:
            unknown[word] = unknown.get(word, 0) + 1
        out = fold(cell(r, "opt out"))
        if out not in NOT:
            p["blocked"] = "said stop"
            if out not in YES:
                res["notes"].append('row %d: "%s" in the opt-out column is not a yes or a no. Taken as a yes' % (i, cell(r, "opt out")[:20]))
        text = " %s " % " ".join(fold(cell(r, k)) for k in ("note", "stage"))
        if any(" " + fold(w) in text for w in STOP_WORDS + list(stop_words)) or fold(word) == "stop":
            p["blocked"] = "said stop"
        mails = EMAIL.findall(cell(r, "email").lower())  # Name <address> and two emails in one cell are read too
        if stop is not None and (any(e in stop or "@" + e.rpartition("@")[2] in stop for e in mails)
                                 or fold(p["name"]) in map(fold, stop)):
            p["blocked"] = "said stop"
        if cell(r, "value"):
            try:
                p["value"] = number(cell(r, "value"))
            except ValueError:
                res["notes"].append('row %d: "%s" is not a value I can read, so it does not count in the order' % (i, cell(r, "value")[:20]))
        p["bad"], p["ahead"] = bad, ""
        for j in others:
            try:
                ahead = j < len(r) and day(r[j], order)
            except ValueError:
                continue
            if ahead and ahead >= today:
                p["ahead"] = header[j]
                unused.add(j)
        old = people.get(p["email"] or fold(p["name"]))
        if old:
            res["notes"].append("rows %s are the same person. Counted once, with the newest dates" % " and ".join(map(str, old["rows"] + [i])))
            newer = max(p, old, key=lambda q: max((q[k] for k in dates[:2] if q.get(k) and k != "next date"), default=dt.date.min))
            old["kind"] = "won" if "won" in (p["kind"], old["kind"]) else newer["kind"] or old["kind"] or p["kind"]
            for k in dates:
                old[k] = max((q[k] for q in (p, old) if q[k]), default=None)
            old["blocked"], old["bad"], old["ahead"] = old["blocked"] or p["blocked"], old["bad"] + bad, old["ahead"] or p["ahead"]
            old["value"] = max((v for v in (old["value"], p["value"]) if v is not None), default=None)
            old["rows"].append(i)
        else:
            people[p["email"] or fold(p["name"])] = p
    if lines and not seen_dates and any(cell(r, "last contact") for _, r in lines) and all(p["bad"] for p in people.values()):
        raise Stop("not one date could be read. Write them as YYYY-MM-DD")
    for word, n in unknown.items():
        res["notes"].append('stage "%s" (%d) is not a word I know. Went by the dates. Tell me: --stage "%s=price"' % (word, n, word))
    for p in people.values():
        why = p["blocked"] or ("" if not p["bad"] else "bad")
        if why == "bad":
            res["hand"].append((p["row"], "; ".join(p["bad"])))
            continue
        kind, days = (None, 0) if why else decide(p, today, rules)
        if p["ahead"] and (kind or "").endswith("let go"):
            res["hand"].append((p["row"], "has a date ahead in %s, so I do not let them go" % p["ahead"]))
            continue
        if kind in WHY:
            say = WHY[kind][1].format(r=p.get("last reply") and (today - p["last reply"]).days, n=p.get("next date"), c=days)
            res["due"].append((WHY[kind][0], -(p["value"] or 0), -days, p["row"], p["name"], say.replace(" 1 days", " 1 day"), WHY[kind][2]))
        else:
            res["away"][why or kind] = res["away"].get(why or kind, 0) + 1
    for j in sorted(unused):
        res["notes"].append('column "%s" holds dates from today on and I do not use it. Tell me: --map "next date=%s"' % (header[j], header[j]))
    blind = sum(1 for p in people.values() if stop is not None and not EMAIL.search(p["email"]))
    if blind:
        res["notes"].append("%d people have no email in the table: the stop list could only be checked by name" % blind)
    res["due"].sort()
    res["people"] = len(people)
    return res


def decide(p, today, rules):
    """One person: (kind in WHY, days waiting), or (why not today, days)."""
    wrote, reply, back, kind = p["last contact"], p.get("last reply"), p.get("next date"), p["kind"]
    ago = (today - wrote).days if wrote else 0
    if kind == "lost":
        return "lost", ago
    if reply and (not wrote or reply > wrote):
        waits = (today - reply).days
        return ("owed", waits) if waits < rules["asleep"] else ("asleep", waits)
    if kind == "won":
        return "customers", ago
    if back and back > today:
        return "you agreed a later date", ago
    if back and (not wrote or wrote < back):
        return "promised", (today - back).days
    if not wrote:
        return "new", 0
    if ago < rules["gap"]:
        return "written to in the last %d days" % rules["gap"], ago
    kind = kind if kind in ("price", "trial", "talking") else ("talking" if reply else "silent")
    if ago >= rules["asleep"]:
        return ("asleep", ago) if kind in ("price", "trial") else ("quiet for more than %d days, let go" % rules["asleep"], ago)
    return (kind, ago) if ago >= rules[kind] else ("not due yet", ago)


def show(res, header, col, today, rules, has_stop, rows_only=False):
    print("LEADS on %s: %d rows, %d people" % (today, res["rows"], res["people"]))
    print("How I read your table: " + ", ".join("%s = %s" % (k, header[i]) for k, i in col.items()))
    most, due = rules["most"], res["due"]
    print("\nWRITE TO %s TODAY" % (("THESE %d" % min(most, len(due))) if due else "NOBODY"))
    for n, (_, _, _, row, name, say, msg) in enumerate(due[:most], 1):
        print("%2d. %s %s. Message %d" % (n, "row %d:" % row if rows_only else "%s (row %d):" % (name, row), say, msg))
    if len(due) > most:
        print("    %d more are due. At %d a day you are through in %d days." % (len(due) - most, most, -(-len(due) // most)))
    print("\nNOT TODAY")
    for why, n in sorted(res["away"].items()) or [("nobody", 0)]:
        print("  %3d  %s" % (n, why))
    if res["hand"] or res["notes"]:
        print("\nLOOK AT THESE YOURSELF")
        for row, why in res["hand"]:
            print("  row %d: %s. Not in the list" % (row, why))
        for note in res["notes"]:
            print("  " + note)
    if "last reply" not in col:
        print('\nNo column for their last answer: I cannot see who waits for you. Add one, or --map "last reply=..."')
    if "opt out" not in col and not has_stop:
        print("\nNo opt-out column and no --stop-list. Nobody checked who said stop. Do that before you write.")
    print("\nThe days are rules of thumb: %s. Change one with --rule" % ", ".join("%s %s" % kv for kv in rules.items()))


def pairs(items, flag):
    out = {}
    for item in items:
        a, eq, b = item.partition("=")
        if not eq or not a.strip() or not b.strip():
            raise Stop('%s needs "left=right", got "%s"' % (flag, item))
        out[fold(a)] = b.strip()
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("table")
    ap.add_argument("--today", help="YYYY-MM-DD, default: today")
    ap.add_argument("--stop-list", help="people who must not be written to: emails, @domains or names")
    ap.add_argument("--stop-words", default="", help="words in a note that mean stop, comma between them")
    ap.add_argument("--map", action="append", default=[])
    ap.add_argument("--stage", action="append", default=[])
    ap.add_argument("--rule", action="append", default=[])
    ap.add_argument("--dates", choices=("dmy", "mdy"))
    ap.add_argument("--rows-only", action="store_true")
    a = ap.parse_args(argv)
    prog = None
    try:
        prog = programme()
        try:
            today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()
        except ValueError:
            raise Stop("--today must be YYYY-MM-DD")
        wanted, own, rules = pairs(a.map, "--map"), {}, dict(RULES)
        for k in wanted:
            if k not in COLUMNS:
                raise Stop("--map: %s is not one of %s" % (k, ", ".join(COLUMNS)))
        for word, kind in pairs(a.stage, "--stage").items():
            if fold(kind) not in KINDS:
                raise Stop("--stage: %s is not one of %s" % (kind, ", ".join(KINDS)))
            own[word] = fold(kind)
        for k, v in pairs(a.rule, "--rule").items():
            if k not in RULES or not v.isdigit() or int(v) < 1:
                raise Stop("--rule: use one of %s with a whole number above 0" % ", ".join(RULES))
            rules[k] = int(v)
        header, col, lines = read_table(a.table, wanted)
        stop = None
        if a.stop_list:
            stop = {e["value"] for e in prog.read_suppression(a.stop_list)}
            if "email" not in col and all("@" in s for s in stop):
                raise Stop("the stop list holds emails and your table has no email column, so nobody can be matched")
        words = [w for w in a.stop_words.split(",") if w.strip()]
        show(plan(header, col, lines, today, rules, own, a.dates, stop, words), header, col, today, rules, bool(stop), a.rows_only)
        return 0
    except OSError as e:
        print("stopped: cannot open %s" % e.filename, file=sys.stderr)
    except Exception as e:
        if not isinstance(e, Stop) and not (prog and isinstance(e, prog.ParamError)):
            raise
        print("stopped: %s" % e, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
