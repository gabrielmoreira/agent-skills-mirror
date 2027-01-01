#!/usr/bin/env python3
"""What did this change quietly take away? For changes a coding agent made, before you merge them.

  git diff main...HEAD > change.diff
  python3 what_went_missing.py change.diff
  python3 what_went_missing.py change.diff --root .     also: is something that was removed still used in the project?

A review looks at what was added. This lists what was lost or loosened: tests that are gone, skipped or now expect another answer,
checks and limits that were removed, options such as a timeout that are gone from a call that stayed, errors that are swallowed, rules switched off, code that acts differently in a test, data
that is dropped, exports that disappeared and packages that are new.

A line that only moved to another place in the same diff is not listed. Every line is a question, not a verdict: some were
taken away on purpose. It reads text, so it cannot see wrong logic. It knows JavaScript, TypeScript, Python, SQL and common settings.
Use "-" to read from standard input. Standard library only.
Exit codes: 0 nothing found, 1 something to answer, 2 nothing was read.
"""
from __future__ import annotations

import argparse
import bisect
import difflib
import pathlib
import re
import sys
import unicodedata

SKIP_DIRS = {"node_modules", ".git", ".next", "dist", "build", "out", "coverage", ".venv", "venv", "__pycache__", "vendor"}
CODE = {".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts", ".py", ".vue", ".svelte"}
IS_TEST = re.compile(r"(?:^|/)(?:tests?|__tests__|e2e|spec|cypress)/|[._-](?:test|spec|cy)\.\w+$|(?:^|/)test_[^/]*\.py$|(?:^|/)conftest\.py$")
TEST_NAME = re.compile(r"\b(?:it|test|describe)(?:\.\w+)*\(\s*(['\"`])(.+?)\1|\bdef (test_\w+)\s*\(")
ASSERT = re.compile(r"\bexpect\(|\bassert\b|\bassert[A-Z]\w*\(|\bself\.assert\w+\(|\.should[.(]|\bt\.(?:is|deepEqual|true|throws)\(|pytest\.raises")
LOOSE = re.compile(r"\.toBeTruthy\(|\.toBeDefined\(|\.not\.toThrow\(|\.toBeFalsy\(|\bassertTrue\(|\bassertIsNotNone\(|expect\.anything\(|expect\.any\(|\bis not None\b|\.toBeGreaterThan(?:OrEqual)?\(")
CHECK = re.compile(
    r"\b(?:require|ensure|assert|verify|validate|check|authori[sz]e|authenticate|protect|enforce)[_A-Z]?\w*\(|\b(?:is|has|can)[_A-Z]\w*\(|\bDepends\(|@login_required|@permission"
    r"|\.(?:safeParse|parse|parseAsync|validate)\(|\bz\.\w+\(|\bpydantic\b|\b(?:user|owner|org|tenant|account|member|team|workspace)_?[iI]d\s*[:=]"
    r"|\bif\s*\(?\s*(?:!|not\b)[^)]*\)?\s*(?:\{|:|return|throw)|\b(?:rateLimit|ratelimit|rate_limit|limiter)\b|\bcsrf\b|\bsanitize\w*\(|\bescape\w*\(|timingSafeEqual|compare_digest|constructEvent", re.I)
