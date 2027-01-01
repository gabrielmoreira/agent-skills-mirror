#!/usr/bin/env python3
"""Lint a milestone note, announcement, internal nudge, repost caption or a hard message.

Usage: note_lint.py draft.md --genre founder|announce|nudge|caption [--allow dash] [--allow exclamation]
                    [--min N] [--max N]
       note_lint.py draft.md --genre hard --about price|outage|missed|layoff|leaving|shutdown
A hard message is also read for words that hide the size, the owner or the news, for news that comes late and for the
parts its reader needs (dates, both prices, both times). It sees that a part is there, not that it is true.
Exit 0 when nothing is flagged, 1 when something is, 2 when the draft cannot be read.
"""
import argparse
import pathlib
import re
import sys

RANGES = {"founder": (120, 600), "announce": (30, 120), "nudge": (10, 60), "caption": (15, 80),
          "hard": (60, 350)}
SALES = ["book a call", "book a demo", "schedule a demo", "schedule a call", "limited offer", "sign up today",
         "free trial", "act now", "grab your", "claim your", "discount"]
OVERCLAIM = ["guaranteed", "guarantee", "revolutionary", "game changer", "game-changing", "world's first",
             "best in the world", "unbeatable", "100% success"]
HYPE = ["thrilled to", "excited to announce", "excited to share", "proud to announce", "huge milestone",
        "massive milestone", "big news", "incredible journey", "humbled"]
# Words that do harm in a hard message, by what they hide.
HARD = [
    ("hides the size", ["a small number of", "some users", "some customers", "a few users", "a few customers",
                        "a subset of", "a limited number", "slightly below", "may have experienced",
                        "may have been affected"]),
    ("hides who did it", ["mistakes were made", "was impacted", "were impacted", "due to circumstances", "unforeseen",
                          "it was decided", "after careful consideration"]),
    ("half an apology", ["sorry if", "apologise if", "apologize if", "any inconvenience", "sorry you feel"]),
    ("dressed as good news", ["excited", "exciting", "thrilled", "new chapter", "right-size", "new opportunities",
                              "quarter of learning", "bullish", "reflect the value", "incredible"]),
    ("promise you may break", ["never happen again", "no more cuts", "no further cuts", "no more layoffs"]),
]
MONTH = r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*"
DATE = re.compile(r"\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?" + MONTH + r"|" + MONTH + r"\s+\d{1,2}(?:st|nd|rd|th)?"
                  r"|\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}[/.]\d{2,4})\b", re.I)
SIGNS = "[$" + "".join(chr(c) for c in (0x20AC, 0xA3, 0x20B9, 0xA5)) + "]"
CODES = r"(?:usd|eur|gbp|inr|aud|cad|dollars|euros|pounds|rupees)"
AMOUNT = r"(\d[\d,]*(?:\.\d+)?)"
MONEY = re.compile(r"(?:" + SIGNS + r"|\b" + CODES + r"|\brs\.?)\s?" + AMOUNT + r"|" + AMOUNT + r"\s?(?:" + SIGNS
                   + r"|" + CODES + r"\b)", re.I)
CLOCK = re.compile(r"\b(?:[01]?\d|2[0-3]):[0-5]\d\b|\b(?:1[0-2]|[1-9])\s?(?:am|pm)\b", re.I)
COUNT = re.compile(r"\b\d[\d,]*\s+(?:of\s+(?:our\s+|the\s+)?\d|(?:[a-z]+\s)?(?:customers|users|shops|people|accounts"
                   r"|orders|bookings|clients|teams))", re.I)
FIRST_PERSON = re.compile(r"\b(?:I|we|my|our)\b", re.I)
ANSWER = re.compile(r"\b(?:reply|replies|call me|write to me|ask (?:me|either|us)|come (?:alone|to me)|i answer"
                    r"|at my desk|my number|introductions?)\b", re.I)
WORD_FOR = {
    "price": r"price|costs?|plan",
    "outage": r"down|could not|failed|lost|outage|offline|nobody could",
    "missed": r"missed|below|short of|against (?:a |the |our )?plan|the plan was|under (?:the |our )?plan",
    "layoff": r"jobs?|laid off|redundan\w*",
    "leaving": r"leav(?:es|ing)|last day|steps? down",
    "shutdown": r"clos(?:e|es|ing)|shut(?:s|ting)? down",
}
LEAD_WORDS = 45


def _values(rx, text):
    return {next(g for g in m.groups() if g).replace(",", "").rstrip(".") for m in rx.finditer(text)}


