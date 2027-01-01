#!/usr/bin/env python3
"""Does one click charge twice? Does the last seat sell twice? Sends real requests to YOUR app and counts what happened.

  prove.py demo                                     an invented shop on this machine: two broken doors, two repaired
  prove.py twice URL --data '{"amount": 500}'       BH-08: one order sent twice at once and once more later. One record?
  prove.py race  URL --data '{"team": "t1"}' --allowed 1 --n 10     BH-07: ten at the same moment. How many got in?
  prove.py limit URL --data '{"text": "hi"}' --n 30                 BH-04: does the door ever say 429?

It uses the network: the ONE address you name. It WRITES: the requests are real, so use a staging copy, a test account and test
keys of the payment service. An address that is not on this machine is refused until you add --i-own HOST with the same host.

  --count-url URL     a GET that shows the records (a JSON list, or an object with count, total or remaining). Read before and
                      after. The best evidence, because an answer can say "ok" and still have written two rows
  --header-from NAME  environment variable that holds a whole header line, "Authorization: Bearer ...". Never printed. Repeat it
  --key-header NAME   the header for the idempotency key (default Idempotency-Key). --no-key sends none: a plain double click

All requests are held back before their last byte and let go together, so they arrive much closer than curl in a loop.
Exit 0 PASS or not seen, 1 FAIL, 2 nothing was tested, 3 cannot tell. No answer and no sign-in is ever printed.
Standard library only.
"""
import argparse
import http.client
import ipaddress
import json
import os
import re
import ssl
import sys
import threading
import time
import uuid
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

CAP = 2_000_000


class Stop(Exception):
    pass


def local(host):
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return host == "localhost" or host.endswith(".localhost")


def target(url, own):
    u = urlsplit(url)
    if u.scheme not in ("http", "https") or not u.hostname:
        raise Stop(f"not a web address: {url}")
    if u.username or u.password:
        raise Stop("take the name and password out of the address and use --header-from")
    if not local(u.hostname) and (own or "").lower() != u.hostname:
        raise Stop(f"{u.hostname} is not this machine. These requests write. If it is your own staging copy, add --i-own {u.hostname}")
    return u


def headers_from(names):
    out = {}
    for n in names:
        line = os.environ.get(n, "")
        k, colon, v = line.partition(":")
        if not colon or not re.fullmatch(r"[A-Za-z0-9-]+", k.strip()) or not v.strip() or "\n" in line or "\r" in line:
            raise Stop(f"the environment variable {n} is empty or is not one header line such as 'Authorization: Bearer ...'")
        out[k.strip()] = v.strip()
    return out


def send(u, method, body, headers, timeout, gate=None):
    """(status, body, error). With a gate the request waits before its last byte until all others are there too."""
    conn = None
    try:
        kind = http.client.HTTPSConnection if u.scheme == "https" else http.client.HTTPConnection
        extra = {"context": ssl.create_default_context()} if u.scheme == "https" else {}
        conn = kind(u.hostname, u.port, timeout=timeout, **extra)
        conn.connect()
        conn.putrequest(method, (u.path or "/") + ("?" + u.query if u.query else ""))
        for k, v in {"User-Agent": "prove/1", "Accept": "application/json", "Connection": "close", **headers}.items():
            conn.putheader(k, v)
        if body:
            conn.putheader("Content-Length", str(len(body)))
            conn.endheaders()
            conn.send(body[:-1])
        if gate:
            gate.wait(timeout)
        if body:
            conn.send(body[-1:])
        else:
            conn.putheader("Content-Length", "0") if method != "GET" else None
            conn.endheaders()
        r = conn.getresponse()
        return r.status, r.read(CAP), ""
    except threading.BrokenBarrierError:
        return 0, b"", "not all connections opened"
    except (OSError, http.client.HTTPException) as e:
        if gate:
            gate.abort()
        return 0, b"", type(e).__name__
    finally:
        if conn:
            conn.close()


def together(u, method, body, headers, timeout):
    """headers: one dict per request."""
    gate, out = threading.Barrier(len(headers)), [None] * len(headers)

    def one(i):
        out[i] = send(u, method, body, headers[i], timeout, gate)
    ts = [threading.Thread(target=one, args=(i,)) for i in range(len(headers))]
    for t in ts:
        t.start()
    for t in ts:
        t.join()
    return out