LIMIT = re.compile(r"\b(?:max|min|limit|take|timeout|retries|attempts|ttl|expires?|maxAge|rate|size|threshold|coverage|branches|lines|statements|functions|price|amount|fee|tax|percent|discount|total|cents?)\w*", re.I)
NUMBER = re.compile(r"(?<![\w.])\d[\d_,]*(?:\.\d+)?")
SWALLOW = re.compile(r"catch\s*(?:\([^)]*\))?\s*\{\s*(?:/[/*][^\n]*)?\s*\}|\.catch\(\s*(?:\(\w*\)|\w+)\s*=>\s*(?:\{\s*\}|null|undefined|\[\]|false|0|''|\"\")\s*\)|except[^:\n]*:\s*pass\b|contextlib\.suppress\((?:Exception|BaseException)")
OFF = [("a lint or type rule is switched off", r"eslint-disable|@ts-ignore|@ts-nocheck|@ts-expect-error|#\s*type:\s*ignore|#\s*noqa|biome-ignore|\bas any\b|pylint:\s*disable"),
       ("the build no longer stops on errors", r"ignoreBuildErrors[\"']?\s*:\s*true|ignoreDuringBuilds[\"']?\s*:\s*true|\"strict\"\s*:\s*false|noImplicitAny[\"']?\s*:\s*false|continue-on-error:\s*true|--passWithNoTests|\|\|\s*true\b|--no-verify|allow_failure:\s*true"),
       ("a safety setting is switched off", r"rejectUnauthorized[\"']?\s*:\s*false|verify\s*=\s*False\b|NODE_TLS_REJECT_UNAUTHORIZED|disable row level security|Access-Control-Allow-Origin[\"']?\s*[,:=]\s*[\"']\*|csrf_exempt|dangerouslyAllow\w+[\"']?\s*:\s*true")]
CHEAT = re.compile(r"NODE_ENV\s*={2,3}\s*['\"]test|['\"]test['\"]\s*={2,3}\s*process\.env|PYTEST_CURRENT_TEST|JEST_WORKER_ID|process\.env\.(?:VITEST|JEST|CI)\b|\bimport\.meta\.vitest|sys\.modules.*pytest|os\.environ.*['\"](?:TESTING|CI)['\"]")
STUB = re.compile(r"\b(?:TODO|FIXME|HACK|XXX)\b|not implemented|NotImplementedError|placeholder|for now\b|in a real (?:app|implementation)|\bmock(?:ed)? (?:data|response|implementation)", re.I)
DROP = re.compile(r"\bdrop\s+(?:table|column|constraint|index|policy|schema)\b|\btruncate\b|\bdelete\s+from\s+[\w.\"]+\s*(?:;|$|[\"'`])|\bdrop\s+not\s+null\b|on\s+delete\s+cascade|onDelete:\s*['\"]?cascade|\.deleteMany\(\s*(?:\{\s*\})?\s*\)|\.dropTable\(|\.dropColumn\(|\brevoke\b", re.I)
OPTION = re.compile(r"\b(?P<name>\w*timeout\w*|take|limit|max(?:_\w+|[A-Z]\w*)?|where|user_?id|verify|http_?only|secure|same_?site|retries|signal)\s*"
                    r"(?:(?<![=!<>])[:=](?![=>])\s*(?P<value>[^\s,;(){}\[\]]+(?:\([^()]*\))?)?|(?=[,}]))", re.I)
TYPE = re.compile(r"(?:string|number|boolean|bool|int|float|str|any|unknown|Optional|Date)\b")
EXPORT = re.compile(r"^\s*export\s+(?:default\s+)?(?:async\s+)?(?:function\s*\*?|const|let|class|type|interface|enum)\s+(\w+)|^(?:async\s+)?def\s+([a-z]\w*)\s*\(|^class\s+(\w+)")
COMMENT = re.compile(r"^\s*(?://|#(?!\s*(?:type|noqa))|--|/\*|\*)")

CLOSED_COMMENT = re.compile(r"^\s*(?:/\*.*?\*/|\*/)")
LONG_LINE = 2000  # a minified file; comparing such lines takes minutes and says little


def is_comment(text):
    """Nothing but a comment? Code behind a closed /* */ counts as code."""
    while (m := CLOSED_COMMENT.match(text)):
        text = text[m.end():]
        if not text.strip():
            return True
    return COMMENT.match(text) is not None


class Line:
    __slots__ = ("file", "no", "text", "block", "short", "bits")

    def __init__(self, file, no, text, block=0):
        self.file, self.no, self.text, self.block = file, no, text, block  # block: lines changed together, with no unchanged line between
        self.short, self.bits = squash(text), None


def squash(text):
    return re.sub(r"\s+", " ", text).strip().rstrip(",;")


