#!/usr/bin/env python3
"""Lean review helpers.

  python3 review_tools.py triggers change.diff        which specialist checks the diff needs
  python3 review_tools.py lint findings.txt [--root .] check FILE:LINE | severity | problem | fix lines, print verdict
  python3 review_tools.py lint findings.txt --proof    also ask each Critical and Major for a fifth part, "proof: ..."

Use "-" to read from standard input. Standard library only.
Exit codes: triggers 0; lint 0 safe, 1 format problems or no findings and no "none", 3 Major open, 4 Critical open; 2 nothing was read.
"""
from __future__ import annotations

import argparse
import pathlib
import re
import sys
import unicodedata

# Path signals: a word must equal a folder name or a word of the file name; ".x" must equal the suffix (or the file
# name, or start it, for dot files such as .env.local). Content signals match whole words on changed lines that are
# not comment-only: camelCase, snake_case, kebab-case and dotted names are read as separate words. Edit this table,
# ROUTES, SHAPES and references/trigger-table.md together (a test compares them).
TRIGGERS = {
    "security": (["auth", "login", "session", "sessions", "middleware", "security", "headers", "csp", "admin", "oauth"],
                 ["password", "token", "cookie", "jwt", "oauth", "csrf", "cors", "authorize", "permission"]),
    "data": (["migrations", "migration", ".sql", "schema", "policies"],
             ["grant", "revoke", "row level security", "create policy", "alter table", "drop table", "drop column"]),
    "money": (["billing", "payment", "payments", "checkout", "pricing", "credits", "webhook", "webhooks"],
              ["price", "charge", "refund", "invoice", "subscription", "signature", "payment intent", "payment method",
               "checkout session", "payout", "unit amount", "razorpay", "paypal", "braintree", "adyen", "payu", "mollie",
               "chargebee", "lemonsqueezy", "lemon squeezy"]),
    "secrets": ([".env", "secrets"], ["api_key", "secret", "private key", "service role"]),
    "uploads": (["upload", "uploads", "storage", "files"], ["multipart", "content-type", "mime", "signed url", "signedurl"]),
    "legal": (["terms", "privacy", "legal", "cookie-policy"], ["terms of service", "privacy policy", "consent"]),
    "brand": ([".svg", "logo", "logos", "brand", "tokens"], ["colour token", "color token", "font-family"]),
    "browser": ([".css", ".scss", ".less", ".html"], []),
}
# Route signals: a word of one part of a route written inside a string, such as "/admin/users" or `/api/billing/${id}`.
ROUTES = {
    "security": ["admin", "auth", "oauth", "login", "logout", "signin", "password", "session", "sessions", "impersonate"],
    "money": ["billing", "checkout", "payment", "payments", "webhook", "webhooks", "subscription", "subscriptions",
              "invoice", "invoices", "refund", "refunds", "payout", "payouts"],
    "uploads": ["upload", "uploads"],
}
# Everyday names that hold a signal word but carry no risk by themselves.
HARMLESS = re.compile(
    r"\b(?:(?:max|min|input|output|prompt|completion|total|num|page|next page|css) tokens?|token (?:count|limit|usage|budget)s?"
    r"|revoke object url|(?:event|route|router|store|query) subscriptions?|(?:function|method|type) signatures?)\b")

# Where a value sent by the caller comes from, and what may stand between it and a call ("https://" + req.query.host).
USER = (r"(?:(?:req|request|ctx\.req|ctx\.request|ctx|context\.request|event)\.(?:query|body|params|param|headers|args|form|values"
        r"|json|url|nextUrl|cookies|GET|POST|queryStringParameters)\b|c\.req\.\w+|(?:\w+\.)?searchParams\b|\$_(?:GET|POST|REQUEST)\b"
        r"|params\[)")
