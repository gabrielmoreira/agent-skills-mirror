#!/usr/bin/env python3
"""Compare the items that exist with the reports that were written, so a scan that skipped things shows.

    python3 coverage_check.py --expected FOLDER --reports FOLDER [--ext .json]

An item is a subfolder of --expected. Its report is a file in --reports with the same name plus the extension. An empty
report counts as missing. A report from folder_look.py --json that says it is not complete counts as partly checked. Other
reports are counted, not judged: open them to see if the check itself failed.

It does NOT see: whether a check was a good one, or an item that is a single file and not a folder (it is listed).
It does not notice a report that is older than the item.

Exit code: 0 every item has a full report, 1 something is missing or partly checked, 2 bad input or nothing to check.
"""
import argparse
import json
import os
import sys


def safe(text):
    """A folder name must not control the terminal."""
    return "".join(c if c.isprintable() else c.encode("unicode_escape", "surrogatepass").decode("ascii") for c in text)


def state(path):
    with open(path, "rb") as fh:
        data = fh.read()
    if not data.strip():
        return "empty"
    try:
        report = json.loads(data.decode("utf-8-sig", "replace"))
    except (ValueError, RecursionError):
        return "checked"
    if isinstance(report, dict) and "notes" in report and report.get("complete") is not True:
        return "partly"
    return "checked"


def compare(expected, reports, ext=".json"):
    names = sorted(os.listdir(expected))
    items = [d for d in names if not d.startswith(".") and os.path.isdir(os.path.join(expected, d))]
    found = {f[: -len(ext)]: state(os.path.join(reports, f)) for f in sorted(os.listdir(reports))
             if f.endswith(ext) and os.path.isfile(os.path.join(reports, f))}
    out = {s: [i for i in items if found.get(i) == s] for s in ("checked", "partly", "empty")}
    out["missing"] = [i for i in items if i not in found]
    out["total"] = len(items)
    out["extra"] = [f for f in found if f not in items]
    out["left_out"] = [n for n in names if n not in items]
    return out


def main(argv=None):
    p = argparse.ArgumentParser(description="Compare items that exist with reports that were written.")
    p.add_argument("--expected", required=True)
    p.add_argument("--reports", required=True)
    p.add_argument("--ext", default=".json")
    a = p.parse_args(argv)
    try:
        r = compare(a.expected, a.reports, a.ext)
    except OSError as err:
        print("cannot read %s: %s" % (safe(str(err.filename)), err.strerror), file=sys.stderr)
        return 2
    if not r["total"]:
        print("nothing to check in %s" % safe(a.expected), file=sys.stderr)
        return 2
    print("checked %d of %d" % (len(r["checked"]), r["total"]))
    for key, words in (("partly", "partly checked"), ("missing", "missing"), ("empty", "empty report"),
                       ("left_out", "not a folder item, left out of the total"), ("extra", "report with no item")):
        for x in r[key]:
            print("%s: %s" % (words, safe(x)))
    return 1 if r["missing"] or r["partly"] or r["empty"] else 0


if __name__ == "__main__":
    sys.exit(main())