def letters(line):
    """The letters of a line as one number: a bit for the first "a", another for the second "a" and so on."""
    if line.bits is None:
        seen, line.bits = {}, 0
        for ch in line.short:
            seen[ch] = seen.get(ch, 0) + 1
            line.bits |= 1 << BITS.setdefault((ch, seen[ch]), len(BITS))
    return line.bits


BITS = {}


def read_diff(text):
    """{file: ([removed Line], [added Line])}, [renamed or binary notes]. Line numbers count in the old file for removed lines."""
    files, name, old, a, b, left_old, left_new, block = {}, None, None, 0, 0, 0, 0, 0
    clean = lambda s: re.sub(r"^[abciw]/", "", s.strip().split("\t")[0].strip('"'))
    for raw in text.split("\n"):
        raw = raw.rstrip("\r")
        if left_old > 0 or left_new > 0:
            if raw.startswith("-"):
                files[name][0].extend(Line(name, a, part, block) for part in raw[1:].splitlines() or [""])
                a, left_old = a + 1, left_old - 1
                continue
            if raw.startswith("+"):
                files[name][1].extend(Line(name, b, part, block) for part in raw[1:].splitlines() or [""])
                b, left_new = b + 1, left_new - 1
                continue
            if raw.startswith("\\"):
                continue
            if raw.startswith(" ") or not raw:
                block += 1
                a, b, left_old, left_new = a + 1, b + 1, left_old - 1, left_new - 1
                continue
            left_old = left_new = 0
        if raw.startswith("--- "):
            old = clean(raw[4:])
        elif raw.startswith("+++ "):
            new = clean(raw[4:])
            name = old if new == "/dev/null" else new
            files.setdefault(name, ([], []))
        elif (m := re.match(r"@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@", raw)) and name:
            a, b, block = int(m[1]), int(m[3]), block + 1
            left_old, left_new = int(m[2] or 1), int(m[4] or 1)
    return files


def both(old, new):
    """Old and new side by side, from just before the place where they part."""
    a, b = squash(old), squash(new)
    same = next((i for i, (p, q) in enumerate(zip(a, b)) if p != q), min(len(a), len(b)))
    start = max(0, same - 30) if max(len(a), len(b)) > 60 else 0
    cut = lambda t: ("..." if start else "") + t[start:start + 60] + ("..." if len(t) > start + 60 else "")
    return f"{cut(a)}  ->  {cut(b)}"


class Pool:
    """Lines to compare with, each text once, sorted by length."""

    def __init__(self, lines):
        once = {}
        for at, x in enumerate(lines):
            once.setdefault(x.short, (len(x.short), letters(x), at, x))
        self.rows = sorted(once.values(), key=lambda row: row[0])
        self.sizes = [row[0] for row in self.rows]


COUNT = getattr(int, "bit_count", lambda n: bin(n).count("1"))


def closest(line, pool):
    """The added line that most looks like the removed one, or None. The first of equals.

    Comparing two lines is slow. The letters they share give the most that the comparison can come to, so the likely ones go first
    and the rest is left out as soon as none of them can win."""
    pool = pool if isinstance(pool, Pool) else Pool(pool)
    mine, size, best, score, first = letters(line), len(line.short), None, 0.6, None
    near = pool.rows[bisect.bisect_left(pool.sizes, size * 0.42):bisect.bisect_right(pool.sizes, size * 2.34)]
    most = [(-2.0 * n / (size + long), at, other) for long, bits, at, other in near if (n := COUNT(mine & bits)) > 0.299 * (size + long)]
    for bound, at, other in sorted(most, key=lambda row: row[:2]):
        if -bound < score:
            break
        r = difflib.SequenceMatcher(None, line.short, other.short).ratio()
        if r > score or r == score and first is not None and at < first:
            best, score, first = other, r, at
    return best