LEAD = r"""(?:await\s+|new\s+URL\(\s*|String\(\s*|str\(\s*|\{\s*|(?:url|uri|method)\s*[:=]\s*|[`"']\$?\{\s*|f["']\{\s*|[`"']https?://["']?\s*(?:\+\s*|\$?\{\s*)|f["']https?://\{\s*)*"""
FETCH = (r"(?<![\w.])(?:fetch|axios(?:\.\w+)?|got(?:\.\w+)?|requests\.\w+|httpx\.\w+|(?:urllib\.request\.)?urlopen|https?\.(?:get|Get|request)"
         r"|file_get_contents|superagent\.\w+|needle(?:\.\w+)?)\(\s*")
REDIRECT = (r"(?:(?<!\w)(?:redirect|sendRedirect|redirect_to|RedirectResponse|HttpResponseRedirect|http\.Redirect)\(\s*(?:\d{3}\s*,\s*)?"
            r"|location\.(?:assign|replace)\(\s*|\blocation(?:\.href)?\s*=\s*|router\.(?:push|replace)\(\s*"
            r"|[\"']Location[\"']\s*[,:\]=]+\s*)")
TAINT = re.compile(r"(?:(?P<one>[A-Za-z_]\w*)(?:\s*:\s*\w+)?|\{(?P<many>[^{}\n]*)\})\s*:?=\s*" + LEAD + USER)
SQL = (r"(?:\bSELECT\b[^\"`]{1,400}?\bFROM\b|\bINSERT INTO\b|\bUPDATE\b[^\"`]{1,200}?\bSET\b|\bDELETE FROM\b|\bWHERE\b|\bORDER BY\b"
       r"|\b(?:AND|OR)\s+[\w.]+\s*(?:=|<|>|LIKE\b|IN\b)|\bselect\s+\*\s+from\s|\bselect\s[^\"`]{1,300}?\sfrom\s[^\"`]{1,200}?\swhere\s"
       r"|\binsert into \w+\s*\(|\bupdate \w+\s+set\s+\w+\s*=|\bdelete from \w+\s+where\s)")