def hard_flags(text, about):
    """Words that hide the news, then the parts this kind of note must carry."""
    low = " ".join(text.lower().replace(chr(0x2019), "'").split())
    flags = [(kind, p) for kind, phrases in HARD for p in phrases if p in low]
    body = re.sub(r"^\s*subject:.*$", "", text, flags=re.I | re.M)
    lead = " ".join(body.split()[:LEAD_WORDS])
    if not re.search(r"\b(?:" + WORD_FOR[about] + r")\b", lead, re.I):
        flags.append(("news comes late", f"the first {LEAD_WORDS} words do not say it"))
    dates = {" ".join(m.group(0).lower().split()) for m in DATE.finditer(text)}
    money, clocks = _values(MONEY, text), {m.group(0) for m in CLOCK.finditer(text)}

    def has(words):
        return re.search(r"\b(?:" + words + r")\b", low)

    need = [("a way to answer you", ANSWER.search(text)),
            ("I or we as the one who did it", FIRST_PERSON.search(body))]
    if about == "price":
        need += [("the old and the new price", len(money) >= 2), ("the date it starts", dates),
                 ("how to leave or stay", has(r"cancel|switch to|to keep \$?\d+|leave"))]
    elif about == "outage":
        need += [("the start and the end time", len(clocks) >= 2), ("how many it hit", COUNT.search(text)),
                 ("what happened to data or orders", has("lost|safe|data|bookings?|orders?")),
                 ("what is different now", has("from (?:today|now|monday)|different|since then"))]
    elif about == "missed":
        need += [("the target and the result", len(money) >= 2),
                 ("the cash and how long it lasts", "cash" in low and has(r"\d+ (?:more )?(?:months|weeks)"))]
    elif about == "layoff":
        need += [("the last day", dates), ("what they are paid", has("paid|pay|severance")),
                 ("whether more will follow", has("nobody else|no one else|more cuts|anyone else"))]
    elif about == "leaving":
        need += [("the last day", dates), ("who takes over", has("hands? over|takes? over|go(?:es)? to")),
                 ("what stays the same", has("nothing changes|stays? the same|does not change|no change"))]
    elif about == "shutdown":
        need += [("the last day", dates), ("how to take data out", has("export|download")),
                 ("what happens to money already paid", has("refunds?|charged|back to your card|paid for")),
                 ("when the data is deleted", has("deleted?|erased?") and len(dates) >= 2)]
    return flags + [("not in the text", part) for part, there in need if not there]


BOOKING_LINK = re.compile(r"https?://\S*(calendly|book|schedule|meeting|demo)\S*", re.I)


def lint(text, genre, allow=(), lo=None, hi=None, about=None):
    flags = []
    low = text.lower()
    for m in BOOKING_LINK.finditer(text):
        flags.append(("booking link", m.group(0)))
    flags += [("sales phrase", p) for p in SALES if p in low]
    if genre == "hard":
        flags += hard_flags(text, about)
    else:
        flags += [("press release", p) for p in HYPE if p in low]
    flags += [("overclaim", p) for p in OVERCLAIM if re.search(r"(?<!\w)" + re.escape(p) + r"(?!\w)", low)]
    if "dash" not in allow and re.search("[" + chr(0x2014) + chr(0x2013) + "]", text):
        flags.append(("long dash", "use a full stop or a comma"))
    if "exclamation" not in allow and "!" in text:
        flags.append(("exclamation", "remove it"))
    words = len(re.findall(r"[A-Za-z0-9']+", text))
    dlo, dhi = RANGES[genre]
    lo, hi = lo or dlo, hi or dhi
    if words < lo or words > hi:
        flags.append(("length", f"{words} words, expected {lo} to {hi}"))
    return flags, words


MEMBER = "communications-manager-agent"


def load_profile(path, member=MEMBER):
    """Key: value facts from the crew profile and this member's file beside it (.crew/<member>.md).

    A missing folder or file gives an empty dict, so the script runs the same with no .crew/ at all.
    Only plain keys are read; secrets never belong in these files.
    """
    import os
    import re
    facts = {}
    if not path:
        return facts
    folder = os.path.dirname(os.path.abspath(path))
    for p in (path, os.path.join(folder, member + ".md")):
        try:
            with open(p, encoding="utf-8") as fh:
                for line in fh:
                    m = re.match(r"^([a-z][a-z0-9_]*):[ \t]*(.*?)\s*$", line)
                    if m and m.group(2):
                        facts[m.group(1)] = m.group(2)
        except (OSError, UnicodeDecodeError):
            continue
    return facts


def _choice(*allowed):
    """A cast that accepts one of the allowed words (the first word of the value, any case)."""
    def cast(value):
        word = str(value).split()[0].lower() if str(value).split() else ""
        if word not in allowed:
            raise ValueError(value)
        return word
    return cast


def _pick(cli, facts, key, cast, default):
    """Command-line value first, then the profile key, then the built-in default."""
    if cli is not None:
        return cli
    try:
        return cast(facts[key])
    except (KeyError, ValueError, TypeError):
        return default


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("draft")
    ap.add_argument("--genre", choices=sorted(RANGES), required=True)
    ap.add_argument("--about", choices=sorted(WORD_FOR), help="which hard message (needed with --genre hard)")
    ap.add_argument("--allow", action="append", default=[])
    ap.add_argument("--min", type=int)
    ap.add_argument("--max", type=int)
    ap.add_argument("--profile", default=".crew/profile.md", help="crew profile with project facts (default .crew/profile.md; a missing file is fine)")
    a = ap.parse_args(argv)
    facts = load_profile(a.profile)
    for key, word in (("long_dash", "dash"), ("exclamation", "exclamation")):
        if _pick(None, facts, key, _choice("flag", "allow"), "flag") == "allow" and word not in a.allow:
            a.allow.append(word)
    if a.genre == "hard" and not a.about:
        ap.error("--genre hard needs --about " + ", ".join(sorted(WORD_FOR)))
    try:
        text = pathlib.Path(a.draft).read_text(encoding="utf-8-sig")
    except (OSError, UnicodeDecodeError) as e:
        why = getattr(e, "strerror", None) or "it is not plain UTF-8 text"
        print(f"note_lint: cannot read {a.draft}: {why}", file=sys.stderr)
        return 2
    if not text.strip():
        print(f"note_lint: {a.draft} is empty, nothing was checked", file=sys.stderr)
        return 2
    flags, words = lint(text, a.genre, a.allow, a.min, a.max, a.about)
    width = 21 if a.genre == "hard" else 13
    for kind, detail in flags:
        print(f"{kind:<{width}} {detail}")
    print(f"{words} words, {len(flags)} flag(s)")
    return 1 if flags else 0


if __name__ == "__main__":
    sys.exit(main())
