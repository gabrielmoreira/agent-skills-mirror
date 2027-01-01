#!/usr/bin/env python3
"""The site is down. WHERE is it down: the name, the line, the certificate, the host, your app or the page?

  python3 site_check.py https://example.com --text "Sign in"          which layer breaks, and the next step
  python3 site_check.py https://example.com --domain-date             also: until when is the domain paid
  python3 site_check.py --file services.csv                           one line per service, columns name, url, text
  python3 site_check.py https://a.example/version https://b.example/version --commit 4f2a9c1
                                                                      wait until every address shows the commit

It sends plain GET requests to the addresses you give and follows redirects. --domain-date also asks the public register
rdap.org for the domain. A redirect from a public site into a private network is named and not followed. No login, no cookies, nothing is changed. A part behind "?" in an address is not printed.
What it does not see: other countries, what a signed-in person sees, payments, jobs in the background and pages that a browser
builds with scripts (give --text a word from the HTML itself). "Fine from here" is one view from one place.
Exit codes: 0 every address is fine, 1 at least one is not, 2 nothing was checked.
Standard library only.
"""
import argparse
import csv
import http.client
import io
import ipaddress
import json
import pathlib
import re
import socket
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

# header -> host. Seen in real answers of these hosts on 31 December 2026. Order matters: Render answers through Cloudflare.
HOSTS = [("x-render-origin-server", "Render"), ("rndr-id", "Render"), ("x-render-routing", "Render"), ("x-vercel-id", "Vercel"),
         ("x-nf-request-id", "Netlify"), ("fly-request-id", "Fly.io"), ("x-railway-request-id", "Railway"),
         ("x-github-request-id", "GitHub")]
SERVERS = [("heroku", "Heroku"), ("vercel", "Vercel"), ("netlify", "Netlify"), ("fly/", "Fly.io"), ("railway", "Railway"), ("cloudflare", "Cloudflare")]
CF = {520: "your server gave Cloudflare an empty or broken answer. Read the log of your server at this minute",
      521: "your server refuses Cloudflare. It is off, or its firewall blocks Cloudflare",
      522: "your server does not answer Cloudflare in time. It is off, overloaded or behind a firewall",
      523: "Cloudflare cannot reach your server. The address in the DNS record is probably old",
      524: "your server took the call and did not finish in time. Look for a slow query or a job inside a request",
      525: "the TLS handshake between Cloudflare and your server fails. Look at the certificate on the server",
      526: "the certificate on your server is not valid, Cloudflare refuses it"}
VERCEL = {"DEPLOYMENT_DISABLED": "Vercel switched the deployment off. Look at your mail and at billing before the code",
          "DEPLOYMENT_NOT_FOUND": "no deployment behind this address. Is the domain attached to the project?",
          "FUNCTION_INVOCATION_FAILED": "a function of your app crashed. Read its log. The last deploy or a missing variable is the first suspect",
          "FUNCTION_INVOCATION_TIMEOUT": "a function of your app ran out of time. Is the database or an outside service slow?"}
WARN_DAYS, SLOW = 14, 5.0      # rules of thumb of the maker
SAFE = "/?%:@!$&'()*+,;=~[]|"     # signs that stay as they are in an address. Spaces, letters such as é and the rest are sent as %C3%A9


class Stop(Exception):
    pass


def shown(url):
    u = urllib.parse.urlsplit(url)
    return "%s://%s%s" % (u.scheme, u.netloc, u.path or "/")


def clean(url):
    url = url.strip()
    url = url if "://" in url else "https://" + url
    try:
        u = urllib.parse.urlsplit(url)
        (u.hostname or "").encode("idna"), u.port
    except ValueError:
        raise Stop("%r is not a web address" % url)
    if re.search(r"[\s\x00-\x1f\x7f]", u.netloc) or u.scheme not in ("http", "https") or not u.hostname:
        raise Stop("%r is not a web address" % url)
    if u.username or u.password:
        raise Stop("take the user name and the password out of the address")
    return url


def context():
    return ssl.create_default_context()


def private(found):
    return any(not ipaddress.ip_address(i[4][0].split("%")[0]).is_global for i in found)


def connect(found, timeout):
    """To one of the addresses that were looked at, in their order."""
    for n, i in enumerate(found, 1):
        try:
            return socket.create_connection(i[4][:2], timeout=timeout)
        except OSError:
            if n == len(found):
                raise


