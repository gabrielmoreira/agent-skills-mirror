#!/usr/bin/env python3
"""Open a database backup before you need it: is it whole, what is in it and what would you lose?

  python3 backup_check.py backup.sql                       also .sql.gz, and .db or .sqlite files
  python3 backup_check.py backup.sql --live counts.csv     compare with the live row counts (query: references/restore-test.md)
  python3 backup_check.py backup.sql --restore             also load it into a new database on THIS machine and count again

Reads plain dumps of Postgres (pg_dump), MySQL or MariaDB (mysqldump) and SQL exports made of INSERT lines, such as Cloudflare D1.
Without --restore nothing is run. --restore needs Postgres installed and running here. It only makes a new database with today's date
in its name, refuses any server on another machine and never drops anything: it prints the line that removes the copy.
A backup can hold commands. So psql never reads a part of the file that holds a backslash as its own script, and the file runs
as a new role that is no superuser. Owners and default rights in the file are left out. What only a superuser may do (some
extensions, event triggers) stops the restore: read that line and restore by hand.
The age comes from columns named created, inserted, updated or modified. No row content is printed. Standard library only. Exit codes: 0 no FAIL, 1 at least one FAIL, 2 nothing was checked.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import gzip
import os
import pathlib
import re
import sqlite3
import subprocess
import sys
import time
import unicodedata
from collections import Counter

NAME = r'((?:"[^"]+"|`[^`]+`|[\w$]+)(?:\.(?:"[^"]+"|`[^`]+`|[\w$]+))?)'
TOKEN = re.compile(r"'(?:[^'\\]|\\.|'')*'|[();]", re.S)
TOKEN_PG = re.compile(r"[eE]'(?:[^'\\]|\\.|'')*'|'(?:[^']|'')*'|[();]", re.S)
WHEN = re.compile(r"(?:^|_|last|date|row)(?:created|inserted|updated|modified)(?:_?(?:at|on|date|time|timestamp|ts|utc))?$", re.I)
LEFT_OUT = re.compile(rb"(?:ALTER .+ OWNER TO .+;|ALTER DEFAULT PRIVILEGES .+;|COMMENT ON EXTENSION .+;|CREATE SCHEMA public;|\\(?:un)?restrict \w+)\s*$")
STAMP = re.compile(r"(\d{4}-\d\d-\d\d)(?:[ T](\d\d:\d\d)(?::\d\d(?:\.\d+)?)?(?:([+-])(\d\d):?(\d\d)?)?)?")
OPEN_ROLES = r"\b(?:PUBLIC|anon|authenticated)\b"


def clean(text):
    """Text from a file on the screen: no control codes and no invisible characters."""
    return "".join(c for c in str(text) if unicodedata.category(c) not in ("Cc", "Cf", "Cs"))


def plain(name):
    return re.sub(r'["`]', "", name)


class Dump:
    def __init__(self):
        self.rows, self.tables, self.newest = Counter(), [], ("", "", "")
        self.maker, self.ended, self.bad_line = "", False, 0
        self.rls, self.open_grants, self.grants, self.refs, self.extensions = set(), set(), 0, set(), []
        self.triggers = self.policies = self.functions = 0
        self.unsafe = []

    def stamp(self, table, column, text, limit):
        m = STAMP.match(text)
        if m:
            t = f"{m[1]} {m[2] or '00:00'}"
            if m[3]:  # to UTC
                try:
                    off = dt.timedelta(hours=int(m[4]), minutes=int(m[5] or 0)) * (1 if m[3] == "+" else -1)
                    t = (dt.datetime.strptime(t, "%Y-%m-%d %H:%M") - off).strftime("%Y-%m-%d %H:%M")
                except ValueError:
                    return
            if self.newest[0] < t <= limit:
                self.newest = (t, table, column)


def quote_after(line, inside, escapes):
    """(the kind of quote that is still open after this line or "", whether a ; stands outside quotes). Kinds: ' and \\ (with escapes)."""
    i, ended = 0, False
    while True:
        if inside:
            i = re.compile(r"(?:[^'\\]|\\.|'')*" if inside == "\\" else r"(?:[^']|'')*", re.S).match(line, i).end()
            if i >= len(line) or line[i] != "'":
                return inside, ended
            inside, i = "", i + 1
        m = re.compile(r"[eE]?'|;").search(line, i)
        if not m:
            return "", ended
        i = m.end()
        if m[0] == ";":
            ended = True
        else:
            inside = "\\" if escapes or len(m[0]) == 2 else "'"