# An id of one of these says who or what the record belongs to. It is the same for three separate charges.
NOT_THE_RECORD = re.compile(r"(user|owner|customer|client|member|account|team|org|organi[sz]ation|company|tenant|workspace|project|store|shop|plan|product|price|event|session|request|trace)s?", re.I)


def record_id(body):
    """The id of the record in an answer: 'id' at the top, the only field that ends in _id or the id of the only object one level below.
    What names the customer, the product or the like does not count. None when it is not clear."""
    try:
        d = json.loads(body)
    except ValueError:
        return None
    if not isinstance(d, dict):
        return None

    def ident(box):
        return next((str(box[k]) for k in ("id", "uuid", "_id") if isinstance(box.get(k), (str, int)) and not isinstance(box.get(k), bool)), None)
    if ident(d):
        return ident(d)
    own = [str(v) for k, v in d.items() if re.search(r"(_id|Id)$", k) and isinstance(v, (str, int))
           and not NOT_THE_RECORD.fullmatch(re.sub(r"_?(id|Id)$", "", k))]
    if own:
        return own[0] if len(own) == 1 else None
    below = [ident(v) for k, v in d.items() if isinstance(v, dict) and ident(v) and not NOT_THE_RECORD.fullmatch(k)]
    return below[0] if len(below) == 1 else None


def count(u, headers, timeout):
    status, body, err = send(u, "GET", b"", headers, timeout)
    if status != 200:
        raise Stop(f"the count address answered {status or err}")
    try:
        d = json.loads(body)
    except ValueError:
        d = None
    if isinstance(d, list):
        return len(d)
    if isinstance(d, (int, float)) and not isinstance(d, bool):
        return d
    if isinstance(d, dict):
        for k in ("count", "total", "remaining", "balance"):
            if isinstance(d.get(k), (int, float)) and not isinstance(d.get(k), bool):
                return d[k]
        lists = [v for v in d.values() if isinstance(v, list)]
        if len(lists) == 1:
            return len(lists[0])
    raise Stop("the count address gives no list and no field count, total, remaining or balance")


def tally(answers):
    return ", ".join(f"{n} x {s or 'no answer'}" for s, n in sorted(Counter(a[0] for a in answers).items()))


def finish(check, word, why, answers, note=""):
    print(f"{word}  {check}  {why}")
    print(f"      answers: {tally(answers)}" + (f". {note}" if note else ""))
    if any(a[0] >= 500 for a in answers):
        print("      LOOK: a 5xx is a crash, not a refusal. Find it in the server log")
    print("      for answers.json: " + json.dumps({check: {"state": {"PASS": "pass", "NOT SEEN": "unknown", "FAIL": "fail"}.get(word, "unknown"),
                                                           "note": f"prove.py: {why}"}}))
    return {"PASS": 0, "NOT SEEN": 0, "FAIL": 1}.get(word, 3)


def none_in(answers):
    if any(a[2] == "not all connections opened" for a in answers) or all(a[0] == 0 for a in answers):
        raise Stop("the app did not take the connections: " + ", ".join(sorted({a[2] for a in answers if a[2]})))
    if not any(200 <= a[0] < 300 for a in answers):
        raise Stop(f"no request got in ({tally(answers)}). Is the sign-in, the address or --data wrong?")