def options_gone(minus, plus):
    """[(removed Line, option)]: a named option such as timeout=10 that is gone from a call that is still there."""
    out, blocks, added = [], {}, {}
    for x in minus:
        blocks.setdefault(x.block, []).append(x)
    for x in plus:
        added.setdefault(x.block, []).append(x.text)
    for block in sorted(blocks):
        now, known = "\n".join(added.get(block, ())), {}

        def still(rx):
            if rx not in known:
                known[rx] = bool(re.search(rx, now))
            return known[rx]

        # What stands open at this point of the removed text: the names before each open bracket, the last { or } and how many of each.
        opened, last, braces, tail = [], "", 0, ""
        for x in blocks[block]:
            found, at = [] if is_comment(x.text) else list(OPTION.finditer(x.text)), 0
            for m in found + [None]:
                end = m.start() if m else len(x.text)
                for i in range(at, end):
                    ch = x.text[i]
                    if ch == "(":
                        name = re.search(r"(\w+)$", (tail + x.text[:i] if i < 300 else x.text[i - 300:i]).rstrip())
                        opened.append(name and name[1])
                    elif ch == ")" and opened:
                        opened.pop()
                    elif ch in "{}":
                        last, braces = ch, braces + (1 if ch == "{" else -1)
                at = end
                if not m:
                    break
                if m["value"] is None:
                    inside = opened and last == "{"  # { signal } is short for { signal: signal }
                else:  # alone on its line: the call stands in a line that did not change
                    alone = not x.text[:end].strip() and braces <= 0
                    inside = opened or alone and (x.text.rstrip().endswith(",") or ":" in m[0] and re.match(r"[\d\"'`]|true\b|false\b", m["value"]))
                stays = not opened or opened[-1] and still(rf"\b{re.escape(opened[-1])}\s*\(")
                if inside and stays and not TYPE.match(m["value"] or "") and not still(rf"\b{re.escape(m['name'])}\b"):
                    out.append((x, m[0].strip()))
            tail = (tail + x.text + "\n")[-300:]
    return out