def read_sql(lines, now):
    d, limit = Dump(), (now + dt.timedelta(days=1)).strftime("%Y-%m-%d %H:%M")
    copy = None          # (table, number of columns, [(index, name) of time columns])
    dollar = None        # inside a function body
    held, quote, ended, mysql, columns = [], "", False, False, {}
    creating = None
    for no, line in enumerate(lines, 1):
        if copy:
            if line.rstrip("\r\n") == "\\.":
                copy = None
                continue
            cells = line.rstrip("\n").split("\t")
            if len(cells) != copy[1]:
                d.bad_line = d.bad_line or no
            d.rows[copy[0]] += 1
            for i, c in copy[2]:
                if i < len(cells):
                    d.stamp(copy[0], c, cells[i], limit)
            continue
        if held:
            held.append(line)
        elif dollar:
            if dollar in line:
                dollar = None
            continue
        elif re.match(r"\s*INSERT\s+(?:IGNORE\s+)?INTO\s", line, re.I):
            held, quote, ended = [line], "", False
        if held:
            rx = TOKEN if mysql else TOKEN_PG
            quote, more = quote_after(line, quote, mysql)
            ended = ended or more
            if quote or not ended:
                continue
            held = "".join(held)
            m = re.match(rf"\s*INSERT\s+(?:IGNORE\s+)?INTO\s+{NAME}\s*(\([^)]*\))?\s*(?:OVERRIDING \w+ VALUE\s*)?VALUES", held, re.I)
            if m:
                table, depth, start = plain(m[1]), 0, m.end()
                names = [plain(c.strip()) for c in m[2][1:-1].split(",")] if m[2] else columns.get(table, [])
                whens = [(i, c) for i, c in enumerate(names) if WHEN.search(c)]
                begin = 0
                for t in rx.finditer(held, start):
                    if t[0] == "(":
                        depth += 1
                        if depth == 1:
                            d.rows[table] += 1
                            begin = t.end()
                    elif t[0] == ")":
                        depth -= 1
                        if depth == 0 and whens:
                            row = re.findall(r"'((?:[^'\\]|\\.|'')*)'|([^,']+)(?=,|$)", held[begin:t.start()])
                            for i, c in whens:
                                if i < len(row):
                                    d.stamp(table, c, row[i][0], limit)
            held = []
            continue
        if line.startswith("--"):
            if m := re.search(r"(?:Dumped by (pg_dump version [\d.]+)|(MySQL dump [\d.]+)|(MariaDB dump [\d.]+))", line):
                d.maker, mysql = m[1] or m[2] or m[3], bool(m[2] or m[3])
            if re.search(r"database dump complete|Dump completed", line):
                d.ended = True
            continue
        if m := re.match(rf"COPY {NAME} (?:\((.*)\) )?FROM stdin;", line):
            cols = [plain(c.strip()) for c in (m[2] or "").split(",")]
            copy = (plain(m[1]), len(cols), [(i, c) for i, c in enumerate(cols) if WHEN.search(c)])
            d.rows[copy[0]] += 0
            continue
        if creating is not None:
            if c := re.match(r"\s+[\"`]?(\w+)[\"`]?\s", line):
                if c[1].upper() not in ("CONSTRAINT", "PRIMARY", "UNIQUE", "KEY", "FOREIGN", "CHECK", "INDEX"):
                    columns[creating].append(c[1])
            if re.search(r"\)[^,]*;", line):
                creating = None
        if m := re.match(rf"\s*CREATE (?:UNLOGGED )?TABLE (?:IF NOT EXISTS )?{NAME}", line, re.I):
            table = plain(m[1])
            d.tables.append(table)
            columns[table] = []
            creating = None if re.search(r"\)[^,]*;\s*$", line) else table
            if creating is None:
                columns[table] = re.findall(r"[(,]\s*[\"`]?(\w+)[\"`]?\s", line)
        for m in re.finditer(rf"REFERENCES {NAME}", line, re.I):
            d.refs.add(plain(m[1]))
        if m := re.match(rf"\s*ALTER TABLE (?:ONLY )?{NAME} (?:ENABLE|FORCE) ROW LEVEL SECURITY", line, re.I):
            d.rls.add(plain(m[1]))
        if m := re.match(rf"\s*GRANT .+ ON (?:TABLE )?{NAME} TO (.+);", line, re.I):
            d.grants += 1
            if re.search(OPEN_ROLES, m[2]):
                d.open_grants.add(plain(m[1]))
        if m := re.match(r'\s*CREATE EXTENSION (?:IF NOT EXISTS )?"?([\w-]+)', line, re.I):
            d.extensions.append(m[1])
        d.triggers += bool(re.match(r"\s*CREATE (?:CONSTRAINT )?TRIGGER\b", line, re.I))
        d.policies += bool(re.match(r"\s*CREATE POLICY\b", line, re.I))
        d.functions += bool(re.match(r"\s*CREATE (?:OR REPLACE )?(?:FUNCTION|PROCEDURE)\b", line, re.I))
        if re.match(r"\\(?!\.|restrict\b|unrestrict\b)", line) or re.match(r"\s*(?:CREATE|DROP|ALTER) (?:DATABASE|ROLE|USER)\b", line, re.I):
            d.unsafe.append(f"line {no}: {line.split()[0][:12]} {' '.join(line.split()[1:2])[:20]}")
        marks = re.findall(r"\$\w*\$", line)
        if len(marks) % 2:
            dollar = marks[-1]
    if copy or held:
        d.ended = False
    return d


