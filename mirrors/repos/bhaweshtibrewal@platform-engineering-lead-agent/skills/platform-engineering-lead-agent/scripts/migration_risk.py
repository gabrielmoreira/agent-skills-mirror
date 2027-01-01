#!/usr/bin/env python3
"""What will this migration block, and what can you not undo? For PostgreSQL. Python standard library only.

It reads SQL files. It never connects to a database and runs nothing. For each statement it says what stops while it runs, and
gives the way that does not stop anything.

    python3 migration_risk.py migrations/031_orders.sql
    python3 migration_risk.py migrations/031_orders.sql --sheet     also print the apply sheet: checks, command, way back

Based on the PostgreSQL manual: https://www.postgresql.org/docs/current/sql-altertable.html and
https://www.postgresql.org/docs/current/explicit-locking.html (read 31 Dec 2026).

It does NOT see: how big your tables are, what is inside DO blocks and functions, what your migration tool adds around the file
and whether your code still works with the new shape. Small table and a quiet hour: most of the waits here are milliseconds.
Exit code: 0 nothing found, 1 findings, 2 nothing was checked.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

NAME = r'((?:"[^"]+"|\w+)(?:\.(?:"[^"]+"|\w+))?)'
VOLATILE = r"\b(?:random|gen_random_uuid|uuid_generate_v\w+|uuidv\d|clock_timestamp|nextval|timeofday|gen_random_bytes)\s*\("
FIXED = r"\b(?:now|current_timestamp|transaction_timestamp|statement_timestamp|current_date|localtimestamp|current_user|current_setting)\b"
STOP_ALL, STOP_WRITES, GONE, FAILS, BREAKS = "STOPS READS AND WRITES", "STOPS WRITES", "CANNOT BE UNDONE", "WILL FAIL", "BREAKS RUNNING CODE"


class Stop(Exception):
    """Nothing was checked. The message says what to fix."""


def statements(sql: str) -> list[tuple[int, str]]:
    """(line, statement) with comments blanked. Knows quotes, "names", $tag$ bodies and nested comments."""
    out, buf, i, line, start = [], [], 0, 1, None
    while i < len(sql):
        two, c = sql[i:i + 2], sql[i]
        j = i + 1
        keep = None
        if two == "--":
            j = sql.find("\n", i)
            j, keep = (len(sql) if j < 0 else j), " "
        elif two == "/*":
            depth, j, keep = 1, i + 2, " "
            while j < len(sql) and depth:
                depth, j = (depth + 1, j + 2) if sql[j:j + 2] == "/*" else (depth - 1, j + 2) if sql[j:j + 2] == "*/" else (depth, j + 1)
        elif c in "'\"":
            escaped = c == "'" and re.search(r"(?:^|\W)[eE]$", sql[max(0, i - 2):i])
            while j < len(sql):
                if escaped and sql[j] == "\\":
                    j += 2
                elif sql[j] == c:
                    if sql[j + 1:j + 2] == c:
                        j += 2
                    else:
                        break
                else:
                    j += 1
            if j >= len(sql):
                raise Stop(f"line {line}: a quote is opened and never closed.")
            j += 1
        elif c == "$" and (m := re.match(r"\$(?:[A-Za-z_]\w*)?\$", sql[i:])) and not re.match(r"\w", sql[i - 1:i]):
            j = sql.find(m[0], i + len(m[0]))
            if j < 0:
                raise Stop(f"line {line}: {m[0]} is opened and never closed.")
            j += len(m[0])
        elif c == ";":
            if "".join(buf).strip():
                out.append((start or line, "".join(buf).strip()))
            buf, start, i = [], None, j
            continue
        piece = sql[i:j]
        if start is None and keep is None and piece.strip():
            start = line
        buf.append(piece if keep is None else keep)
        line += piece.count("\n")
        i = j
    if "".join(buf).strip():
        out.append((start or line, "".join(buf).strip()))
    return out


def parts(body: str) -> list[str]:
    """Split the actions of one ALTER TABLE at commas that are not inside brackets or quotes."""
    out, depth, q, cur = [], 0, "", ""
    for c in body:
        if q:
            q = "" if c == q else q
        elif c in "'\"":
            q = c
        elif c in "([":
            depth += 1
        elif c in ")]":
            depth -= 1
        elif c == "," and not depth:
            out.append(cur.strip())
            cur = ""
            continue
        cur += c
    return out + [cur.strip()]


def look(stmt: str, new: set[str], state: dict) -> tuple[list[tuple], bool]:
    """Findings (what, why, safer way, table) for one statement, and whether this script knows the statement."""
    bare = re.sub(r"'(?:[^']|'')*'", "''", stmt)
    s = " ".join(bare.split())
    u = s.upper()
    f: list[tuple] = []

    def key(n):
        return n.replace('"', "").lower().removeprefix("public.")

    if m := re.match(rf"CREATE (?:UNLOGGED )?TABLE (?:IF NOT EXISTS )?{NAME}", s, re.I):
        new.add(key(m[1]))
        return f, True
    if re.match(r"(?:BEGIN|START TRANSACTION)\b", u):
        state["open"] = True
        return f, True
    if re.match(r"(?:COMMIT|END)\b", u):
        state["open"] = False
        state["not_valid"].clear()
        return f, True
    if re.match(r"SET (?:LOCAL |SESSION )?(?:LOCK_TIMEOUT|STATEMENT_TIMEOUT)\b", u):
        state["timeout"] |= "LOCK_TIMEOUT" in u
        return f, True
    if m := re.match(rf"CREATE (?:UNIQUE )?INDEX (CONCURRENTLY )?(?:IF NOT EXISTS )?(?:{NAME} )?ON (?:ONLY )?{NAME}", s, re.I):
        t = m[3]
        if m[1] and state["open"]:
            f.append((FAILS, "CREATE INDEX CONCURRENTLY cannot run inside a transaction", "Put it in a file of its own with no BEGIN. Many migration tools add BEGIN: look for their switch.", t))
        elif not m[1] and key(t) not in new:
            f.append((STOP_WRITES, f"building the index on {t} blocks every insert and update until it is ready", "CREATE INDEX CONCURRENTLY, in a file of its own outside a transaction.", t))
        return f, True
    if m := re.match(rf"DROP (TABLE|SCHEMA|MATERIALIZED VIEW) (?:IF EXISTS )?{NAME}", s, re.I):
        if m[1].upper() != "MATERIALIZED VIEW":
            f.append((GONE, f"{m[2]} and its rows are gone. A rollback file brings back the shape, not the rows", "Rename it, wait two weeks, then drop it after a backup you have restored once.", m[2]))
        return f, True
    if m := re.match(rf"TRUNCATE (?:TABLE )?(?:ONLY )?{NAME}", s, re.I):
        f.append((GONE, f"every row of {m[1]} is gone", "Take a backup first and restore it once somewhere else.", m[1]))
        return f, True
    if m := re.match(rf"DROP INDEX (CONCURRENTLY )?(?:IF EXISTS )?{NAME}", s, re.I):
        if not m[1]:
            f.append((STOP_ALL, "dropping an index locks its table", "DROP INDEX CONCURRENTLY, outside a transaction.", ""))
        return f, True
    if m := re.match(rf"(DELETE FROM|UPDATE) (?:ONLY )?{NAME}", s, re.I):
        if key(m[2]) not in new and not re.search(r"\bWHERE\b", u):
            gone = m[1].upper() != "UPDATE"
            f.append((GONE if gone else STOP_WRITES, f"{'deletes' if gone else 'changes'} every row of {m[2]} in one go" + ("" if gone else ". Each row stays locked until the end"),
                      "Do it in batches of a few thousand rows by id, each its own transaction, outside the migration.", m[2]))
        return f, True
    if m := re.match(rf"(VACUUM FULL|CLUSTER|REINDEX(?: TABLE| INDEX)?|REFRESH MATERIALIZED VIEW)\b(?! CONCURRENTLY)\s*{NAME}?", s, re.I):
        if "CONCURRENTLY" not in u:
            f.append((STOP_ALL, f"{m[1].upper()} locks the table while it rebuilds", "Use the CONCURRENTLY form where there is one. Otherwise a quiet hour.", m[2] or ""))
        return f, True
    if m := re.match(rf"ALTER TABLE (?:IF EXISTS )?(?:ONLY )?{NAME} ?\*? (.*)", s, re.I):
        t, known = m[1], True
        if key(t) in new:
            return f, True
        for a in parts(m[2]):
            A = a.upper()
            state["strong"] = True
            if r := re.match(rf"RENAME (?:COLUMN )?(?:{NAME} )?TO", a, re.I):
                if not A.startswith("RENAME CONSTRAINT"):
                    f.append((BREAKS, f"code that is running now still asks for the old name in {t}", "Add the new column, write both, copy, switch the code, drop the old one later.", t))
            elif A.startswith("RENAME CONSTRAINT"):
                pass
            elif re.match(r"ADD (?:CONSTRAINT \S+ )?(?:CHECK|FOREIGN KEY|UNIQUE|PRIMARY KEY|EXCLUDE)\b", A) or re.match(r"ADD CONSTRAINT\b", A):
                if "NOT VALID" in A:
                    if c := re.match(rf"ADD CONSTRAINT {NAME}", a, re.I):
                        state["not_valid"].add(key(c[1]))
                elif re.search(r"\b(?:UNIQUE|PRIMARY KEY)\b", A) and "USING INDEX" in A:
                    pass
                elif re.search(r"\b(?:UNIQUE|PRIMARY KEY|EXCLUDE)\b", A) and "FOREIGN KEY" not in A:
                    f.append((STOP_ALL, f"builds an index on {t} while nobody can read it", "CREATE UNIQUE INDEX CONCURRENTLY first, then ADD CONSTRAINT ... USING INDEX.", t))
                elif "FOREIGN KEY" in A:
                    f.append((STOP_WRITES, f"checks every row of {t} while writes to both tables wait", "ADD CONSTRAINT ... NOT VALID now, VALIDATE CONSTRAINT in the next file.", t))
                elif "CHECK" in A:
                    f.append((STOP_ALL, f"checks every row of {t} while nobody can read it", "ADD CONSTRAINT ... NOT VALID now, VALIDATE CONSTRAINT in the next file.", t))
                else:
                    known = False
            elif A.startswith("ADD "):
                col = re.match(rf"ADD (?:COLUMN )?(?:IF NOT EXISTS )?{NAME}", a, re.I)
                name = col[1] if col else "the column"
                default = re.search(r"\bDEFAULT\b(.*)", a, re.I)
                if re.search(VOLATILE, a, re.I) or re.search(r"\b(?:SMALL|BIG)?SERIAL\d?\b|\bGENERATED\b.*\b(?:STORED|IDENTITY)\b", A):
                    f.append((STOP_ALL, f"every row of {t} is written again, because {name} gets its own value per row", "Add the column without a default, set the default for new rows, fill the old rows in batches.", t))
                elif default and re.search(r"\w+\s*\(", default[1]) and not re.search(FIXED, default[1], re.I):
                    f.append((STOP_ALL, f"the default of {name} calls a function this script does not know. If it is volatile, every row of {t} is written again", "Look it up: select provolatile from pg_proc. v means volatile.", t))
                if "NOT NULL" in A and not default and not re.search(r"SERIAL|GENERATED", A):
                    f.append((FAILS, f"{name} is NOT NULL and has no default, so it fails as soon as {t} has one row", "Add it as nullable, fill it, then make it NOT NULL in a later file.", t))
                if re.search(r"\bUNIQUE\b|\bPRIMARY KEY\b", A):
                    f.append((STOP_ALL, f"builds an index on {t} while nobody can read it", "Add the column, CREATE UNIQUE INDEX CONCURRENTLY, then ADD CONSTRAINT ... USING INDEX.", t))
                if re.search(r"\bREFERENCES\b", A) and default:
                    f.append((STOP_WRITES, f"the new foreign key in {name} checks every row", "Add the column first, the constraint as NOT VALID after it.", t))
            elif re.match(r"DROP (?:COLUMN )?(?!CONSTRAINT|EXPRESSION|IDENTITY)", A) and not A.startswith("DROP CONSTRAINT"):
                f.append((GONE, f"a column of {t} is gone with what was in it. Running code that reads it breaks", "Ship code that no longer reads it, wait, back up, then drop.", t))
            elif A.startswith("DROP CONSTRAINT"):
                pass
            elif re.match(r"ALTER .*\bTYPE\b", A):
                f.append((STOP_ALL, f"every row of {t} is usually written again and its indexes are built again. varchar to text is the common case without a rewrite", "Add a new column, fill it in batches, switch the code, drop the old one later.", t))
            elif re.search(r"\bSET NOT NULL\b", A):
                f.append((STOP_ALL, f"reads every row of {t} while nobody else can", "ADD CONSTRAINT ... CHECK (col IS NOT NULL) NOT VALID, VALIDATE it in the next file, then SET NOT NULL skips the check.", t))
            elif v := re.match(rf"VALIDATE CONSTRAINT {NAME}", a, re.I):
                if key(v[1]) in state["not_valid"]:
                    f.append((STOP_ALL, "validated in the same transaction that added it, so the strong lock is held for the whole check", "Move VALIDATE CONSTRAINT to the next file.", t))
            elif re.search(r"\b(?:SET|DROP) DEFAULT\b|\bDROP NOT NULL\b|\b(?:ENABLE|DISABLE|FORCE|NO FORCE) ROW LEVEL SECURITY\b|\bOWNER TO\b|\bSET STATISTICS\b", A):
                pass
            else:
                known = False
        return f, known
    easy = re.match(r"(?:SELECT|INSERT|COMMENT|GRANT|REVOKE|ANALYZE|SET|CREATE (?:POLICY|EXTENSION|SCHEMA|TYPE|SEQUENCE|(?:OR REPLACE )?(?:FUNCTION|VIEW|PROCEDURE))|DROP (?:POLICY|FUNCTION|VIEW|TRIGGER)|ROLLBACK)\b", u)
    return f, bool(easy)


def sheet(path: str, tables: list[str], found: list[tuple], outside: bool) -> str:
    lit = [t.replace("'", "''") for t in tables]
    out = ["", "APPLY SHEET", "1. Look first. These only read:"]
    out += [f"   select pg_size_pretty(pg_total_relation_size('{t}')), (select reltuples::bigint from pg_class where oid = '{t}'::regclass);" for t in lit] or ["   (no table that exists already is touched)"]
    out += ["   select pid, now() - xact_start as open_for, left(query, 60) from pg_stat_activity where xact_start < now() - interval '1 minute';",
            "   Expect no row in the last one. An old open transaction makes your ALTER wait, and everybody else behind it.",
            "2. A backup you have restored once. Write its time here: ______",
            f"3. Run: psql -X -v ON_ERROR_STOP=1 {'' if outside else '-1 '}-c \"set lock_timeout = '3s'\" -f {path}",
            "   It gives up after 3 seconds of waiting instead of stopping the app. Then try again at a quieter time.",
            "4. Check after: the app's own first page, one write, the error log for five minutes."]
    lost = [w for w, *_ in found if w == GONE]
    out.append("5. Way back: " + ("NONE for the lost rows except the backup of step 2." if lost else "a rollback file you ran once on a copy. Nobody has proven it by reading. Try it with the throwaway database of database-engineer-agent."))
    return "\n".join(out)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+", help="PostgreSQL migration files, in the order they run")
    ap.add_argument("--sheet", action="store_true", help="also print the apply sheet")
    a = ap.parse_args(argv)
    worst, new = 0, set()
    for name in a.files:
        p = Path(name)
        try:
            if not p.is_file():
                raise Stop("file not found.")
            raw = p.read_bytes()
            sql = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", "replace")
            if re.search(r"\bAUTO_INCREMENT\b|\bENGINE\s*=|\bAUTOINCREMENT\b|\bIDENTITY\s*\(\d|^\s*GO\s*$|`", re.sub(r"'(?:[^']|'')*'", "", sql), re.I | re.M):
                raise Stop("this looks like MySQL, SQLite or SQL Server. The rules here are for PostgreSQL only.")
            todo = statements(sql)
            if not todo:
                raise Stop("no SQL statement in it.")
        except Stop as e:
            print(f"NOTHING CHECKED in {name}: {e}")
            worst = 2
            continue
        state = {"open": False, "timeout": False, "strong": False, "not_valid": set()}
        found, unknown, tables = [], [], []
        for line, s in todo:
            f, known = look(s, new, state)
            found += [(w, line, why, way, t) for w, why, way, t in f]
            tables += [t for *_, t in f if t and t not in tables]
            if not known:
                unknown.append((line, " ".join(s.split())[:50]))
        print(f"{name}: {len(todo)} statements read, {len(found)} findings")
        for w, line, why, way, _ in found:
            print(f"  line {line}: {w}\n    {why}.\n    Instead: {way}")
        if (state["strong"] or found) and not state["timeout"]:
            print("  No lock_timeout in this file. One long report can make it wait, and every visitor behind it. Start with: set lock_timeout = '3s';")
        if not found and not unknown:
            print("  That covers locks and lost rows. It does not say the migration does what you want.")
        for line, s in unknown:
            print(f"  NOT JUDGED line {line}: {s}")
        if a.sheet:
            print(sheet(name, tables, found, "CONCURRENTLY" in sql.upper()))
        if found or unknown:
            worst = max(worst, 1)
    return worst


if __name__ == "__main__":
    sys.exit(main())