# Risky calls, read line by line except where noted. "{user}" is a value sent by the caller, also through a name that
# another changed line of the same file sets from it.
SHAPES = {
    "security": [
        ("raw HTML", r"""\b(?:inner|outer)HTML\s*\+?=(?!=)(?!\s*(?:""|''|``)\s*;?\s*$)|\binnerHTML\s*:|\[innerHTML\]|insertAdjacentHTML\("""
                     r"""|dangerouslySetInnerHTML|document\.write(?:ln)?\(|\bv-html=|\{@html\b|bypassSecurityTrust\w+|\bmark_safe\("""
                     r"""|\{\{[^}]*\|\s*safe\b|\.html_safe\b|template\.HTML\(|\{!!|\$\([^)]*\)\.html\(\s*[^)\s'"]"""),
        ("shell or eval call", r"""(?<!def )(?<!function )(?<![.\w>])(?:eval|exec|execSync|execFile|execFileSync|spawn|spawnSync|system"""
                               r"""|shell_exec|passthru|popen|proc_open)\(|(?:window|globalThis)\.eval\(|\bnew Function\(|child_process"""
                               r"""|\bexecSync\(|\bos\.(?:system|popen)\(|\bshell\s*[=:]\s*[Tt]rue|getRuntime\(\)\.exec\(|\bexec\.Command\("""
                               r"""|\bsubprocess\.\w+\(\s*(?:f["']|["'][^"']*["']\s*(?:\+|%|\.format))|\bset(?:Timeout|Interval)\(\s*["'`]"""
                               r"""|\bvm\.run\w*\("""),
        ("SQL built from strings", rf"""["'][^"\n]*{SQL}[^"\n]*["']\s*(?:\+\s*(?!["'`])\S|%|\.\s*\$|\.format\()"""
                                   rf"""|\bf(?:"[^"\n]*{SQL}[^"\n]*\{{|'[^'\n]*{SQL}[^'\n]*\{{)|"[^"\n]*{SQL}[^"\n]*(?:\$[A-Za-z_]|\#\{{)"""
                                   rf"""|RawUnsafe\(|\bsql\.raw\(|\bwhereRaw\("""),
        ("fetch of a caller's address", FETCH + LEAD + "{user}"),
        ("redirect to a caller's address", REDIRECT + LEAD + "{user}"),
        ("unsafe deserialising", r"\b(?:c?[Pp]ickle|dill|marshal|jsonpickle)\.(?:loads?|decode)\(|\byaml\.load\((?![^\n]*SafeLoader)"
                                 r"|\byaml\.(?:unsafe_load|full_load)\(|\bunserialize\(|\bObjectInputStream\b|\bMarshal\.load\("
                                 r"|\bYAML\.(?:unsafe_)?load\(|\bBinaryFormatter\b|\bshelve\.open\("),
        ("safety check switched off", r"\bverify\s*=\s*False\b|rejectUnauthorized[\"']?\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED"
                                      r"|InsecureSkipVerify\s*:\s*true|\bcsrf_exempt\b|(?i:disable row level security)"
                                      r"|Access-Control-Allow-Origin[\"']?\s*[,:=]\s*[\"']?\*"),
        ("admin check", r"\b(?:is|has|require|check|assert|ensure|verify|make|set|only)_?[Aa]dmin\b|\b[Aa]dmin_?(?:[Oo]nly|[Rr]ole|[Gg]uard|[Rr]equired)\b"
                        r"|[\"'][Aa][Dd][Mm][Ii][Nn][\"']"),
    ],
    # Stripe, Paddle and Square are also everyday words, so only an import, a key name, their domain or a call counts.
    "money": [
        ("payment provider call", r"""(?i:@(?:stripe|paddle|square)/|["'/](?:stripe|squareup)["'/]|\bimport stripe\b|\bfrom stripe\b|\bnew (?:stripe|paddle)\("""
                                  r"""|\bstripe\(|\b(?:stripe|paddle)_\w*(?:key|secret|token|webhook)|(?:stripe|paddle|squareup)\.com\b"""
                                  r"""|\bstripe\.(?:\w+\.)*(?:create|retrieve|update|cancel|confirm|capture|list|del|construct|redirect|refund)\w*\("""
                                  r"""|\bpaddle\.(?:checkout|initialize|setup|transactions|subscriptions|customers|prices|webhooks|environment)\b)"""),
    ],
}
SQL_RE = re.compile(SQL)
SAFE_SQL_TAGS = ("sql", "$queryRaw", "$executeRaw", "Prisma.sql")
STRING_RE = re.compile(r"""(["'`])((?:(?!\1).)*)\1""")
LINK_BEFORE = re.compile(r"(?:\bhref|\bto)\s*[=:]\s*\{?\s*$|(?:redirect|push|replace|assign)\(\s*(?:\d{3}\s*,\s*)?$|location(?:\.href)?\s*=\s*$")
ROUTER_BEFORE = re.compile(r"\b(?:path|re_path|url|route|get|post|put|patch|delete|resources?|use|all)\s*\(?\s*r?$")
ROUTE_RE = re.compile(r"(?:https?://[^/\s]+|\$\{[^}]*\})?\^?/[^\s]*$")
ASSET_RE = re.compile(r"\.(?:png|jpe?g|gif|webp|avif|svg|ico|css|js|mjs|map|woff2?|ttf|mp4|webm|pdf)$", re.I)
BARE_ROUTE = re.compile(r"(?:^|[\s:=\"'(])(/[A-Za-z][\w\-/.*:{}]*)")
CONFIG_SUFFIXES = (".yml", ".yaml", ".toml", ".conf", ".nginx")
# Routes and risky calls are code signals. In a text file they are only words about code.
PROSE_SUFFIXES = (".md", ".rst", ".txt", ".adoc")
# Markup files join the browser check only when a changed line touches look or layout.
MARKUP_SUFFIXES = (".tsx", ".jsx", ".vue", ".svelte")
LAYOUT_WORDS = ("classname", "class", "style", "animation", "keyframes", "layout", "grid", "flex", "margin", "padding",
                "transition", "transform")
