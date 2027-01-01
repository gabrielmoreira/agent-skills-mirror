#!/usr/bin/env python3
"""Ask a live MCP server the questions an AI client will ask, and say where it will be turned away.

  python3 mcp_probe.py https://your-app.example/mcp
  python3 mcp_probe.py https://your-app.example/mcp --token-env MY_TEST_TOKEN --save tools-today.json
  python3 mcp_probe.py https://your-app.example/mcp --token-env MY_TEST_TOKEN --against tools-today.json

This script uses the network. It talks to the ONE address you name and reads the sign-in documents that address points to.
It lists tools and never calls one. About 12 small requests. Use it on your own server only. The token is read from the
environment variable you name, sent only to your address and never printed. Redirects are not followed. A sign-in address on
this machine or in a private network is only read when the address you typed is there too.

Each line ends with who asks for it: [spec] the MCP specification of 2026-07-28, [Claude] and [OpenAI] their directory rules,
[ours] a rule of thumb. FAIL breaks a must, LOOK is a judgement. Standard library only.
Exit codes: 0 no FAIL, 1 at least one FAIL or a breaking change, 2 nothing was checked.
"""
from __future__ import annotations

import argparse
import http.client
import ipaddress
import json
import os
import pathlib
import re
import socket
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

NEW, OLD = "2026-07-28", "2025-11-25"
CAP = 2_000_000
META = {"io.modelcontextprotocol/protocolVersion": NEW, "io.modelcontextprotocol/clientInfo": {"name": "mcp-probe", "version": "1"},
        "io.modelcontextprotocol/clientCapabilities": {}}
WRITES = re.compile(r"^(?:delete|remove|create|update|send|write|set|add|cancel|post|publish|pay|refund|archive|invite)(?:[_\-. ]|[A-Z]|$)")


def clean(text, most=80):
    """Text from a server or a file on the screen: no control codes, no line breaks, no invisible characters, not endless."""
    text = "".join(c for c in str(text)[:most * 4] if unicodedata.category(c) not in ("Cc", "Cf", "Cs", "Zl", "Zp"))
    return text if len(text) <= most else text[:most] + "..."


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


OPEN = urllib.request.build_opener(NoRedirect)


class Answer:
    def __init__(self, status, headers, body, seconds, error=""):
        self.status, self.headers, self.body, self.seconds, self.error = status, headers, body, seconds, error
        self.kind = (headers.get("Content-Type") or "").split(";")[0].strip().lower() if headers else ""
        self.json = None
        text = body.decode("utf-8", "replace")
        try:
            if self.kind == "text/event-stream":
                for block in re.split(r"\r?\n\r?\n", text):
                    data = "\n".join(ln[5:].lstrip() for ln in block.splitlines() if ln.startswith("data:"))
                    msg = json.loads(data) if data else {}
                    if isinstance(msg, dict) and ("result" in msg or "error" in msg):
                        self.json = msg
            else:
                self.json = json.loads(text)
        except (ValueError, RecursionError):
            pass
        self.html = self.kind == "text/html" or text.lstrip()[:15].lower().startswith(("<!doctype", "<html"))

    @property
    def result(self):
        r = self.json.get("result") if isinstance(self.json, dict) else None
        return r if isinstance(r, dict) else None

    @property
    def code(self):
        e = self.json.get("error") if isinstance(self.json, dict) else None
        return e.get("code") if isinstance(e, dict) else None

    def short(self):
        return self.error or f"{self.status}" + (" with an HTML page" if self.html else "")