def find(files):
    """[(kind, Line, what)] in the order of the kinds."""
    out = []
    everywhere = {x.short for _, plus in files.values() for x in plus}
    names_now = {m[2] or m[3] for _, plus in files.values() for x in plus for m in TEST_NAME.finditer(x.text)}
    exports_now = {next(g for g in m.groups() if g) for _, plus in files.values() for x in plus if (m := EXPORT.match(x.text))}
    say = lambda kind, line, what: out.append((kind, line, what))
    for name, (minus, plus) in files.items():
        suffix = pathlib.PurePosixPath(name).suffix.lower()
        base = pathlib.PurePosixPath(name).name
        if suffix in (".md", ".mdx", ".txt", ".rst", ".svg", ".csv") or base in ("package-lock.json", "pnpm-lock.yaml", "yarn.lock", "poetry.lock", "uv.lock", "bun.lock"):
            continue
        test = bool(IS_TEST.search(name))
        gone = [x for x in minus if x.short and x.short not in everywhere]
        fresh = [x for x in plus if x.short]
        was = {x.short for x in minus}
        new = [x for x in fresh if x.short not in was]
        new_text = "\n".join(x.short for x in new)
        pool = Pool(new) if suffix in CODE or suffix in (".sql", ".prisma") else new
        limits_now = {NUMBER.sub("#", x.short) for x in new}
        if test:
            lost_names, new_tests = set(), [y for y in new if TEST_NAME.search(y.text)]
            for x in gone:
                for m in TEST_NAME.finditer(x.text):
                    title = m[2] or m[3]
                    if title not in names_now:
                        twin = closest(x, new_tests)
                        if not twin:
                            lost_names.add(title)
                            say("TESTS", x, f"this test is gone: \"{title[:70]}\"")
            for x in new:
                if re.search(r"\b(?:it|test|describe)\.(?:skip|todo|fixme)\b|\bx(?:it|describe|test)\(|mark\.(?:skip|xfail)|unittest\.skip|\bt\.skip\(", x.text):
                    say("TESTS", x, "this test is skipped now")
                elif re.search(r"\b(?:it|test|describe)\.only\(", x.text):
                    say("TESTS", x, "only this test runs, the others in the file do not")
            asserts_gone, asserts_new = [x for x in gone if ASSERT.search(x.text)], [x for x in new if ASSERT.search(x.text)]
            used = set()
            for x in asserts_gone:
                y = closest(x, [z for z in asserts_new if id(z) not in used])
                if y:
                    used.add(id(y))
                    if LOOSE.search(y.text) and not LOOSE.search(x.text):
                        say("TESTS", y, f"expects less than before: {both(x.text, y.text)}")
                    else:
                        say("TESTS", y, f"expects another answer: {both(x.text, y.text)}")
            more = len(asserts_gone) - len(asserts_new)
            if more > 0 and not lost_names:
                say("TESTS", asserts_gone[0], f"{more} fewer check{'' if more == 1 else 's'} (expect or assert) in this file")
        elif suffix in CODE or suffix in (".sql", ".prisma"):
            for x in gone:
                if is_comment(x.text) or re.match(r"\s*(?:import|from)\b", x.text):
                    continue
                test_of = re.search(r"\bif\s*(\([^{;]*?\)|not [^:]+)", x.text)
                if test_of and squash(test_of[1]) in new_text:
                    continue  # the same question is still asked, only the answer to it changed
                stops = re.search(r"^\s*(?:throw|raise)\b", x.text)
                y = closest(x, pool) if stops or CHECK.search(x.text) else None
                if CHECK.search(x.text) and not (y and CHECK.search(y.text) and len(CHECK.findall(y.text)) >= len(CHECK.findall(x.text))):
                    say("CHECKS", x, f"a check is gone: {x.short[:90]}")
                elif stops and not y:
                    say("ERRORS", x, f"no longer stops here: {x.short[:80]}")
            if suffix in CODE:
                listed = {id(x) for k, x, _ in out if k == "CHECKS"}
                for x, option in options_gone(minus, plus):
                    if not (id(x) in listed and re.match(r"where|user_?id", option, re.I)):  # that line is already there as a check
                        say("OPTIONS", x, f"option gone: {option[:80]}")
        if not test:
            for x in gone:
                if not LIMIT.search(x.text) or NUMBER.sub("#", x.short) not in limits_now:
                    continue
                y = closest(x, pool)
                a, b = NUMBER.findall(x.text), NUMBER.findall(y.text) if y else []
                if y and a != b and len(a) == len(b) and NUMBER.sub("#", x.short) == NUMBER.sub("#", y.short):
                    say("NUMBERS", y, f"{x.short[:60]}  ->  {', '.join(q for p, q in zip(a, b) if p != q)}")
        body = "\n".join(x.text for x in fresh)
        spots, at = [], 0
        for x in fresh:
            spots.append((at, x))
            at += len(x.text) + 1
        if suffix in CODE:
            starts = [a0 for a0, _ in spots]
            for m in SWALLOW.finditer(body):
                x = spots[bisect.bisect_right(starts, m.start()) - 1][1]
                if x.short not in was:
                    say("ERRORS", x, f"an error is swallowed: {squash(m[0])[:70]}")
        for x in new:
            for what, rx in OFF:
                if re.search(rx, x.text, re.I if "safety" in what else 0):
                    say("RULES", x, f"{what}: {x.short[:80]}")
                    break
            if not test and suffix in CODE and CHEAT.search(x.text):
                say("RULES", x, f"acts differently in a test: {x.short[:80]}")
            if DROP.search(x.text) and not is_comment(x.text) and (suffix in CODE or suffix in (".sql", ".prisma")) and not test:
                say("DATA", x, f"takes data, a rule or a right away: {x.short[:80]}")
            if not test and suffix in CODE and STUB.search(x.text):
                say("UNFINISHED", x, x.short[:90])
        for x in gone:
            if suffix in CODE and not test and (m := EXPORT.match(x.text)):
                fn = next(g for g in m.groups() if g)
                if fn not in exports_now:
                    say("EXPORTS", x, fn)
        if base == "package.json" or re.fullmatch(r"requirements[\w-]*\.txt|pyproject\.toml", base):
            rx = r'^\s*"(@?[\w./-]+)"\s*:\s*"(?:[\^~>=<*]|\d|npm:|latest|workspace)' if base == "package.json" else r'^\s*"?([A-Za-z][\w.-]*)(?:\[[\w,]+\])?\s*(?:[=<>~!]=|$)'
            before = {m[1] for x in minus if (m := re.match(rx, x.text))}
            for x in new:
                m = re.match(rx, x.text)
                if m and m[1] not in before and m[1] not in ("version", "node", "npm", "name"):
                    say("PACKAGES", x, m[1])
    return out