COMMENT_RE = re.compile(r"^\s*(//|#|--|/\*|\*)")
CLOSED_COMMENT = re.compile(r"^\s*(?:/\*.*?\*/|\*/)")
LONG_LINE = 2000  # a minified file; the patterns for risky calls would take minutes on it
SEVERITIES = ("Critical", "Major", "Minor")
LINE_RE = re.compile(r"^(?P<file>[^\s|:][^|:]*):(?P<line>\d+)\s*\|\s*(?P<sev>\w+)\s*\|\s*(?P<issue>[^|]+?)\s*\|\s*(?P<fix>.+)$")


def read(path: str) -> str:
    return sys.stdin.read() if path == "-" else pathlib.Path(path).read_bytes().decode("utf-8-sig", "replace")


def plain(text: str) -> str:
    """Text from a diff or a findings file, without control codes and invisible characters."""
    return "".join(ch for ch in text if unicodedata.category(ch) not in ("Cc", "Cf"))


def parse_diff(text: str):
    """Return {file: [added or removed lines]} from a unified diff. The numbers in the @@ line say what is content."""
    files, current, old, left_old, left_new = {}, None, None, 0, 0
    for line in text.split("\n"):
        line = line.rstrip("\r")
        if left_old > 0 or left_new > 0:
            if line[:1] in ("+", "-"):
                left_old, left_new = left_old - (line[0] == "-"), left_new - (line[0] == "+")
                files[current] += line[1:].splitlines()
                continue
            if line[:1] in (" ", "\\", ""):
                left_old, left_new = left_old - (line[:1] != "\\"), left_new - (line[:1] != "\\")
                continue
            left_old = left_new = 0
        hunk = re.match(r"@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@", line)
        if hunk and current:
            left_old, left_new = int(hunk[1] or 1), int(hunk[2] or 1)
        elif line.startswith("--- "):
            name = line[4:].strip().split("\t")[0]
            old = name[2:] if name.startswith(("a/", "b/")) else name
        elif line.startswith("+++ "):
            name = line[4:].strip().split("\t")[0]
            if name == "/dev/null" and old and old != "/dev/null":
                name = old  # a deleted file keeps its old path
            current = name[2:] if name.startswith(("a/", "b/")) else name
            files.setdefault(current, [])
        elif current and line[:1] in ("+", "-") and not line.startswith(("+++", "---")):
            files[current].append(line[1:])  # a handmade diff, with wrong numbers in the @@ line
    return files


def code_lines(lines):
    """Changed lines without blank ones and comments. Code behind a closed comment stays."""
    out = []
    for line in lines:
        while (m := CLOSED_COMMENT.match(line)):
            line = line[m.end():]
        if line.strip() and not COMMENT_RE.match(line):
            out.append(line)
    return out


def path_words(path: str):
    p = pathlib.PurePosixPath(path)
    words = {part.lower() for part in p.parts[:-1]}
    stem = re.sub(r"([a-z])([A-Z])", r"\1 \2", p.name.split(".")[0] if not p.name.startswith(".") else p.stem)
    words.update(re.findall(r"[a-z0-9]+", stem.lower()))
    return words


def path_hits(path: str, signal: str) -> bool:
    p = pathlib.PurePosixPath(path.lower())
    if signal.startswith("."):
        return p.suffix == signal or p.name == signal or p.name.startswith(signal + ".")
    return signal in path_words(path) or signal in {part for part in p.parts[:-1]}


def plain_words(text: str) -> str:
    """Lower-case words: fooBar, foo_bar, foo-bar and FOO_BAR all become "foo bar". Other signs stay as they are."""
    text = re.sub(r"([a-z0-9])([A-Z])", r"\1 \2", text)
    text = re.sub(r"([A-Z])([A-Z][a-z])", r"\1 \2", text)
    return re.sub(r"[_\-]+", " ", text).lower()


def word_hits(body: str, word: str) -> bool:
    """body has been through plain_words."""
    return re.search(rf"(?<![a-z0-9]){re.escape(plain_words(word))}s?(?![a-z0-9])", body) is not None