def ask(url, body=None, headers=None, timeout=15.0):
    data = body if isinstance(body, (bytes, type(None))) else json.dumps(body).encode()
    req = urllib.request.Request(url, data, {"User-Agent": "mcp-probe/1", **(headers or {})})
    t = time.monotonic()
    try:
        try:
            r = OPEN.open(req, timeout=timeout)
        except urllib.error.HTTPError as e:
            r = e
        with r:
            stream = "event-stream" in (r.headers.get("Content-Type") or "")
            buf, size, rest = [], 0, b""
            # an open stream may never end: stop at the first full answer, at the size limit or when the time is up
            while size < CAP and time.monotonic() - t < 2 * timeout:
                chunk = r.read1(min(65536, CAP - size))
                if not chunk:
                    break
                buf.append(chunk)
                size += len(chunk)
                if stream:
                    *blocks, rest = re.split(rb"\r?\n\r?\n", rest + chunk)
                    if any(b'"result"' in x or b'"error"' in x for x in blocks):
                        break
            buf = b"".join(buf)
            return Answer(r.status if hasattr(r, "status") else r.code, r.headers, buf, time.monotonic() - t)
    except (OSError, ValueError, http.client.HTTPException) as e:
        return Answer(0, None, b"", time.monotonic() - t, f"no answer ({clean(getattr(e, 'reason', e)) or type(e).__name__})")


def local(host):
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return host == "localhost" or host.endswith(".localhost")


def nearness(host):
    """2 for this machine, 1 for a private network, 0 for the open internet. Also when a public-looking name points there."""
    if local(host):
        return 2
    try:
        found = [ipaddress.ip_address(a[4][0].split("%")[0]) for a in socket.getaddrinfo(host, None)]
    except (OSError, ValueError):
        return 0  # no such name: the request itself will say so
    found = [getattr(a, "ipv4_mapped", None) or a for a in found]
    return max((2 if a.is_loopback or a.is_unspecified else 0 if a.is_global else 1 for a in found), default=0)