def one(url, timeout, facts):
    """One request, layer by layer. Fills facts and returns the address of a redirect or None."""
    u = urllib.parse.urlsplit(url)
    if u.scheme not in ("http", "https") or not u.hostname:
        facts["refused"] = "it leads to %s, which is not a web page" % ascii(url[:200])
        return None
    port = u.port or (443 if u.scheme == "https" else 80)
    facts.update(host=u.hostname, layer="name")
    found = socket.getaddrinfo(u.hostname, port, type=socket.SOCK_STREAM)
    if not facts.setdefault("inside", private(found)) and private(found):      # the first address is the one the user typed
        facts["refused"] = "it leads to %s in a private network. This script does not go there. Did you want that? If not, look who can write redirects" % ascii(shown(url)[:200])
        return None
    facts["layer"] = "line"
    sock = connect(found, timeout)
    try:
        if u.scheme == "https":
            facts["layer"] = "certificate"
            sock = context().wrap_socket(sock, server_hostname=u.hostname)
            facts["cert_days"] = (ssl.cert_time_to_seconds(sock.getpeercert()["notAfter"]) - time.time()) / 86400
        facts["layer"] = "answer"
        conn = http.client.HTTPConnection(u.hostname, port, timeout=timeout)
        conn.sock = sock
        conn.request("GET", urllib.parse.quote((u.path or "/") + ("?" + u.query if u.query else ""), safe=SAFE),
                     headers={"User-Agent": "site-check/1.0", "Accept": "text/html,*/*", "Accept-Encoding": "identity", "Connection": "close"})
        r = conn.getresponse()
        facts.update(status=r.status, headers={k.lower(): v for k, v in r.getheaders()})
        facts["body"] = r.read(2_000_000).decode("utf-8", errors="replace")
        to = urllib.parse.quote((r.getheader("Location") or "").strip().encode("latin-1", "replace"), safe=SAFE + "#")
        return urllib.parse.urljoin(url, to) if r.status in (301, 302, 303, 307, 308) and to else None
    finally:
        sock.close()


def look(url, timeout=15):
    """Every fact about one address: layer reached, error, status, headers, body, days left on the certificate, seconds, hops."""
    facts, hops, begin = {"url": url}, [], time.monotonic()
    try:
        while url and len(hops) < 11:
            hops.append(url)
            for k in ("status", "headers", "body"):
                facts.pop(k, None)
            url = one(url, timeout, facts)
            if url in hops:
                facts["loop"] = True
                break
        facts["loop"] = facts.get("loop") or bool(url)
        facts["layer"] = "done"
    except (OSError, http.client.HTTPException, ValueError) as e:
        facts["error"] = e
    facts.update(hops=hops, seconds=time.monotonic() - begin)
    return facts


def host_of(headers):
    server = headers.get("server", "").lower()
    return next((h for k, h in HOSTS if k in headers), None) or next((h for s, h in SERVERS if s in server), None)


def online():
    """False when this machine cannot look up any name: then it is the own connection and not the site."""
    for name in ("example.com", "iana.org"):
        try:
            socket.getaddrinfo(name, 443)
            return True
        except OSError:
            pass
    return False