def routes_in(path: str, line: str):
    """Routes named on one line. A link, a redirect to a fixed page, an import and an asset are not routes."""
    found = []
    for m in STRING_RE.finditer(line):
        text, before = m[2], line[:m.start()]
        if LINK_BEFORE.search(before) or ASSET_RE.search(text):
            continue
        if ROUTE_RE.match(text) or (ROUTER_BEFORE.search(before) and re.match(r"\^?[\w\-<>:/().*?$\\]+$", text) and "/" in text):
            found.append(text)
    if pathlib.PurePosixPath(path.lower()).suffix in CONFIG_SUFFIXES:
        found += BARE_ROUTE.findall(line)
    return found


def route_hit(route: str, signals):
    words = set(re.findall(r"[a-z0-9]+", plain_words(re.sub(r"^https?://[^/]+|\$\{[^}]*\}", "", route))))
    return next((s for s in signals if s in words), None)


def sql_template(body):
    """Is there SQL with a ${value} in a template string that no safe tag protects?"""
    parts = body.split("`")
    for before, text in zip(parts, parts[1:]):
        m = SQL_RE.search(text)
        if m and text.rfind("${") >= m.end():
            tag = re.search(r"([\w.$]*)(?:<[^<>]*>)?$", before[-300:])[1]
            if tag not in SAFE_SQL_TAGS and not tag.endswith((".sql", ".$queryRaw", ".$executeRaw")):
                return True
    return False


def shape_hits(code):
    """Names of the risky calls on the changed code lines of one file, by area."""
    body, user = "\n".join(code), USER
    names = set()
    for m in TAINT.finditer(body):
        names.update([m["one"]] if m["one"] else re.findall(r"([A-Za-z_]\w*)\s*(?:=[^,]*)?(?:,|$)", m["many"]))
    if names:
        user = rf"(?:{USER}|(?:{'|'.join(sorted(names))})\b(?!\s*[(:]))"
    for area, shapes in SHAPES.items():
        for name, rx in shapes:
            if re.search(rx.replace("{user}", user), body, re.M):
                yield area, name
            elif name == "SQL built from strings" and sql_template(body):
                yield area, name


def find_triggers(diff_text: str):
    hits = {}
    for f, lines in parse_diff(diff_text).items():
        code = code_lines(lines)
        body = HARMLESS.sub(" ", plain_words("\n".join(code)))
        suffix = pathlib.PurePosixPath(f.lower()).suffix
        for area, (paths, words) in TRIGGERS.items():
            for p in paths:
                if path_hits(f, p):
                    hits.setdefault(area, set()).add(f"path {f} matches '{p}'")
                    break
            for w in words:
                if word_hits(body, w):
                    hits.setdefault(area, set()).add(f"{f} changes a line with '{w}'")
                    break
        if suffix not in PROSE_SUFFIXES:
            code = [ln for ln in code if len(ln) <= LONG_LINE]
            routes = [r for ln in code for r in routes_in(f, ln)]
            for area, signals in ROUTES.items():
                named = next((r for r in routes if route_hit(r, signals)), None)
                if named:
                    hits.setdefault(area, set()).add(f"{f} names the route '{named[:60]}'")
            for area, name in shape_hits(code):
                hits.setdefault(area, set()).add(f"{f} has a risky call: {name}")
        if suffix in MARKUP_SUFFIXES:
            for w in LAYOUT_WORDS:
                if word_hits(body, w):
                    hits.setdefault("browser", set()).add(f"{f} changes markup with '{w}'")
                    break
    return hits


def long_lines(diff_text: str) -> str:
    n = sum(len(ln) > LONG_LINE for f, lines in parse_diff(diff_text).items() for ln in code_lines(lines)
            if pathlib.PurePosixPath(f.lower()).suffix not in PROSE_SUFFIXES)
    return n and (f"not looked at for routes and risky calls: {n} line{'' if n == 1 else 's'} of more than {LONG_LINE:,} characters, "
                  "as in a minified file. Read where they come from.")