class Probe:
    def __init__(self, url, token, timeout, out=print):
        self.url, self.token, self.timeout, self.out = url, token, timeout, out
        self.fails = self.looks = self.oks = 0
        self.session, self.agreed = None, OLD
        self.part = ""  # why the tool list is not whole

    def say(self, state, text, who=""):
        self.fails += state == "FAIL"
        self.looks += state == "LOOK"
        self.oks += state == "ok"
        self.out(f"  {state:<5}{clean(text, 700)}" + (f" [{who}]" if who else ""))

    def post(self, method, params=None, new=True, auth=True, extra=None, raw=None, note=False):
        h = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
        body = {"jsonrpc": "2.0", "method": method, "params": dict(params or {})}
        if not note:
            body["id"] = 1
        if new:
            h.update({"MCP-Protocol-Version": NEW, "Mcp-Method": method})
            body["params"]["_meta"] = META
        elif method != "initialize":
            h["MCP-Protocol-Version"] = self.agreed
            if self.session:
                h["Mcp-Session-Id"] = self.session
        if auth and self.token:
            h["Authorization"] = "Bearer " + self.token
        h.update(extra or {})
        return ask(self.url, raw if raw is not None else body, h, self.timeout)

    def hello_old(self, auth=True):
        a = self.post("initialize", {"protocolVersion": OLD, "capabilities": {}, "clientInfo": META["io.modelcontextprotocol/clientInfo"]}, new=False, auth=auth)
        if a.result:
            said = str(a.result.get("protocolVersion", OLD))
            self.agreed = said if re.fullmatch(r"[\w.\-]{1,40}", said, re.A) else OLD
            self.session = a.headers.get("Mcp-Session-Id")
            self.post("notifications/initialized", new=False, auth=auth, note=True)
        return a

    def pages(self, new):
        tools, cursor, last = [], None, None
        self.part = ""
        for page in range(1, 21):
            last = self.post("tools/list", {"cursor": cursor} if cursor else {}, new=new)
            if not last.result or not isinstance(last.result.get("tools"), list):
                if page > 1:
                    self.part = f"page {page} of the list failed ({last.short()})"
                return (tools or None), last
            tools += [t for t in last.result["tools"] if isinstance(t, dict)]
            cursor = last.result.get("nextCursor")
            if not cursor:
                break
        else:
            self.part = "the list has more than 20 pages"
        return tools, last

    # ---- sign-in
    def sign_in(self, bare):
        self.out("Sign-in")
        if bare.result is not None:
            self.say("LOOK", "answers without any sign-in: right for a public server, a hole for one with customer data", "ours")
            return
        if bare.status != 401:
            self.say("FAIL", f"a call without sign-in gets {bare.short()}, clients start signing in only on a 401", "spec")
        else:
            self.say("ok", "a call without sign-in gets a 401")
        head = (bare.headers.get("WWW-Authenticate") or "") if bare.headers else ""
        named = re.search(r'resource_metadata="?([^",\s]+)', head)
        p = urllib.parse.urlsplit(self.url)
        root = f"{p.scheme}://{p.netloc}"
        places = [named[1]] if named else [root + "/.well-known/oauth-protected-resource" + p.path.rstrip("/"), root + "/.well-known/oauth-protected-resource"]
        if not named and bare.status == 401:
            self.say("LOOK", "the 401 has no WWW-Authenticate header with resource_metadata: clients must guess the address", "spec")
        doc = where = None
        for where in dict.fromkeys(places):
            if urllib.parse.urlsplit(where).netloc != p.netloc:
                self.say("LOOK", f"resource_metadata points to another host ({clean(urllib.parse.urlsplit(where).netloc)}): not read")
                continue
            a = ask(where, timeout=self.timeout)
            if a.status == 200 and isinstance(a.json, dict):
                doc = a.json
                break
        if doc is None:
            self.say("FAIL", "no protected resource document found: sign-in cannot start. Fine only if you hand out keys by hand", "spec")
            return
        if str(doc.get("resource", "")).rstrip("/") not in (self.url.rstrip("/"), root):
            self.say("FAIL", f"the document is for {clean(doc.get('resource'))!r}, not for this address: clients drop it", "spec")
        servers = doc.get("authorization_servers")
        if not isinstance(servers, list) or not servers:
            self.say("FAIL", "the document names no authorization_servers", "spec")
            return
        self.say("ok", "the protected resource document is there and names a sign-in server")
        issuer = str(servers[0])
        q = urllib.parse.urlsplit(issuer)
        if q.scheme != "https" and not local(q.hostname or ""):
            self.say("FAIL", "the sign-in server is not https", "spec")
            return
        if nearness(q.hostname or "") > nearness(p.hostname):
            self.say("FAIL", f"the sign-in server {clean(q.netloc)} is on this machine or in a private network: not read, and no client outside can reach it", "spec")
            return
        base, path = f"{q.scheme}://{q.netloc}", q.path.rstrip("/")
        tries = [base + "/.well-known/oauth-authorization-server" + path, base + "/.well-known/openid-configuration" + path]
        if path:
            tries.append(base + path + "/.well-known/openid-configuration")
        meta = next((a.json for a in (ask(t, timeout=self.timeout) for t in tries) if a.status == 200 and isinstance(a.json, dict)), None)
        if meta is None:
            self.say("FAIL", f"{q.netloc} has no sign-in document at the standard addresses", "spec")
            return
        if str(meta.get("issuer", "")).rstrip("/") != issuer.rstrip("/"):
            self.say("FAIL", "issuer in the sign-in document is not the address your server names: clients must refuse", "spec")
        if "S256" in (meta.get("code_challenge_methods_supported") or []):
            self.say("ok", "PKCE with S256 is announced")
        else:
            self.say("FAIL", "code_challenge_methods_supported has no S256: clients must refuse to go on", "spec")
        if meta.get("client_id_metadata_document_supported"):
            self.say("ok", "a new client can introduce itself (client id documents)")
        elif meta.get("registration_endpoint"):
            self.say("LOOK", "new clients can only register the old way, which the spec now calls deprecated. Add client id documents", "spec")
        else:
            self.say("LOOK", "no way for a new client to introduce itself: each one needs an id from you by hand", "spec")

    # ---- tools
    def tools(self, tools, again, part=""):
        self.out(f"Tools ({len(tools)})")
        if part:
            self.say("LOOK", f"NOT CHECKED: {part}. This is not the whole list", "ours")
        if not tools:
            self.say("LOOK", "the list is empty for this caller", "ours")
            return
        names = [str(t.get("name", "")) for t in tools]
        shown = {n: clean(n) if re.fullmatch(r"[\w.\-]{1,80}", n, re.A) else repr(clean(n)) for n in names}

        def check(bad, state, text, who):
            if bad:
                self.say(state, f"{text}: {', '.join(shown.get(n, n) for n in bad[:6])}" + (f" and {len(bad) - 6} more" if len(bad) > 6 else ""), who)
            return not bad
        good = check(sorted({n for n in names if names.count(n) > 1}), "FAIL", "same name twice", "spec")
        good &= check([n for n in names if len(n) > 64], "FAIL", "name over 64 characters", "Claude")
        good &= check([n for n in names if not re.fullmatch(r"[A-Za-z0-9_.\-]{1,128}", n)], "LOOK", "characters outside A-Z a-z 0-9 _ - . in the name", "spec")
        note = {n: (t.get("annotations") if isinstance(t.get("annotations"), dict) else {}) for n, t in zip(names, tools)}
        good &= check([n for n, t in zip(names, tools) if not (t.get("title") or note[n].get("title"))], "FAIL", "no title", "Claude")
        good &= check([n for n in names if note[n].get("readOnlyHint") is not True and note[n].get("destructiveHint") is not True], "FAIL",
                       "neither readOnlyHint: true nor destructiveHint: true", "Claude")
        good &= check([n for n in names if not all(isinstance(note[n].get(h), bool) for h in ("readOnlyHint", "destructiveHint", "openWorldHint"))], "FAIL",
                       "readOnlyHint, destructiveHint and openWorldHint are not all set to true or false", "OpenAI")
        good &= check([n for n in names if note[n].get("readOnlyHint") is True and WRITES.match(n)], "FAIL", "says read-only, but the name says it writes", "ours")
        good &= check([n for n, t in zip(names, tools) if not str(t.get("description") or "").strip()], "FAIL", "no description, the model has to guess", "ours")
        good &= check([n for n, t in zip(names, tools) if not isinstance(t.get("inputSchema"), dict)], "FAIL", "inputSchema is not an object", "spec")
        free = [f"{shown[n]}.{clean(k)}" for n, t in zip(names, tools) if isinstance(t.get("inputSchema"), dict)
                for k, v in (t["inputSchema"].get("properties") or {}).items() if isinstance(v, dict) and v.get("type") == "string"
                and not any(x in v for x in ("maxLength", "enum", "const", "format", "pattern"))]
        good &= check(free, "LOOK", "text input with no maxLength", "ours")
        if again is not None and [t.get("name") for t in again] != names:
            good = False
            self.say("LOOK", "the order changed between two calls: clients cannot cache the list", "spec")
        if good:
            self.say("ok", "names, titles, hints and inputs are in order")
        size = len(json.dumps(tools))
        self.out(f"       The list is {size:,} characters, roughly {size // 4:,} tokens in each chat (4 characters a token is a rule of thumb).")


