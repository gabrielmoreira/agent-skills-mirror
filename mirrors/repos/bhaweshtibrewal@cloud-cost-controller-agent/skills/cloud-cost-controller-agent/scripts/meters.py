#!/usr/bin/env python3
"""One number for limits_guard.py: what an AI provider cost this month in USD, or how large the database is in MB.

  meters.py openrouter   key in OPENROUTER_API_KEY    spend of this key in the current UTC month
  meters.py openai       key in OPENAI_ADMIN_KEY      an admin key of the organisation
  meters.py anthropic    key in ANTHROPIC_ADMIN_KEY   an admin key. A single-person account must set up an organisation first
  meters.py postgres     address in DATABASE_URL      needs psql

It uses the network: a GET to the one provider you name, or one read-only query to your own database. It prints the number and nothing
else. No key is printed. Whatever goes wrong is exit 2 and one line, never a 0. Today's spend can be missing: Anthropic counts a day only when it
has ended. Standard library only.
"""
import datetime as dt
import json
import os
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request


class Stop(Exception):
    pass


def need(name):
    v = os.environ.get(name, "").strip()
    if not v or "\n" in v:
        raise Stop(f"the environment variable {name} is empty")
    return v


class _Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):  # the key must not go to another address
        return None


def get(url, headers):
    try:
        with urllib.request.build_opener(_Stay).open(urllib.request.Request(url, headers={"User-Agent": "meters/1", **headers}), timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise Stop(f"the provider answered {e.code}" + (" (wrong kind of key?)" if e.code in (401, 403) else ""))
    except (OSError, ValueError) as e:
        raise Stop(f"no usable answer: {type(e).__name__}")


def pages(url, headers, fetch):
    """Adds up amount in every result of every page."""
    total, page, seen = 0.0, None, 0
    for _ in range(50):
        d = fetch(url + ("&page=" + urllib.parse.quote(page) if page else ""), headers)
        if not isinstance(d, dict) or not isinstance(d.get("data"), list):
            raise Stop("the answer has another shape than the documentation says")
        for day in d["data"]:
            seen += 1
            for r in day.get("results") or []:
                a = r["amount"]
                if isinstance(a, dict):
                    if str(a.get("currency", "usd")).lower() != "usd":
                        raise Stop(f"the amount is in {a['currency']}, not in USD")
                    a = a["value"]
                total += float(a)
        if not d.get("has_more"):
            return total, seen
        page = d.get("next_page")
        if not page:
            raise Stop("more pages were promised and none was named")
    raise Stop("too many pages")


def openrouter(now, fetch=get):
    d = fetch("https://openrouter.ai/api/v1/key", {"Authorization": "Bearer " + need("OPENROUTER_API_KEY")})
    return float(d["data"]["usage_monthly"])


def openai(now, fetch=get):
    start = int(dt.datetime(now.year, now.month, 1, tzinfo=dt.timezone.utc).timestamp())
    return pages(f"https://api.openai.com/v1/organization/costs?start_time={start}&bucket_width=1d&limit=31", {"Authorization": "Bearer " + need("OPENAI_ADMIN_KEY")}, fetch)[0]


def anthropic(now, fetch=get):
    if now.day == 1:
        raise Stop("the first day of the month is not in the report until it has ended")
    start = f"{now.year}-{now.month:02d}-01T00:00:00Z"
    cents, seen = pages(f"https://api.anthropic.com/v1/organizations/cost_report?starting_at={start}&limit=31", {"x-api-key": need("ANTHROPIC_ADMIN_KEY"), "anthropic-version": "2026-10-21"}, fetch)
    if not seen:
        raise Stop("the report has no day in it")
    return cents / 100


def postgres(now, run=subprocess.run):
    u = urllib.parse.urlsplit(need("DATABASE_URL"))
    if u.scheme not in ("postgres", "postgresql") or not u.hostname:
        raise Stop("DATABASE_URL is not a postgres address")
    q = dict(urllib.parse.parse_qsl(u.query))
    # Through the environment, so that the password is not in the list of running programs.
    env = dict(os.environ, PGHOST=u.hostname, PGPORT=str(u.port or 5432), PGUSER=urllib.parse.unquote(u.username or ""), PGPASSWORD=urllib.parse.unquote(u.password or ""),
               PGDATABASE=urllib.parse.unquote(u.path.lstrip("/")) or "postgres", PGCONNECT_TIMEOUT="15", PGOPTIONS="-c default_transaction_read_only=on")
    if q.get("sslmode"):
        env["PGSSLMODE"] = q["sslmode"]
    try:
        r = run(["psql", "-X", "-A", "-t", "-c", "select round(pg_database_size(current_database()) / 1000000.0, 1)"], env=env, capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired) as e:
        raise Stop(f"psql did not run: {type(e).__name__}")
    if r.returncode:
        raise Stop("the database refused the question")
    return float(r.stdout.strip())


METERS = {"openrouter": openrouter, "openai": openai, "anthropic": anthropic, "postgres": postgres}


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) != 1 or argv[0] not in METERS:
        print("meters: name one of " + ", ".join(METERS), file=sys.stderr)
        return 2
    try:
        print(f"{METERS[argv[0]](dt.datetime.now(dt.timezone.utc)):.2f}")
        return 0
    except (Stop, KeyError, TypeError, ValueError) as e:
        print(f"meters: {argv[0]} was not read: {e if isinstance(e, Stop) else 'the answer has another shape than the documentation says'}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