def judge(f, text=None):
    """(fine?, where, what it means and the next step)"""
    e, layer = f.get("error"), f["layer"]
    if f.get("refused"):
        return False, "THE REDIRECTS", f["refused"]
    if layer == "name" and not online():
        return False, "YOUR OWN CONNECTION", "this machine finds no name at all. Nothing is known about the site. Get online and run it again"
    if layer == "name":
        return False, "THE NAME", ("%s has no address on the internet. Run it again with --domain-date: an unpaid domain is the first suspect, "
                                   "a changed DNS record the second. Your code is not the reason" % f["host"])
    if layer == "line":
        if isinstance(e, ConnectionRefusedError):
            return False, "THE LINE", "the machine is there and nothing listens. The server process is off, or the port is wrong"
        return False, "THE LINE", "no connection. The server or its network is off, or a firewall drops you. Try a phone without wifi, then the host's status page"
    if layer == "certificate":
        code = getattr(e, "verify_code", None)
        what = {10: "it has run out. Renew it, then find out why the renewal did not run",
                62: "it is for another name. The domain is not attached at the host, or www is missing",
                18: "it is self-signed. No browser accepts that for a public site"}.get(code)
        if what:
            return False, "THE CERTIFICATE", what
        if code in (19, 20, 21):
            return False, "THE CERTIFICATE", ("the chain is not complete, or this Python has no list of roots. If a browser opens the page without a "
                                              "warning, it is this Python")
        return False, "THE CERTIFICATE", "the secure connection fails: %s" % str(e)[:120]
    if layer == "answer":
        if isinstance(e, (socket.timeout, TimeoutError)):
            return False, "YOUR APP", "connected, then no answer in time. The process hangs: a slow query, an outside service or no memory left. Restart first"
        return False, "YOUR APP", "connected, then the line was cut without an answer (%s). The process dies while it answers. Read its log" % type(e).__name__
    status, head, body = f["status"], f["headers"], f["body"]
    host = host_of(head)
    at = " at %s" % host if host else ""
    if f.get("loop"):
        return False, "THE REDIRECTS", "it goes in a circle after %d hops. Usually https is forced in two places, at the host and in the app" % len(f["hops"])
    known = VERCEL.get(head.get("x-vercel-error", ""))
    if known:
        return False, "THE HOST" if "DEPLOYMENT" in head["x-vercel-error"] else "YOUR APP", known
    if head.get("x-railway-fallback") or head.get("x-render-routing") == "no-server":
        return False, "THE HOST", "%s has no service behind this address. Is the domain attached, is the service there and paid?" % host
    if status in CF and "cloudflare" in head.get("server", "").lower():
        return False, "BETWEEN CLOUDFLARE AND YOUR SERVER", "error %d: %s" % (status, CF[status])
    if status in (502, 503, 504):
        return False, "YOUR APP", "%d%s: the host is up and gets no good answer from your app. It crashed, it starts or it is out of memory. Roll back if you deployed today" % (status, at)
    if status >= 500:
        return False, "YOUR APP", "%d%s: your code ran and failed. Last deploy, a missing variable, the database: in this order" % (status, at)
    if status in (401, 403, 429):
        return False, "A GUARD IN FRONT", "%d%s: something refuses this script. If a browser opens the page, people are fine. If your own server gets this, read references/edge-traps.md" % (status, at)
    if status == 402:
        return False, "THE HOST", "402%s: payment required. Look at billing" % at
    if status >= 400:
        return False, "THE PAGE", "%d%s: the server is up, this page is not there. An empty deploy, a wrong folder or a domain on the wrong project" % (status, at)
    if text and text not in body:
        return False, "THE PAGE", 'it answers %d and "%s" is not in it. An empty page, an error page that says 200 or a parked domain. Open it and look' % (status, text)
    notes = []
    if f.get("cert_days") is not None and f["cert_days"] < WARN_DAYS:
        return False, "THE CERTIFICATE, SOON", "%d days left. Most hosts renew earlier than that, so look why it did not" % f["cert_days"]
    if f["seconds"] > SLOW:
        return False, "SLOW", "it answers after %.1f seconds. For a visitor that is down" % f["seconds"]
    if not text:
        notes.append("only the status was checked. Give --text a word that must be on the page")
    return True, "FINE FROM HERE", ". ".join(notes) or "the word is there"


def domain_date(host):
    """Until when the domain is paid, from the public register. Tries example.co.uk before co.uk."""
    labels = host.split(".")
    for i in range(max(0, len(labels) - 3), len(labels) - 1):
        name = ".".join(labels[i:])
        try:
            with urllib.request.urlopen(urllib.request.Request("https://rdap.org/domain/" + name, headers={"User-Agent": "site-check/1.0"}), timeout=15) as r:
                data = json.load(r)
        except (urllib.error.URLError, OSError, ValueError):
            continue
        end = next((x.get("eventDate", "")[:10] for x in data.get("events", []) if x.get("eventAction") == "expiration"), "")
        held = [s for s in data.get("status", []) if "hold" in s or "redemption" in s or "pending delete" in s]
        return "%s is paid until %s%s" % (name, end or "a date the register does not tell", ". ON HOLD: " + ", ".join(held) if held else "")
    return "the register gave no answer for %s. It may be free, or this ending has no public register. Log in where you bought it" % host