def shape(tools):
    return {str(t.get("name")): t for t in tools if isinstance(t, dict)}


def changes(old, new):
    """[(breaking, text)] between two tool lists."""
    out, a, b = [], shape(old), shape(new)
    out += [(True, f"{n}: gone") for n in a if n not in b] + [(False, f"{n}: new tool") for n in b if n not in a]
    for n in a.keys() & b.keys():
        x, y = (t.get("inputSchema") if isinstance(t.get("inputSchema"), dict) else {} for t in (a[n], b[n]))
        p, q = x.get("properties") or {}, y.get("properties") or {}
        out += [(True, f"{n}: input {k} is gone") for k in p if k not in q]
        out += [(k in (y.get("required") or []), f"{n}: new input {k}" + (", required" if k in (y.get("required") or []) else "")) for k in q if k not in p]
        out += [(True, f"{n}: {k} is now required") for k in (y.get("required") or []) if k in p and k not in (x.get("required") or [])]
        for k in p.keys() & q.keys():
            u, v = p[k] if isinstance(p[k], dict) else {}, q[k] if isinstance(q[k], dict) else {}
            if u.get("type") != v.get("type"):
                out.append((True, f"{n}: {k} changed from {u.get('type')} to {v.get('type')}"))
            if isinstance(v.get("maxLength"), int) and v["maxLength"] < (u.get("maxLength") or 10 ** 12):
                out.append((True, f"{n}: {k} takes at most {v['maxLength']} characters, before {u.get('maxLength', 'no limit')}"))
            if gone := [str(e) for e in u.get("enum") or [] if e not in (v.get("enum") or [e])]:
                out.append((True, f"{n}: {k} no longer takes {', '.join(gone)}"))
        r, s = ((t.get("annotations") or {}).get("readOnlyHint") for t in (a[n], b[n]))
        if r is True and s is not True:
            out.append((True, f"{n}: was read-only, is not any more"))
        o, w = (((t.get("outputSchema") or {}).get("properties") or {}) for t in (a[n], b[n]))
        out += [(True, f"{n}: output {k} is gone") for k in o if k not in w]
        if a[n].get("description") != b[n].get("description"):
            out.append((False, f"{n}: other description, the model may choose it at other moments"))
    return sorted(out, key=lambda c: (not c[0], c[1]))


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("url", help="address of your MCP endpoint")
    ap.add_argument("--token-env", help="NAME of the environment variable that holds a test token")
    ap.add_argument("--save", help="write the tool list to this new file")
    ap.add_argument("--against", help="compare with a tool list saved before")
    ap.add_argument("--timeout", type=float, default=15)
    args = ap.parse_args(argv)
    p = urllib.parse.urlsplit(args.url)
    try:
        if p.scheme not in ("http", "https") or not p.hostname:
            raise ValueError("give the full address, such as https://your-app.example/mcp")
        if p.username or p.query:
            raise ValueError("no password or key in the address: put the token in an environment variable and name it with --token-env")
        if p.scheme == "http" and not local(p.hostname):
            raise ValueError("http is only for this machine, use https")
        token = os.environ.get(args.token_env, "").strip() if args.token_env else ""
        before = None
        if args.token_env and not re.fullmatch(r"\w+", args.token_env):  # not repeated here: somebody may have put the token itself there
            raise ValueError("--token-env needs the NAME of an environment variable, not the token itself")
        if args.token_env and not token:
            raise ValueError(f"the environment variable {args.token_env} is empty or not set")
        if not re.fullmatch(r"[!-~]*", token):
            raise ValueError(f"the token in {args.token_env} holds a line break, a space or another character that no token may hold. It must be one line")
        if args.against:
            before = json.loads(pathlib.Path(args.against).read_text(encoding="utf-8-sig"))
            before = before.get("tools") if isinstance(before, dict) else before
            if not isinstance(before, list) or not before:
                raise ValueError(f"no tools in {args.against}")
        if args.save and pathlib.Path(args.save).exists():
            raise ValueError(f"{args.save} exists already, give a new name")
    except (OSError, ValueError) as e:
        print(f"NOT CHECKED: {e}")
        return 2
    pr = Probe(args.url, token, args.timeout)
    bare = pr.post("tools/list", auth=False)
    if not bare.status:
        print(f"NOT CHECKED: {args.url} gave {clean(bare.error, 200)}")
        return 2
    print(f"{args.url}" + ("  with a token" if token else "  without a token"))
    found, last = pr.pages(True)
    part = pr.part
    new_ok = found is not None or last.code in (-32022, -32020)
    hello = pr.hello_old()
    old_ok = hello.result is not None
    print("Which clients can talk to it")
    blocked = 401 in (last.status, hello.status) or 403 in (last.status, hello.status)
    if found is not None and old_ok:
        pr.say("ok", f"speaks {NEW} and the older handshake ({pr.agreed})")
    elif found is not None:
        pr.say("LOOK", f"speaks {NEW} only: clients that still start with initialize fail", "spec")
    elif old_ok:
        pr.say("LOOK", f"speaks only the older handshake ({pr.agreed}): clients that know only {NEW} fail", "spec")
        found, last = pr.pages(False)
        part = pr.part
    elif blocked:
        pr.say("LOOK", "cannot tell without a valid token" if not token else "the token was refused, tools not checked", "ours")
    else:
        pr.say("FAIL", f"neither {NEW} (got {last.short()}) nor initialize (got {hello.short()}) works", "spec")
    if bare.result is None and hello.result is not None and not token:
        bare = hello  # an open server of the older kind
    pr.sign_in(bare)
    print("Odd requests")
    evil = pr.post("tools/list", extra={"Origin": "https://not-your-site.example"}, new=new_ok)
    if evil.status == 403:
        pr.say("ok", "a request from a strange web page (Origin) gets a 403")
    elif evil.result is not None:
        pr.say("FAIL", "a request from a strange web page (Origin) is served, it must get a 403", "spec")
    else:
        pr.say("LOOK", f"a request from a strange web page gets {evil.short()}, the spec asks for a 403 before anything else", "spec")
    broken = pr.post("tools/list", raw=b'{"jsonrpc": "2.0", "id": 1, ', new=new_ok)
    if broken.html or broken.status >= 500 or not broken.status or broken.status == 200 and broken.code is None:
        pr.say("FAIL", f"half a JSON message gets {broken.short()}, a client needs a 400", "spec")
    else:
        pr.say("ok", f"half a JSON message gets a {broken.status}")
    if found is not None:
        odd = pr.post("no/such-method", new=new_ok)
        if odd.code == -32601:
            pr.say("ok", "an unknown method is refused with -32601")
        else:
            pr.say("FAIL", f"an unknown method gets {odd.short()}, it must be error -32601", "spec")
        if new_ok:
            mixed = pr.post("tools/list", extra={"Mcp-Method": "prompts/list"})
            if mixed.status == 400:
                pr.say("ok", "a header that does not match the body gets a 400")
            else:
                pr.say("FAIL", f"a header that does not match the body gets {mixed.short()}, it must get a 400", "spec")
        again, _ = pr.pages(new_ok)
        pr.tools(found, again, part)
        if last.seconds > 2:
            pr.say("LOOK", f"the tool list took {last.seconds:.1f} seconds", "ours")
    else:
        print("Tools\n  NOT CHECKED: the list did not come (" + last.short() + "). Run again with --token-env.")
    broke = 0
    if before is not None:
        print(f"Changes since {args.against}")
        if found is None or part:
            print("  NOT CHECKED" + (f": {part}. A tool that is missing here may still exist" if part else ""))
        else:
            diff = changes(before, found)
            broke = sum(b for b, _ in diff)
            for b, text in diff:
                print(f"  {'BREAKS' if b else 'fine':<7}{clean(text, 300)}")
            if not diff:
                print("  none")
    if args.save and part:
        print(f"Not saved: {part}")
    elif args.save and found:
        with open(args.save, "x", encoding="utf-8") as f:
            json.dump({"tools": found}, f, indent=1, ensure_ascii=False)
        print(f"Saved {len(found)} tools to {args.save}")
    print(f"\n{pr.fails} FAIL, {pr.looks} LOOK, {pr.oks} ok" + (f", {broke} breaking change{'' if broke == 1 else 's'}" if before is not None and found is not None and not part else "")
          + ". Not seen: what a tool does when it is called, rate limits and whether one customer sees another's data.")
    return 1 if pr.fails or broke else 0


if __name__ == "__main__":
    sys.exit(main())