def twice(a, u, body, head, counter):
    key = {} if a.no_key else {a.key_header: "prove-" + uuid.uuid4().hex}
    before = count(counter, head, a.timeout) if counter else None
    answers = together(u, a.method, body, [{**head, **key}] * 2, a.timeout)
    if not a.no_key:
        time.sleep(a.pause)
        answers.append(send(u, a.method, body, {**head, **key}, a.timeout))
    none_in(answers)
    what = "one double click" if a.no_key else "one order sent three times with one key"
    ids = [record_id(b) for s, b, _ in answers if 200 <= s < 300]
    if counter:
        moved = abs(count(counter, head, a.timeout) - before)
        if moved > a.step:
            return finish("BH-08", "FAIL", f"{what}: the count moved by {moved:g}, it should move by {a.step:g}", answers)
        if moved <= a.step and any(s == 0 for s, _, _ in answers):
            return finish("BH-08", "CANNOT TELL", f"{what}: a request got no answer, so its row may still come. Try a longer --timeout", answers)
        if moved == a.step:
            if len(set(filter(None, ids))) > 1:
                return finish("BH-08", "CANNOT TELL", f"{what}: the count moved once, but the answers name {len(set(ids))} records", answers)
            return finish("BH-08", "PASS", f"{what}: the count moved by {moved:g}, once", answers)
        return finish("BH-08", "CANNOT TELL", f"{what}: the count did not move by {a.step:g} but by {moved:g}. Right count address?", answers)
    if None in ids:
        return finish("BH-08", "CANNOT TELL", f"{what}: an answer shows no record id. Add --count-url", answers)
    if len(set(ids)) > 1:
        return finish("BH-08", "FAIL", f"{what}: {len(set(ids))} different records", answers)
    refused = [s for s, _, _ in answers if not 200 <= s < 300]
    if any(s in (0, 429) or s >= 500 for s in refused) or (len(ids) < 2 and any(s != 409 for s in refused)):
        return finish("BH-08", "CANNOT TELL", f"{what}: only {len(ids)} of {len(answers)} got in, so the others prove nothing. Add --count-url or slow down", answers)
    return finish("BH-08", "PASS", f"{what}: every answer names the same record", answers, "With --count-url you see the rows as well")


def race(a, u, body, head, counter):
    before = count(counter, head, a.timeout) if counter else None
    # Each request has its own key: with one shared key a good idempotency check would hide the race.
    answers = together(u, a.method, body, [{**head, **({} if a.no_key else {a.key_header: "prove-" + uuid.uuid4().hex})} for _ in range(a.n)], a.timeout)
    none_in(answers)
    wins = sum(200 <= s < 300 for s, _, _ in answers)
    lost = sum(s == 0 for s, _, _ in answers)
    if counter:
        moved = abs(count(counter, head, a.timeout) - before) / a.step
        got, how = moved, f"the count moved {moved:g} times"
    else:
        got, how = wins, f"{wins} got a yes"
    if got > a.allowed:
        return finish("BH-07", "FAIL", f"{a.n} at the same moment, {a.allowed} allowed: {how}", answers)
    if lost:
        return finish("BH-07", "CANNOT TELL", f"{lost} of {a.n} requests got no answer", answers)
    if got < a.allowed:
        return finish("BH-07", "CANNOT TELL", f"{a.n} at the same moment, {a.allowed} allowed: only {how}. Is --allowed right?", answers)
    return finish("BH-07", "NOT SEEN", f"{a.n} at the same moment, {a.allowed} allowed: {how}", answers,
                  "A race is luck: no proof until the code has one conditional update, a lock or a unique index")


def limit(a, u, body, head, counter):
    answers = []
    for i in range(a.n):
        answers.append(send(u, a.method, body, head, a.timeout))
        if answers[-1][0] == 429:
            return finish("BH-04", "PASS", f"429 at request {i + 1}", answers, "Try a second account from this machine: it should still get in")
        if answers[-1][0] == 0:
            raise Stop(f"no answer at request {i + 1}: {answers[-1][2]}")
    none_in(answers)
    return finish("BH-04", "FAIL", f"{a.n} requests in a row and never a 429", answers, "Fine only if your limit is higher than --n")


# The invented shop of the demo -----------------------------------------------------------------------------------------------