def read_sqlite(path, now):
    d = Dump()
    con = sqlite3.connect(f"{pathlib.Path(path).resolve().as_uri()}?mode=ro", uri=True)
    try:
        d.maker = "SQLite file"
        d.ended = con.execute("pragma integrity_check").fetchone()[0] == "ok"
        limit = (now + dt.timedelta(days=1)).strftime("%Y-%m-%d %H:%M")
        for (t,) in con.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%'").fetchall():
            q = '"' + t.replace('"', '""') + '"'
            d.tables.append(t)
            d.rows[t] = con.execute(f"select count(*) from {q}").fetchone()[0]
            for col in [r[1] for r in con.execute(f"pragma table_info({q})") if WHEN.search(r[1])]:
                c = '"' + col.replace('"', '""') + '"'
                for (v,) in con.execute(f"select max({c}) from {q} where typeof({c})='text'"):
                    d.stamp(t, col, str(v), limit)
    finally:
        con.close()
    return d


def read_live(path):
    text = pathlib.Path(path).read_text(encoding="utf-8-sig")
    rows = [r for r in csv.reader(text.splitlines(), delimiter="|" if "|" in text and "," not in text.splitlines()[0] else ",") if len(r) >= 2]
    out = {}
    for r in rows:
        n = re.sub(r"[ ,_']", "", r[1])
        if n.isdigit():
            out[plain(r[0].strip())] = int(n)
    if not out:
        raise ValueError(f"no line with a table and a number in {path}")
    return out


def same(name, counts):
    """public.orders and orders are the same table."""
    if name in counts:
        return name
    short = name.split(".")[-1]
    hits = [k for k in counts if k.split(".")[-1] == short and ("." not in k or "." not in name)]
    return hits[0] if len(hits) == 1 else None


class Stopped(Exception):
    pass


