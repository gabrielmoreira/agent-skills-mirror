#!/usr/bin/env python3
"""Turn a launch date into a dated launch-ladder checklist: owned channels, communities, launch sites, directories,
review sites.

Python standard library only (zoneinfo for time zones). It plans. It never posts, signs up or contacts anyone.

Examples:
    python3 ladder.py 2027-03-09
    python3 ladder.py 2027-03-09 --kind devtool --tz Europe/Berlin --md plan.md --csv plan.csv
    python3 ladder.py 2027-03-09 --skip "BetaList" --skip "X"
    python3 ladder.py 2027-03-09 --same-day     # allow Hacker News and Product Hunt on one day
    python3 ladder.py --days 14 --solo --no-budget     # two weeks left, one person, no money
    python3 ladder.py --days 5 --solo

Hacker News goes on the launch day. Product Hunt goes on the first Tuesday to Thursday on or after it, and moves to
the next Tuesday to Thursday if that would be the Hacker News day, so one team is never answering both at once.

--kind adds or drops places: saas (default), devtool, consumer, ai.
--days N counts the launch day from today, in place of a date.
--solo plans for one person: fewer places, never two public posts on one day after launch day, every row yours.
--no-budget leaves out the places that charge. A row says free or paid only where the place's own site said so in
December 2026. The others say "check the price on the site".
Preparation starts 21 days before launch. With fewer days left it is squeezed into them, and the plan says so. No row
is ever dated before today.
It does NOT see: a place's rules or price today, or public holidays. A --skip name that is no place in the list is said
in a note and leaves out nothing.
Every row is for a person to do on the product's own accounts. Check each site's current rules and any fees first.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import os
import sys
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

# (rung, place, offset in days from launch day, action, note, kinds or None for all)
PLACES = [
    ("prep", "Launch kit", -21, "Write the one-liner, the founder story, a 60-second demo and five screenshots",
     "Reuse the same one-liner everywhere", None),
    ("prep", "Accounts", -14, "Create or update maker profiles on every place below; read each place's rules",
     "Old, active accounts are trusted more than new ones", None),
    ("prep", "BetaList", -14, "Submit the pre-launch page to collect early sign-ups",
     "Listings can queue for a while; check current terms", {"saas", "consumer", "ai"}),
    ("owned", "Email list", 0, "Email existing users and the waitlist first, before any public post",
     "Your own list converts best; send in the morning of your main time zone", None),
    ("owned", "Changelog", 0, "Publish the release note on your changelog or blog", "Link it from every post", None),
    ("owned", "In-app note", 0, "Show existing users a short in-app note with the one-liner",
     "Existing users first", {"saas", "devtool", "ai", "consumer"}),
    ("communities", "Communities", -10, "Join the threads where your buyers talk; help without linking",
     "Participation first, so the launch post is not your first post", None),
    ("communities", "Hacker News", 0, "Post 'Show HN: <name>, <what it does in plain words>' and stay to answer",
     "Something people can try now; no hype words; no vote requests", {"saas", "devtool", "ai"}),
    ("communities", "Reddit", 1, "Post the build story in one fitting subreddit and ask one specific question",
     "Read the subreddit rules; many ban self-promotion outside set threads", None),
    ("communities", "Indie Hackers", 2, "Share why you built it and what you learned, with numbers you can show",
     "A story, not a pitch", {"saas", "devtool", "ai"}),
    ("communities", "X", 0, "Thread the story with the demo clip; link in a reply",
     "Post from the founder's own account", None),
    ("launch-sites", "Product Hunt", None, "Go live at 00:01 Pacific; reply to every comment through the day",
     "Ask people to visit, never to upvote; launch day is planned Tuesday to Thursday", None),
    ("launch-sites", "Peerlist", 3, "Launch on the weekly board with the demo and the story",
     "Builder audience; check the weekly cutoff", {"saas", "devtool", "ai"}),
    ("launch-sites", "DevHunt", 4, "List the tool with install steps and a repo link", "Developer tools only", {"devtool"}),
    ("launch-sites", "Uneed", 5, "Submit the listing; a smaller board means more time on the front page",
     "The free line can take weeks: join it early", None),
    ("launch-sites", "Fazier", 6, "Submit the listing with the same one-liner", "Check queue and listing terms", None),
    ("launch-sites", "MicroLaunch", 7, "Submit the listing", "Check queue and listing terms", None),
    ("directories", "AlternativeTo", 10, "List the product as an alternative to the tools buyers already know",
     "Feeds long-tail 'alternative to' searches", None),
    ("directories", "SaaSHub", 12, "Create the listing and claim it", "Long-tail comparison traffic", {"saas", "devtool", "ai"}),
    ("directories", "StackShare", 14, "Add the tool and the stacks it fits", "Developer audience", {"devtool"}),
    ("directories", "AI tool directories", 14, "Pick three to five that fit; submit the same one-liner",
     "Many offer paid fast lanes; free queues are fine", {"ai"}),
    ("directories", "App stores", 14, "Publish or update the store listing with the same one-liner",
     "Store rules apply", {"consumer"}),
    ("trust", "Crunchbase", 18, "Create or claim the company profile with the same company facts used everywhere", "A brand search finds it", None),
    ("trust", "G2", 25, "Claim the profile; ask real customers for honest reviews",
     "No paid or incentivised reviews that break the site's rules", {"saas", "devtool", "ai"}),
    ("trust", "Capterra", 30, "Claim the listing; same review rules", "Business software buyers", {"saas", "ai"}),
    ("trust", "Trustpilot", 30, "Claim the profile; invite real customers only", "Consumer trust searches", {"consumer"}),
    ("review", "Readout", 45, "Compare sign-ups and visits per place using the tracking tags; keep what worked",
     "Plan the next launch moment from the data", None),
]


FREE, MIXED, PAID = "free", "free, paid extras", "paid"
CHECK = "check the price on the site"
# What a place costs, only where its own site says so (read 31 December 2026). Every other place: CHECK. Prices change,
# so a person looks at the page before the day.
COST = {
    "Product Hunt": FREE,  # help.producthunt.com, launch FAQ
    "SaaSHub": FREE,  # saashub.com/submit
    "BetaList": PAID,  # betalist.com/faq
    "App stores": PAID,  # developer.apple.com/programs and the Play Console help: the developer account has a fee
    "Uneed": MIXED,  # uneed.best/pricing: the free line waits weeks, a sooner day is paid
    "DevHunt": MIXED,  # devhunt.org/faq: listing is free, a launch week is paid
    "Fazier": MIXED,  # fazier.com/submit: free with a badge and a link back
    "G2": MIXED,  # g2.com/pricing/plans
    "Trustpilot": MIXED,  # business.trustpilot.com/plans-pricing
}
# One person can do these well. Reddit stands in for Hacker News when the product is for consumers.
SOLO = {"Launch kit", "Accounts", "Email list", "Changelog", "Communities", "Hacker News", "Product Hunt",
        "Indie Hackers", "AlternativeTo", "SaaSHub", "App stores", "Readout"}
QUEUE_DAYS = 14  # BetaList needs this long to be worth it


RUNG_ORDER = ["prep", "owned", "communities", "launch-sites", "directories", "trust", "review"]
NO_TAG = {"review", "prep"}


def product_hunt_day(launch: dt.date) -> dt.date:
    """The first Tuesday, Wednesday or Thursday on or after the launch date."""
    d = launch
    while d.weekday() not in (1, 2, 3):
        d += dt.timedelta(days=1)
    return d


def squeeze(offset: int, left: int) -> int:
    """A preparation day that fits the days left: the 21-day run-up keeps its order and never starts before today."""
    first = min(o for _, _, o, *_ in PLACES if o is not None)
    return offset if offset >= 0 or left >= -first else -(-offset * left // -first)


def plan(launch: dt.date, kind: str, tz: str, skip: list[str], same_day: bool = False, today: dt.date | None = None,
         solo: bool = False, no_budget: bool = False, notes: list[str] | None = None) -> list[dict]:
    zone = ZoneInfo(tz)
    notes = [] if notes is None else notes
    ph = product_hunt_day(launch)
    if ph == launch and not same_day:  # Hacker News is on the launch day: keep the two apart
        ph = product_hunt_day(launch + dt.timedelta(days=1))
    ph_start = dt.datetime.combine(ph, dt.time(0, 1), ZoneInfo("America/Los_Angeles")).astimezone(zone)
    skipped = {" ".join(s.lower().split()) for s in skip}
    places = {place.lower(): place for _, place, *_ in PLACES}
    for s in skip:
        if " ".join(s.lower().split()) not in places:
            notes.append(f"--skip {s!r} is not a place in the list, so nothing was left out for it. The places are: {', '.join(places.values())}.")
    left = (launch - today).days if today else 10 ** 6
    if left < 0:
        notes.append(f"The launch day was {-left} days ago. Only the rows from today on are listed: use them as the follow-up.")
    elif left < 21:
        notes.append(f"{left} days left, not the usual 21: the preparation is squeezed into them. Move the launch if the kit is not ready.")
    rows, costly = [], []
    solo_places = SOLO | ({"Reddit"} if kind == "consumer" else set())
    for rung, place, offset, action, note, kinds in PLACES:
        if (kinds is not None and kind not in kinds) or place.lower() in skipped or (solo and place not in solo_places):
            continue
        cost = COST.get(place, "" if rung in ("prep", "owned", "review") else CHECK)
        if no_budget and cost == PAID:
            costly.append(place)
            continue
        if place == "BetaList" and 0 <= left < QUEUE_DAYS:
            notes.append("BetaList is left out: too few days for its pre-launch page to help.")
            continue
        if offset is None:
            day, when = ph_start.date(), ph_start.strftime("%Y-%m-%dT%H:%M") + f" ({tz})"
        else:
            if 0 <= left < 21 and place == "Communities":
                offset = max(offset, -left) if left >= 14 else -left  # few days: start helping there today
            elif left >= 0:
                offset = squeeze(offset, left)
            day = launch + dt.timedelta(days=offset)
            when = day.isoformat()
        if today and day < today:
            continue
        slug = "".join(c for c in place.lower() if c.isalnum())
        rows.append({"date": day.isoformat(), "when": when, "rung": rung, "place": place, "action": action,
                     "note": note, "cost": cost, "tracking": "" if rung in NO_TAG else f"utm_source={slug}&utm_medium=launch",
                     "owner": "you" if solo else "person", "status": "todo"})
    if costly:
        notes.append("Left out because they charge: " + ", ".join(costly) + ".")
    unknown = [r["place"] for r in rows if r["cost"] == CHECK and r["place"] != "Communities"]
    if no_budget and unknown:
        notes.append("Price not confirmed, look before you plan the day: " + ", ".join(unknown) + ".")
    if solo:
        one_a_day(rows, launch)
    if 0 <= left < 14 and any(r["place"] in ("Reddit", "Indie Hackers", "Hacker News") for r in rows):
        notes.append("Under two weeks: post only in a community where you already take part. Skip the others.")
    rows.sort(key=lambda r: (r["date"], RUNG_ORDER.index(r["rung"])))
    return rows


def one_a_day(rows: list[dict], launch: dt.date) -> None:
    """One person answers one place a day: after the launch day, a public row on a taken day moves to the next free one."""
    public = [r for r in rows if r["rung"] in ("communities", "launch-sites", "directories", "trust")]
    fixed = {r["date"] for r in public if r["place"] in ("Hacker News", "Product Hunt")} | {launch.isoformat()}
    for r in sorted(public, key=lambda r: r["date"]):
        if r["place"] in ("Hacker News", "Product Hunt") or r["date"] < launch.isoformat():
            continue
        day = dt.date.fromisoformat(r["date"])
        while day.isoformat() in fixed:
            day += dt.timedelta(days=1)
        r["date"] = r["when"] = day.isoformat()
        fixed.add(r["date"])


def to_markdown(rows: list[dict], launch: dt.date, kind: str, notes: list[str] | None = None) -> str:
    out = [f"# Launch ladder ({kind}), launch day {launch.isoformat()}", "",
           "Every row is done by a person on the product's own accounts. Read each place's rules and its price first.", "",
           *(x for n in notes or [] for x in (f"- {n}",)), *([""] if notes else []),
           "| Date | Rung | Place | Action | Note | Cost | Owner | Tracking tag |", "|---|---|---|---|---|---|---|---|"]
    for r in rows:
        when = r["when"] if r["when"] != r["date"] else r["date"]
        tag = f"`{r['tracking']}`" if r["tracking"] else "none"
        out.append(f"| {when} | {r['rung']} | {r['place']} | {r['action']} | {r['note']} | {r['cost'] or 'your own work'} | {r['owner']} | {tag} |")
    return "\n".join(out) + "\n"


def read_text(path):
    """The text of a file saved as UTF-8 (with or without a mark, as Excel does) or as UTF-16 with a mark."""
    with open(path, "rb") as fh:
        raw = fh.read()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "launch-planner-agent"
CREW_KEYS = {'timezone': ('--tz', None), 'product_kind': ('--kind', None), 'launch_team': ('--team', None), 'launch_budget': ('--budget', None)}


def _read_crew_keys(path):
    """Read `key: value` lines above the first `## ` heading of a .crew/ file. Missing file: no keys."""
    import re as _re
    keys = {}
    try:
        text = read_text(path)
    except FileNotFoundError:
        return keys
    except (OSError, UnicodeDecodeError) as e:
        print(f"note: {path} could not be read, so its answers are not used ({e})", file=sys.stderr)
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
        rest[:0] = [flag, keys[key]]  # in front, so a flag you type comes later and wins
    return rest


def main(argv=None) -> int:
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("launch", nargs="?", help="launch day, YYYY-MM-DD")
    ap.add_argument("--days", type=int, help="days left until the launch, in place of a date (for example 14 or 5)")
    ap.add_argument("--today", help="the day the plan is made, YYYY-MM-DD (default: today)")
    ap.add_argument("--team", choices=["solo", "team"], default="team", help="solo: one person, fewer places")
    ap.add_argument("--solo", dest="team", action="store_const", const="solo", help="the same as --team solo")
    ap.add_argument("--budget", choices=["none", "some"], default="some", help="none: leave out the places that charge")
    ap.add_argument("--no-budget", dest="budget", action="store_const", const="none", help="the same as --budget none")
    ap.add_argument("--kind", choices=["saas", "devtool", "consumer", "ai"], default="saas")
    ap.add_argument("--tz", default="UTC", help="your time zone, for example Asia/Kolkata (default UTC)")
    ap.add_argument("--skip", action="append", default=[], help="a place to leave out (repeatable)")
    ap.add_argument("--same-day", action="store_true", help="allow Hacker News and Product Hunt on the same day")
    ap.add_argument("--md", help="write the plan as Markdown here (a new file, never over one that exists)")
    ap.add_argument("--csv", help="write the plan as CSV here, a new file (import into any sheet)")
    a = ap.parse_args(argv)
    try:
        today = dt.date.fromisoformat(a.today) if a.today else dt.datetime.now(ZoneInfo(a.tz)).date()
        if (a.launch is None) == (a.days is None):
            raise ValueError("give the launch day or --days, one of the two")
        if a.days is not None and a.days < 0:
            raise ValueError("--days cannot be negative")
        launch = dt.date.fromisoformat(a.launch) if a.launch else today + dt.timedelta(days=a.days)
        ZoneInfo(a.tz)
        ZoneInfo("America/Los_Angeles")
    except ZoneInfoNotFoundError:
        print(f"time zone {a.tz!r} not found. On systems without zone data run: pip install tzdata", file=sys.stderr)
        return 2
    except Exception as err:
        print(f"bad input: {err}", file=sys.stderr)
        return 2
    for path in filter(None, (a.md, a.csv)):
        if os.path.lexists(path) or a.md == a.csv:
            print(f"{path} exists or is named twice. Give a new name: people mark their progress in the plan", file=sys.stderr)
            return 2
    notes: list[str] = []
    rows = plan(launch, a.kind, a.tz, a.skip, a.same_day, today, a.team == "solo", a.budget == "none", notes)
    if not rows:
        print("nothing left to plan: every row of this launch is in the past", file=sys.stderr)
        return 2
    for n in notes:
        print("note: " + n, file=sys.stderr)
    text = to_markdown(rows, launch, a.kind, notes)
    if a.md:
        with open(a.md, "x", encoding="utf-8") as fh:
            fh.write(text)
    if a.csv:
        with open(a.csv, "x", newline="", encoding="utf-8") as fh:
            w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)
    print(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
