#!/usr/bin/env python3
"""Refuse a query file that could change data. Standard library only.

  sql_guard.py FILE [FILE ...]

Comments (-- and /* */) and quoted text are ignored. Any write or schema word outside them fails the file:
insert, update, delete, merge, upsert, drop, alter, create, truncate, grant, revoke, copy, call, do, vacuum, reindex, into.
"into" is there because "select ... into new_table" creates a table. "select ... for update" also fails: it takes row
locks on a live database. Every statement must also start like a query (select, with, values, show, explain, describe) or be
one of the safe wrappers: begin, start transaction, commit, rollback, end, "set transaction read only" and a timeout or
time zone setting. A file whose quotes or comments cannot be read with certainty fails too.
This is a text check, not a sandbox: a function called inside a select can still write. Always connect with a read-only role.
Exit 0 when every file is read-only, 1 when one is not, 2 on bad input.
"""
import pathlib
import re
import sys

FORBIDDEN = ("insert", "update", "delete", "merge", "upsert", "drop", "alter", "create", "truncate", "grant",
             "revoke", "copy", "call", "do", "vacuum", "reindex", "into")
WORD = re.compile(r"\b(" + "|".join(FORBIDDEN) + r")\b", re.I)


QUERY = re.compile(r"(select|with|values|show|explain|describe|desc)\b", re.I)
WRAPPER = re.compile(
    r"(begin|start\s+transaction|commit|rollback|end)(\s+(work|transaction))?(\s+read\s+only)?\s*$"
    r"|set\s+(local\s+|session\s+)?transaction\s+(isolation\s+level\s+[a-z ]+?,?\s*)?read\s+only\s*$"
    r"|set\s+(local\s+|session\s+)?(statement_timeout|lock_timeout|timezone|time\s+zone)\b", re.I)


def strip(sql: str, doubts=None) -> str:
    """Blank out comments and quoted text, keeping line breaks so line numbers stay true.

    Text that databases read in different ways is noted in doubts as (line, reason)."""
    out, i, n = [], 0, len(sql)
    doubts = [] if doubts is None else doubts

    def doubt(at, why):
        doubts.append((sql.count("\n", 0, at) + 1, why))

    while i < n:
        two = sql[i:i + 2]
        if two == "--":
            j = sql.find("\n", i)
            j = n if j < 0 else j
            out.append(" " * (j - i)); i = j
        elif two == "/*":
            j = sql.find("*/", i + 2)
            if j < 0:
                doubt(i, "a comment is never closed")
            if sql[i + 2:i + 3] in ("!", "M") and re.match(r"/\*M?!", sql[i:]):
                doubt(i, "MySQL runs the text inside a /*! comment")
            j = n if j < 0 else j + 2
            out.append(re.sub(r"[^\n]", " ", sql[i:j])); i = j
        elif sql[i] in "'\"`":
            q = sql[i]; j = i + 1
            while j < n:
                if sql[j] == q and sql[j - 1] == "\\" and j - 1 > i:
                    doubt(j, "a backslash before a quote ends the text in some databases and not in others")
                if sql[j] == q and sql[j + 1:j + 2] == q:
                    j += 2
                    continue
                if sql[j] == q:
                    break
                j += 1
            if j >= n:
                doubt(i, "a quote is never closed")
            j = min(j + 1, n)
            out.append(re.sub(r"[^\n]", " ", sql[i:j])); i = j
        elif sql[i] == "$" and re.match(r"\$[A-Za-z_]*\$", sql[i:]):
            tag = re.match(r"\$[A-Za-z_]*\$", sql[i:]).group(0)
            j = sql.find(tag, i + len(tag))
            if j < 0:
                doubt(i, "a quote is never closed")
            j = n if j < 0 else j + len(tag)
            out.append(re.sub(r"[^\n]", " ", sql[i:j])); i = j
        else:
            out.append(sql[i]); i += 1
    return "".join(out)


def check(sql: str):
    doubts, found = [], []
    text = strip(sql, doubts)
    for no, why in doubts:
        found.append((no, f"line {no}: cannot be checked, {why}"))
    for no, line in enumerate(text.splitlines(), 1):
        for m in WORD.finditer(line):
            found.append((no, f"line {no}: '{m.group(1).lower()}' is not allowed in a read-only query"))
    at = 0
    for part in text.split(";"):
        body = part.lstrip(" \t\r\n(")
        start = at + len(part) - len(body)
        at += len(part) + 1
        if not body.strip() or QUERY.match(body) or WRAPPER.match(body.strip()):
            continue
        no = text.count("\n", 0, start) + 1
        if not any(line == no for line, _ in found):
            word = re.match(r"\S+", body).group(0).lower()[:30]
            found.append((no, f"line {no}: a statement that starts with '{word}' is not a read-only query"))
    return [message for _, message in sorted(found, key=lambda f: f[0])]


def main(argv=None):
    files = sys.argv[1:] if argv is None else argv
    if not files:
        print(__doc__, file=sys.stderr)
        return 2
    bad = 0
    for f in files:
        try:
            problems = check(pathlib.Path(f).read_text(encoding="utf-8"))
        except OSError as e:
            print(f"{f}: error: {e}", file=sys.stderr)
            return 2
        for p in problems:
            print(f"{f}: {p}")
        bad += bool(problems)
        if not problems:
            print(f"{f}: read-only")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