def no_hit_text(diff_text: str) -> str:
    n = len(parse_diff(diff_text))
    if not n:
        return "no changed text lines found in this diff: nothing was checked. Check how the diff was made."
    return (f"no specialist signal found in {n} file{'' if n == 1 else 's'}.\n"
            f"looked for: {', '.join(TRIGGERS)} (file paths, routes, words and risky calls in references/trigger-table.md).\n"
            "This is a word search, not a review: it cannot see a missing check or wrong logic. A person still decides "
            "if a specialist joins.")


def lint(text: str, root, proof=False):
    problems, counts = [], {s: 0 for s in SEVERITIES}
    lines = [ln.strip() for ln in text.splitlines() if ln.strip() and not ln.lstrip().startswith("#")]
    if [ln.lower() for ln in lines] == ["none"]:
        return problems, counts
    if not lines:
        return ["nothing was reviewed: no finding in this file. A review that found nothing writes the one word none"], counts
    for no, ln in enumerate(lines, 1):
        m = LINE_RE.match(ln)
        if not m:
            problems.append(f"finding {no}: not 'FILE:LINE | severity | problem | fix'")
            continue
        sev = m["sev"].capitalize()
        if sev not in SEVERITIES:
            problems.append(f"finding {no}: severity '{m['sev']}' is not Critical, Major or Minor")
            continue
        counts[sev] += 1
        if proof and sev != "Minor" and not re.search(r"\|\s*proof:\s*\S+\s+\S+", m["fix"], re.I):
            problems.append(f"finding {no}: a {sev} needs a fifth part, '| proof: the request, input or failing test that shows it'")
        if len(m["fix"].split("|")[0].split()) < 3:
            problems.append(f"finding {no}: the fix is too short to act on")
        if root is not None:
            top = pathlib.Path(root).resolve()
            f = (top / m["file"].strip()).resolve()
            if top != f and top not in f.parents:
                problems.append(f"finding {no}: this file is outside the project folder: {m['file'].strip()}")
            elif not f.is_file():
                problems.append(f"finding {no}: file not found: {m['file'].strip()}")
            else:
                n = sum(1 for _ in f.open(encoding="utf-8", errors="replace"))
                if not 1 <= int(m["line"]) <= n:
                    problems.append(f"finding {no}: line {m['line']} is outside 1..{n}")
    return problems, counts


def verdict(counts) -> str:
    if counts["Critical"]:
        return f"BLOCKED ({counts['Critical']} Critical)"
    if counts["Major"]:
        return f"MERGE WITH OWNER YES ({counts['Major']} Major)"
    return "SAFE TO MERGE"


def main(argv=None, out=sys.stdout) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    t = sub.add_parser("triggers")
    t.add_argument("diff")
    li = sub.add_parser("lint")
    li.add_argument("findings")
    li.add_argument("--root", help="repo root, to check that each FILE:LINE exists")
    li.add_argument("--proof", action="store_true", help="refuse a Critical or Major without '| proof: ...'")
    args = p.parse_args(argv)
    try:
        text = read(args.diff if args.cmd == "triggers" else args.findings)
    except OSError as e:
        print(f"nothing was read: {e}", file=out)
        return 2
    if args.cmd == "triggers":
        diff_text = text
        hits = find_triggers(diff_text)
        if not hits:
            print(no_hit_text(diff_text), file=out)
        for area in sorted(hits):
            print(plain(f"{area}: " + "; ".join(sorted(hits[area])[:3])), file=out)
        if long_lines(diff_text):
            print(long_lines(diff_text), file=out)
        return 0
    problems, counts = lint(text, args.root, args.proof)
    for pr in problems:
        print(plain(pr), file=out)
    v = "NO VERDICT, see above" if problems and not (counts["Critical"] or counts["Major"]) else verdict(counts)
    print(f"{counts['Critical']} Critical, {counts['Major']} Major, {counts['Minor']} Minor: {v}", file=out)
    if problems:
        return 1
    return 4 if counts["Critical"] else 3 if counts["Major"] else 0


if __name__ == "__main__":
    sys.exit(main())