class Shop(BaseHTTPRequestHandler):
    charges, fixed, seats, lock = [], {}, {"broken": 1, "fixed": 1}, threading.Lock()

    def log_message(self, *a):
        pass

    def say(self, status, data):
        raw = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        self.say(200, {"/broken/charges": [{"id": i} for i in self.charges], "/fixed/charges": list(self.fixed.values())}.get(self.path, []))

    def do_POST(self):
        self.rfile.read(int(self.headers.get("Content-Length") or 0))
        key = self.headers.get("Idempotency-Key")
        if self.path == "/broken/charges":        # the key is ignored
            with self.lock:
                self.charges.append(len(self.charges) + 1)
                return self.say(201, {"id": self.charges[-1]})
        if self.path == "/fixed/charges":         # one record for each key
            with self.lock:
                return self.say(201, self.fixed.setdefault(key, {"id": len(self.fixed) + 1}))
        if self.path == "/broken/seats":          # look first, then save
            if self.seats["broken"] > 0:
                time.sleep(0.05)
                self.seats["broken"] -= 1
                return self.say(200, {"ok": True})
            return self.say(409, {"error": "sold out"})
        if self.path == "/fixed/seats":           # look and save in one step
            with self.lock:
                if self.seats["fixed"] > 0:
                    self.seats["fixed"] -= 1
                    return self.say(200, {"ok": True})
            return self.say(409, {"error": "sold out"})
        self.say(404, {})


def demo():
    server = ThreadingHTTPServer(("127.0.0.1", 0), type("OneShop", (Shop,), {"charges": [], "fixed": {}, "seats": {"broken": 1, "fixed": 1}, "lock": threading.Lock()}))
    server.daemon_threads = True
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"
    worst = 0
    try:
        for title, args in (("Pay, the key is ignored", ["twice", base + "/broken/charges", "--count-url", base + "/broken/charges"]),
                            ("Pay, repaired", ["twice", base + "/fixed/charges", "--count-url", base + "/fixed/charges"]),
                            ("The last seat, looked up first and saved after", ["race", base + "/broken/seats", "--allowed", "1"]),
                            ("The last seat, repaired", ["race", base + "/fixed/seats", "--allowed", "1"])):
            print(f"# {title}")
            worst = max(worst, main(args + ["--data", '{"amount": 500}', "--pause", "0"]))
    finally:
        server.shutdown()
        server.server_close()
    return worst


def main(argv=None):
    ap = argparse.ArgumentParser(description="Send real requests to your own app and count what happened.")
    ap.add_argument("check", choices=["twice", "race", "limit", "demo"])
    ap.add_argument("url", nargs="?")
    ap.add_argument("--data", default="{}", help="the JSON body or @file.json")
    ap.add_argument("--method", default="POST", choices=["POST", "PUT", "PATCH", "DELETE"])
    ap.add_argument("--header-from", action="append", default=[])
    ap.add_argument("--key-header", default="Idempotency-Key")
    ap.add_argument("--no-key", action="store_true")
    ap.add_argument("--count-url")
    ap.add_argument("--step", type=float, default=1, help="how far the count moves for one good request (default 1)")
    ap.add_argument("--allowed", type=int, help="race: how many of the requests may succeed")
    ap.add_argument("--n", type=int, help="how many requests (race 10, limit 30, at most 200)")
    ap.add_argument("--i-own", metavar="HOST")
    ap.add_argument("--pause", type=float, default=2.0, help="seconds before the late retry")
    ap.add_argument("--timeout", type=float, default=20.0)
    a = ap.parse_args(argv)
    if a.check == "demo":
        return demo()
    try:
        if not a.url:
            raise Stop("give the address of one door that writes")
        u, head = target(a.url, a.i_own), headers_from(a.header_from)
        counter = target(a.count_url, a.i_own) if a.count_url else None
        if counter and (counter.hostname, counter.port, counter.scheme) != (u.hostname, u.port, u.scheme):
            raise Stop("--count-url must be on the same address: the sign-in goes along with it")
        try:
            text = open(a.data[1:], encoding="utf-8-sig").read() if a.data.startswith("@") else a.data
            json.loads(text)
        except (OSError, ValueError) as e:
            raise Stop(f"--data is not JSON: {e}")
        head = {"Content-Type": "application/json", **head}
        a.n = a.n if a.n is not None else (30 if a.check == "limit" else 10)
        if not 2 <= a.n <= 200:
            raise Stop("--n is between 2 and 200")
        if a.step <= 0:
            raise Stop("--step is more than 0")
        if a.check == "race" and not (a.allowed and 0 < a.allowed < a.n):
            raise Stop("race needs --allowed, how many may succeed: at least 1 and fewer than --n")
        return {"twice": twice, "race": race, "limit": limit}[a.check](a, u, text.encode(), head, counter)
    except Stop as e:
        print(f"prove: nothing was tested: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
