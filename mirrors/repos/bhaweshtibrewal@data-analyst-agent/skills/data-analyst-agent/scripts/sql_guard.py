#!/usr/bin/env python3
"""Refuse a query file that could change data. Standard library only.

  sql_guard.py FILE [FILE ...]

Comments (-- and /* */) and quoted text are ignored. Any write or schema word outside them fails the file:
insert, update, delete, merge, upsert, drop, alter, create, truncate, grant, revoke, copy, call, do, vacuum, reindex, into.
"into" is there because "select ... into new_table" creates a table. "select ... for update" also fails: it takes row
locks on a live database. Every statement must also start like a query (select, with, values, show, explain, describe) or be
one of the safe wrappers: begin, start transaction, commit, rollback, end, "set transaction read only" and a timeout or
time zone setting. A file whose quotes or comments cannot be read with certainty fails too, and so does a backslash command
(psql runs \\gexec, \\copy and \\! itself). In MySQL "--" starts a comment only when a space follows: write "-- like this".
This is a text check, not a sandbox: a function called inside a select can still write. Always connect with a read-only role.
It does NOT see what a function, a view or your database's settings do. It does not check that the query is right.
Exit 0 when every file is read-only, 1 when one is not, 2 when a file could not be read or holds no query.
"""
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


def read_text(path):
    """The text of a file saved as UTF-8 (with or without a mark, as Excel does) or as UTF-16 with a mark."""
    with open(path, "rb") as fh:
        raw = fh.read()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


def odd_quotes(text):
    """True when the text opens a quote or a comment that it does not close."""
    return any(text.count(q) % 2 for q in "'\"`") or text.count("/*") > text.count("*/") or "$$" in text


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
            rest = sql[i + 2:j]
            if rest[:1].strip() and (re.search(r"[;'\"`]|/\*", rest) or WORD.search(rest)):
                doubt(i, "MySQL reads '--' with no space after it as code, not as a comment")
            out.append(" " * (j - i)); i = j
        elif two == "/*":
            j = sql.find("*/", i + 2)
            if j < 0:
                doubt(i, "a comment is never closed")
            if j >= 0 and "/*" in sql[i + 2:j]:
                doubt(i, "a comment inside a comment ends in different places in different databases")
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
            line = sql[i:].split("\n", 1)[0] if sql[i] in "#[" else ""
            if sql[i] == "\\":
                doubt(i, "a backslash command is run by psql, not by the database")
            elif sql[i] == "#" and odd_quotes(line):
                doubt(i, "MySQL reads '#' as the start of a comment")
            elif sql[i] == "[" and odd_quotes(line.split("]")[0]):
                doubt(i, "SQL Server reads [text] as a name, quotes and all")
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
    bad = unread = 0
    for f in files:
        try:
            sql = read_text(f)
            problems = check(sql)
            if not problems and not strip(sql).strip(" \t\r\n;()"):
                raise ValueError("no query in the file, so nothing was checked")
        except (OSError, ValueError) as e:
            print(f"{f}: error: {e}", file=sys.stderr)
            unread += 1
            continue
        for p in problems:
            print(f"{f}: {p}")
        bad += bool(problems)
        if not problems:
            print(f"{f}: read-only")
    return 2 if unread else 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