def report(url, text, timeout, domain):
    f = look(url, timeout)
    fine, where, what = judge(f, text)
    print("%s\n  %s: %s" % (shown(url), where, what))
    seen = []
    if len(f["hops"]) > 1:
        seen.append("ended at " + shown(f["hops"][-1]))
    if "status" in f:
        host = host_of(f["headers"])
        seen += ["status %d" % f["status"], "%.1f s" % f["seconds"]] + (["answered by " + host] if host else [])
    if "cert_days" in f:
        seen.append("certificate %d days left" % f["cert_days"])
    if seen:
        print("  Seen: " + ", ".join(seen))
    if where == "YOUR APP" and f["layer"] == "done" and host_of(f["headers"]):
        print("  Rollback at %s: references/roll-back.md" % host_of(f["headers"]))
    if domain:
        print("  Domain: " + domain_date(urllib.parse.urlsplit(url).hostname))
    return fine


def read_file(path):
    try:
        text = pathlib.Path(path).read_text(encoding="utf-8-sig")
    except UnicodeDecodeError:
        raise Stop("%s is not UTF-8 text" % path)
    rows = list(csv.DictReader(io.StringIO(text, newline="")))
    rows = [{(k or "").strip().lower(): (v or "").strip() for k, v in r.items() if not isinstance(v, list)} for r in rows]
    rows = [r for r in rows if any(r.values())]
    if not rows:
        raise Stop("%s has no service in it. First line: name,url,text" % path)
    for n, r in enumerate(rows, 2):
        if not r.get("url"):
            raise Stop("%s: service %d has no url. First line: name,url,text" % (path, n - 1))
    return [(r.get("name") or shown(clean(r["url"])), clean(r["url"]), r.get("text") or None) for r in rows]


def health(rows, timeout):
    bad = []
    for name, url, text in rows:
        f = look(url, timeout)
        fine, where, what = judge(f, text)
        print("%-4s %-20s %s" % ("ok" if fine else "RED", name[:20], ("%d, %.1f s" % (f["status"], f["seconds"]) if fine else where + ": " + what) +
                                 (" (no text checked)" if fine and not text else "")))
        bad += [] if fine else [name]
    print("\n%s health: %d of %d fine%s" % (time.strftime("%Y-%m-%d %H:%M"), len(rows) - len(bad), len(rows), ". RED: " + ", ".join(bad) if bad else ""))
    return not bad


def watch(urls, commit, minutes, every, timeout, sleep=time.sleep):
    """True when every address shows the commit. The first seven signs are enough."""
    if not re.fullmatch(r"[0-9a-f]{7,40}", commit):
        raise Stop("--commit needs at least the first 7 signs of a git commit")
    open_, end = list(urls), time.monotonic() + minutes * 60
    while True:
        for url in list(open_):
            f = look(url, timeout)
            if f.get("status") == 200 and commit[:7] in f.get("body", ""):
                print("%s  live: %s" % (time.strftime("%H:%M:%S"), shown(url)), flush=True)
                open_.remove(url)
        if not open_:
            print("LIVE: every address shows %s" % commit[:7])
            return True
        if time.monotonic() + every > end:
            print("NOT LIVE after %g minutes: %s. Look at the build at the host: did it start, did it fail or is it built and not switched on?" % (minutes, ", ".join(map(shown, open_))))
            return False
        sleep(every)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("url", nargs="*")
    ap.add_argument("--text", help="a word that must be on the page")
    ap.add_argument("--file", help="CSV with name, url, text")
    ap.add_argument("--commit", help="wait until every address shows this git commit")
    ap.add_argument("--minutes", type=float, default=10)
    ap.add_argument("--every", type=float, default=10, help="seconds between two looks with --commit")
    ap.add_argument("--timeout", type=float, default=15)
    ap.add_argument("--domain-date", action="store_true")
    a = ap.parse_args(argv)
    try:
        if bool(a.url) == bool(a.file):
            raise Stop("give an address, or --file services.csv")
        if a.every < 5 or a.timeout <= 0:
            raise Stop("--every needs 5 seconds or more, --timeout more than 0")
        if a.file:
            return 0 if health(read_file(a.file), a.timeout) else 1
        urls = [clean(u) for u in a.url]
        if a.commit:
            return 0 if watch(urls, a.commit.lower(), a.minutes, a.every, a.timeout) else 1
        return 0 if all([report(u, a.text, a.timeout, a.domain_date) for u in urls]) else 1
    except OSError as e:
        print("stopped: cannot open %s" % e.filename, file=sys.stderr)
    except Stop as e:
        print("stopped: %s" % e, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