ASK = {"TESTS": "Was the code wrong, or the test?", "CHECKS": "Who does this check now?", "ERRORS": "Who will notice when it fails?",
       "OPTIONS": "What happens without it?", "NUMBERS": "Who decided the new number?", "RULES": "What was the error that this hides?", "DATA": "Is there a copy, and does running code still need it?",
       "EXPORTS": "Does anything still use it?", "UNFINISHED": "Is this done?", "PACKAGES": "Does it exist, is it the one you mean and who makes it? Agents invent names"}


def users(root, names):
    """{name: [file:line]} in the project, for names that were removed."""
    found = {n: [] for n in names}
    if not names:
        return found, 0
    rx, count = re.compile(r"\b(" + "|".join(map(re.escape, names)) + r")\b"), 0
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root)
        if p.suffix not in CODE or set(rel.parts[:-1]) & SKIP_DIRS or not p.is_file():
            continue
        try:
            text = p.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        count += 1
        for no, line in enumerate(text.splitlines(), 1):
            if not is_comment(line):
                for m in rx.finditer(line):
                    found[m[1]].append(f"{rel.as_posix()}:{no}")
    return found, count


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("diff")
    ap.add_argument("--root", help="project folder after the change, to look for uses of what was removed")
    args = ap.parse_args(argv)
    try:
        text = sys.stdin.read() if args.diff == "-" else pathlib.Path(args.diff).read_bytes().decode("utf-8-sig", "replace")
        root = pathlib.Path(args.root) if args.root else None
        if root and not root.is_dir():
            raise OSError(f"no folder {root}")
    except OSError as e:
        print(f"NOTHING READ: {e}")
        return 2
    files = read_diff(text)
    minus, plus = sum(len(a) for a, _ in files.values()), sum(len(b) for _, b in files.values())
    if not minus + plus:
        print("NOTHING READ: no changed line in this diff. Make it with: git diff main...HEAD > change.diff")
        return 2
    long = sum(len(x.text) > LONG_LINE for pair in files.values() for lines in pair for x in lines)
    found = find({f: tuple([x for x in lines if len(x.text) <= LONG_LINE] for lines in pair) for f, pair in files.items()})
    if root:
        where, count = users(root, sorted({w for k, _, w in found if k == "EXPORTS"}))
        kept = []
        for k, line, what in found:
            if k == "EXPORTS":
                spots = where[what]
                kept.append((k, line, f"{what} is gone" + (f" and still used in {', '.join(spots[:4])}" + (f" and {len(spots) - 4} more" if len(spots) > 4 else "") if spots else f", no use left in {count} files")))
            else:
                kept.append((k, line, what))
        found = kept
    else:
        found = [(k, x, f"{w} is gone. Add --root to see who still uses it" if k == "EXPORTS" else w) for k, x, w in found]
    print(f"{len(files)} files, {plus} lines added, {minus} removed\n")
    for kind in ASK:
        rows = sorted({(x.file, x.no, w) for k, x, w in found if k == kind})
        if rows:
            print(f"{kind}. {ASK[kind]}")
            for file, no, what in rows:
                print("  " + "".join(ch for ch in f"{file}:{no}  {what}" if unicodedata.category(ch) not in ("Cc", "Cf")))
            print()
    n = len({(k, x.file, x.no, w) for k, x, w in found})
    if not n:
        print("Nothing on the list was taken away or loosened.")
    else:
        print(f"{n} to answer. On purpose is a fine answer, if the change says so.")
    if long:
        print(f"Not looked at: {long} line{'' if long == 1 else 's'} of more than {LONG_LINE:,} characters, as in a minified file.")
    print("Not seen: wrong logic, changes in other languages and anything outside this diff. Now read what was added.")
    return 1 if n else 0


if __name__ == "__main__":
    sys.exit(main())
