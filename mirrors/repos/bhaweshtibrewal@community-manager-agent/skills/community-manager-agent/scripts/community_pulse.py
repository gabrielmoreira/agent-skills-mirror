#!/usr/bin/env python3
"""Is this community alive without you? Reads a log of posts, takes the host out and shows what is left each week.

Usage: community_pulse.py log.csv --host mira[,jonas] [--today 2027-02-14] [--min-posters 5] [--decide-week 6]

The log is a CSV with the columns when, member and thread (one row per post or reply, in any order).
when: a date as 2027-01-04, with or without a time after it (T09:30 or a space and 09:30). thread: any id or short title, the same for the first post and
its replies. The first post in a thread opens it. No member name is printed. Nothing is sent or changed.
Exit 0 with a report, 1 when the stop rule is met, 2 when the log cannot be used.
"""
import argparse
import csv
import datetime as dt
import sys

NEEDED = ("when", "member", "thread")
DAY = dt.timedelta(days=1)


class BadLog(Exception):
    pass


def parse_when(text):
    """(moment, has a clock time). Times with a zone are turned into UTC."""
    raw = text.strip()
    try:
        if len(raw) == 10:
            return dt.datetime.strptime(raw, "%Y-%m-%d"), False
        moment = dt.datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        raise BadLog("write dates as 2027-01-04 or 2027-01-04T09:30") from None
    if moment.tzinfo:
        moment = moment.astimezone(dt.timezone.utc).replace(tzinfo=None)
    return moment, True


def read_log(path):
    try:
        with open(path, encoding="utf-8-sig", newline="") as fh:
            reader = csv.DictReader(fh)
            names = {(n or "").strip().lower(): n for n in reader.fieldnames or []}
            missing = [n for n in NEEDED if n not in names]
            if missing:
                raise BadLog("missing column: " + ", ".join(missing) + ". Needed: when, member, thread")
            rows = []
            for i, row in enumerate(reader, 2):
                when, member, thread = ((row[names[n]] or "").strip() for n in NEEDED)
                if not (when or member or thread):
                    continue
                if not (when and member and thread):
                    raise BadLog(f"line {i}: when, member and thread all need a value")
                try:
                    moment, clock = parse_when(when)
                except BadLog as e:
                    raise BadLog(f"line {i}: {e}") from None
                rows.append((moment, clock, member.lower(), thread))
    except (OSError, UnicodeDecodeError, csv.Error) as e:
        raise BadLog(getattr(e, "strerror", None) or "not a plain UTF-8 CSV file") from None
    if not rows:
        raise BadLog("no posts in the log")
    return sorted(rows, key=lambda r: r[0])


def pulse(rows, hosts, today=None):
    """Weeks count from the day of the first post. Returns (weeks, open threads with no answer after 24 hours)."""
    start = rows[0][0].replace(hour=0, minute=0, second=0, microsecond=0)
    end = (today or rows[-1][0]).replace(hour=0, minute=0, second=0, microsecond=0) + DAY
    if end <= rows[-1][0]:
        raise BadLog("--today is before the last post in the log")
    count = -(-(end - start).days // 7)
    weeks = [{"start": start + 7 * i * DAY, "days": min(7, (end - start).days - 7 * i), "people": set(), "new": 0, "posts": 0,
              "host": 0, "between": 0, "silent": 0} for i in range(count)]
    seen, threads, silent = set(), {}, []
    for moment, clock, member, thread in rows:
        w = weeks[(moment - start).days // 7]
        w["posts"] += 1
        opener = threads.setdefault(thread, {"by": member, "at": moment, "clock": clock, "answer": None})
        if member in hosts:
            w["host"] += 1
        else:
            w["people"].add(member)
            if member not in seen:
                seen.add(member)
                w["new"] += 1
        if member != opener["by"]:
            if opener["answer"] is None:
                opener["answer"] = moment
            if member not in hosts and opener["by"] not in hosts:
                w["between"] += 1
    for name, t in threads.items():
        # With dates only, an answer on the next day may be inside 24 hours, so it counts as in time.
        limit = t["at"] + (DAY if t["clock"] else 2 * DAY)
        answered = t["answer"] is not None and t["answer"] <= limit
        if not answered and limit <= end:
            weeks[(t["at"] - start).days // 7]["silent"] += 1
            if t["answer"] is None:
                silent.append((name, t["by"] in hosts))
    return weeks, silent


def gone_after_silence(rows, silent, hosts):
    """How many members opened a thread nobody answered and never came back."""
    names = {name for name, by_host in silent if not by_host}
    asked = {}
    for moment, _, member, thread in rows:
        if thread in names and thread not in asked:
            asked[thread] = (member, moment)
    return len({m for m, at in asked.values() if m not in hosts and not any(r[2] == m and r[0] > at for r in rows)})


def verdict(weeks, min_posters, decide_week):
    full = [w for w in weeks if w["days"] == 7]
    if len(full) < decide_week:
        return 0, f"{len(full)} full week(s) so far. Decide after week {decide_week}, not before."
    last = full[-2:]
    if all(len(w["people"]) < min_posters for w in last):
        return 1, (f"STOP RULE MET: under {min_posters} people besides you in each of the last two full weeks. "
                   "Change the format once or close it.")
    if not any(w["between"] for w in last):
        return 1, ("NO MEMBER ANSWERED ANOTHER MEMBER in the last two full weeks. It is a newsletter with you as the author. "
                   "Change the format or send it as one.")
    return 0, "Above the stop rule. Look at the week with the most answers between members and do that again."


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("log")
    ap.add_argument("--host", required=True, help="the name or names you post under, comma separated")
    ap.add_argument("--today", help="count up to this day (default: the day of the last post)")
    ap.add_argument("--min-posters", type=int, default=5)
    ap.add_argument("--decide-week", type=int, default=6)
    a = ap.parse_args(argv)
    hosts = {h.strip().lower() for h in a.host.split(",") if h.strip()}
    try:
        if a.min_posters < 1 or a.decide_week < 2:
            raise BadLog("--min-posters must be 1 or more and --decide-week 2 or more")
        rows = read_log(a.log)
        if not hosts & {r[2] for r in rows}:
            print("note: no post by the host in this log. Check the name after --host.")
        weeks, silent = pulse(rows, hosts, parse_when(a.today)[0] if a.today else None)
    except BadLog as e:
        print(f"community_pulse: {e}", file=sys.stderr)
        return 2
    print("week  from        people  new  posts  yours  between members  no answer in 24 h")
    for i, w in enumerate(weeks, 1):
        part = "" if w["days"] == 7 else f"  ({w['days']} day(s) only)"
        print(f"{i:>4}  {w['start']:%d %b %y}   {len(w['people']):>6}  {w['new']:>3}  {w['posts']:>5}  "
              f"{round(100 * w['host'] / w['posts']) if w['posts'] else 0:>4}%  {w['between']:>15}  {w['silent']:>17}{part}")
    left = gone_after_silence(rows, silent, hosts)
    if left:
        print(f"{left} member(s) asked something, got no answer and have not posted since")
    for name, by_host in silent[:10]:
        print(f"still no answer: {name}" + (" (your post)" if by_host else " (a member's post: answer it today)"))
    if len(silent) > 10:
        print(f"and {len(silent) - 10} more")
    code, text = verdict(weeks, a.min_posters, a.decide_week)
    print(text)
    return code


if __name__ == "__main__":
    sys.exit(main())