def psql(env, name, *args, data=b""):
    r = subprocess.run(["psql", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", name, *args], env=env, input=data, capture_output=True)
    if r.returncode:
        raise Stopped(r.stderr.decode("utf-8", "replace"))
    return r.stdout.decode("utf-8", "replace").strip()


def load(f, env, name):
    """Give the file to the server without psql acting on a line of it. A part with no backslash holds no command for psql.
    A part with one goes to the server as it is (-c). Rows go in as the answer to their own COPY."""
    part, size, slash = [], 0, False

    def send():
        nonlocal part, size, slash
        text, held = b"".join(part), slash
        part, size, slash = [], 0, False
        if not held:
            psql(env, name, data=text)
        elif len(text) > 120_000:
            raise Stopped("ERROR: a part with a backslash is too long to send in one piece")
        else:
            psql(env, name, "-c", b"\n" + text)  # psql takes -c for its own command only when the backslash comes first

    def add(lines):
        nonlocal size, slash
        more, held = sum(map(len, lines)), any(b"\\" in ln for ln in lines)
        if part and size + more > (60_000 if slash or held else 8_000_000):
            send()
        part.extend(lines)
        size, slash = size + more, slash or held

    thing = []
    for line in f:
        if LEFT_OUT.match(line):
            continue
        if m := re.match(rb"SET client_encoding = '([\w-]+)';", line):
            env["PGCLIENTENCODING"] = m[1].decode("ascii", "replace")
        if re.match(rb"COPY .+ FROM stdin;\s*$", line):
            add(thing)
            thing = []
            send()
            with subprocess.Popen(["psql", "-X", "-q", "-d", name, "-c", line], env=env, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE) as proc:
                for row in f:
                    if row.rstrip(b"\r\n") == b"\\.":
                        break
                    try:
                        proc.stdin.write(row)
                    except BrokenPipeError:
                        break
                try:
                    proc.stdin.close()
                except BrokenPipeError:
                    pass
                proc.stdin = None
                err = proc.communicate()[1]
            if proc.returncode:
                raise Stopped(err.decode("utf-8", "replace"))
            continue
        if line.startswith((b"-- Name: ", b"-- Data for Name: ", b"INSERT INTO ")):
            add(thing)
            thing = []
        thing.append(line)
    add(thing)
    send()


def restore(path, d, say):
    env = {k: v for k, v in os.environ.items() if k not in ("PGHOSTADDR", "PGSERVICE", "PGSERVICEFILE", "PGDATABASE", "DATABASE_URL", "PGOPTIONS")}
    host = env.get("PGHOST", "")
    if host and not host.startswith("/") and host not in ("localhost", "127.0.0.1", "::1"):
        say("FAIL", "not restored: PGHOST names another machine. This only restores here")
        return
    if d.unsafe:
        say("FAIL", f"not restored: the file switches databases, changes roles or runs commands ({d.unsafe[0]}). Read it, then restore by hand")
        return
    name = "restore_test_" + dt.datetime.now().strftime("%Y%m%d_%H%M%S_") + os.urandom(2).hex()
    word, failed = os.urandom(16).hex(), ""
    try:
        made = subprocess.run(["createdb", name], env=env, capture_output=True, text=True)
        if made.returncode:
            say("FAIL", "not restored: " + (made.stderr.strip().splitlines() or ["createdb failed"])[0][:160])
            return
        # The file runs as a role that is no superuser: such a role cannot start programs, read files or reach another database.
        limited = dict(env, PGUSER=name, PGPASSWORD=word, PGOPTIONS="-c search_path= -c check_function_bodies=false -c row_security=off -c client_min_messages=warning -c xmloption=content")
        try:
            psql(env, name, data=f"CREATE ROLE {name} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE BYPASSRLS PASSWORD '{word}'; "
                 f"ALTER DATABASE {name} OWNER TO {name}; ALTER SCHEMA public OWNER TO {name};".encode())
            try:
                psql(limited, name, "-c", "select 1")
            except Stopped:  # many Linux servers let only the user of the same name in by the socket
                limited["PGHOST"] = "localhost"
                psql(limited, name, "-c", "select 1")
        except Stopped as e:
            print(f"        An empty database {name} was made. Remove it: dropdb {name}; dropuser --if-exists {name}")
            say("FAIL", "not restored: no role without superuser rights could be made or used: " + str(e).strip()[:160])
            return
        start = time.monotonic()
        try:
            with (gzip.open if str(path).endswith(".gz") else open)(path, "rb") as f:
                load(f, limited, name)
        except Stopped as e:
            failed = str(e) or "ERROR: psql gave no reason"
        except (EOFError, OSError, ValueError) as e:
            failed = f"ERROR: the file could not be read to its end: {e}"
        took = time.monotonic() - start
    except FileNotFoundError as e:
        say("FAIL", f"not restored: {e.filename} is not installed here")
        return
    print(f"        The copy is the database {name}. Remove it yourself when you are done: dropdb {name}; dropuser {name}")
    if failed:
        first = next((ln for ln in failed.splitlines() if "ERROR" in ln or "FATAL" in ln), failed.strip()[:160])
        first = first[max(first.find("ERROR"), first.find("FATAL"), 0):][:160]
        role = re.search(r'role "([\w-]+)" does not exist', first)
        rights = re.search(r"permission denied|must be (?:superuser|owner)", first)
        say("FAIL", f"the restore stops after {took:.1f} s: {first}" + (f". Make the role on this machine first: createuser --no-login {role[1]}" if role else "")
            + (". The file runs without superuser rights here. Read that line in the file, then restore by hand" if rights else ""))
        return
    wrong = []
    for t, n in d.rows.items():
        q = ".".join('"' + p.replace('"', '""') + '"' for p in t.split("."))
        try:
            found = psql(limited, name, "-c", f"select count(*) from {q}")
        except Stopped:
            found = "missing"
        if found != str(n):
            wrong.append(f"{t} ({found}, the file has {n})")
    if wrong:
        say("FAIL", "restored with other counts: " + ", ".join(wrong[:5]))
    else:
        say("ok", f"restored in {took:.1f} seconds, all {len(d.rows)} tables have the rows of the file")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("backup")
    ap.add_argument("--live", help="CSV with table and rows from the live database")
    ap.add_argument("--restore", action="store_true", help="load it into a new local Postgres database and count")
    ap.add_argument("--now", help="date and time in UTC to compare with, YYYY-MM-DDTHH:MM (default: now)")
    args = ap.parse_args(argv)
    path = pathlib.Path(args.backup)
    count = Counter()

    def say(level, text):
        count[level] += 1
        print(f"  {level:<5} {clean(text)}")
    try:
        now = dt.datetime.strptime(args.now.replace("T", " "), "%Y-%m-%d %H:%M") if args.now else dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
        live = read_live(args.live) if args.live else None
        if not path.is_file():
            raise ValueError(f"no file {path}")
        if not path.stat().st_size:
            raise ValueError(f"{path} is empty: 0 bytes. The backup job makes a file and puts nothing in it")
        head = path.open("rb").read(16)
        if head.startswith(b"PGDMP"):
            raise ValueError("this is pg_dump's packed format. Turn it into text first, it changes nothing: pg_restore -f backup.sql " + path.name)
        cut = False
        if head.startswith(b"SQLite format 3"):
            d = read_sqlite(path, now)
        else:
            def lines():
                nonlocal cut
                f = gzip.open(path, "rt", encoding="utf-8", errors="replace", newline="\n") if head[:2] == b"\x1f\x8b" else open(path, encoding="utf-8", errors="replace", newline="\n")
                with f:
                    try:
                        yield from f
                    except (EOFError, gzip.BadGzipFile, OSError):
                        cut = True
            d = read_sql(lines(), now)
            if cut:
                d.ended = False
    except (OSError, ValueError, UnicodeDecodeError, sqlite3.DatabaseError) as e:
        print(f"NOT CHECKED: {e}")
        return 2
    if not d.tables and not d.rows:
        print(f"NOT CHECKED: no table found in {path.name}. Is it a database backup?")
        return 2
    total = sum(d.rows.values())
    print(f"{path.name}, {path.stat().st_size:,} bytes" + (f", {d.maker}" if d.maker else ""))
    if d.ended:
        say("ok", "whole: it has its proper end")
    elif d.maker or cut:
        say("FAIL", "cut off: the end is missing. A restore stops in the middle" if d.maker != "SQLite file" else "damaged: SQLite's own check fails")
    else:
        say("LOOK", "this kind of export has no end mark, so a cut-off file cannot be told from a whole one. Compare with --live")
    if d.bad_line:
        say("FAIL", f"line {d.bad_line} has another number of columns than its table")
    if not total:
        say("FAIL", f"{len(d.tables)} tables and not one row: only the shape was saved. `supabase db dump` does that unless you add --data-only")
    print(f"\n  {'table':<34}{'in the file':>12}" + (f"{'live now':>12}" if live else ""))
    names = sorted(set(d.tables) | set(d.rows), key=lambda t: (-d.rows[t], t))
    for t in names[:40]:
        line = f"  {clean(t)[:33]:<34}{d.rows[t]:>12,}"
        if live and (k := same(t, live)):
            diff = live[k] - d.rows[t]
            line += f"{live[k]:>12,}" + (f"   {abs(diff):,} {'fewer' if diff > 0 else 'more'} in the file" if diff else "")
        print(line)
    if len(names) > 40:
        print(f"  and {len(names) - 40} more tables")
    print()
    if live:
        gone = [k for k in live if not same(k, dict.fromkeys(names, 0))]
        if gone:
            say("FAIL", f"live tables that are not in the file: {', '.join(sorted(gone)[:8])}" + (f" and {len(gone) - 8} more" if len(gone) > 8 else ""))
        hollow = [t for t in names if not d.rows[t] and (k := same(t, live)) and live[k]]
        if hollow and total:
            say("FAIL", f"tables with rows live and none in the file: {', '.join(hollow[:8])}")
        if not gone and not hollow:
            say("ok", "every live table is in the file with rows")
    if d.newest[0]:
        t = dt.datetime.strptime(d.newest[0][:16], "%Y-%m-%d %H:%M")
        hours = (now - t).total_seconds() / 3600
        say("LOOK" if hours > 26 else "ok", f"the newest row is from {d.newest[0][:10]} at {d.newest[0][11:16]} UTC ({d.newest[1]}, column {d.newest[2]}). Restore this now and about {max(0, hours):,.0f} hours of work are gone")
    else:
        say("LOOK", "no column named created, inserted, updated or modified with a time in it, so nobody can say how old the newest row is")
    lost = sorted(r for r in d.refs if "." in r and not d.rows.get(r))
    if any(r.startswith("auth.") for r in lost):
        say("FAIL", f"rows point to {next(r for r in lost if r.startswith('auth.'))}, which is not in the file: after a restore nobody can sign in")
    elif lost and total:
        say("LOOK", f"rows point to tables with nothing in them: {', '.join(lost[:5])}")
    if d.rows.get("storage.objects") or any(re.search(r"file|upload|attachment|image|photo|document", t, re.I) for t in d.rows if d.rows[t]):
        say("LOOK", "there are tables about files. The files themselves are not in a database backup: where is their copy?")
    if naked := sorted(d.open_grants - d.rls - {t for t in d.open_grants if t not in d.tables}):
        say("FAIL", f"open to every visitor after a restore, granted with no row level security: {', '.join(naked[:5])}")
    if d.maker.startswith("pg_dump") and not d.grants:
        say("LOOK", "no rights (GRANT) in the file: after a restore the new database hands out its own. Compare them with the live one")
    if d.extensions:
        print(f"        It needs these extensions on the new server: {', '.join(sorted(set(d.extensions)))}")
    if args.restore:
        if d.maker.startswith("pg_dump"):
            restore(path, d, say)
        else:
            say("LOOK", "not restored: --restore knows Postgres dumps only")
    print(f"\n{count['FAIL']} FAIL, {count['LOOK']} LOOK, {total:,} rows in {len(names)} tables.")
    print("Not seen: if the rows are right, passwords of roles, settings and files" + ("." if args.restore else ". Reading a backup is not a restore: run it once with --restore."))
    return 1 if count["FAIL"] else 0


if __name__ == "__main__":
    sys.exit(main())
