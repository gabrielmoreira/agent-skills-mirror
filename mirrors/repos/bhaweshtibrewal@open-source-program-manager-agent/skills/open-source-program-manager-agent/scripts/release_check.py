#!/usr/bin/env python3
"""Check a folder before it becomes a public repo.

Usage:
    python3 release_check.py <repo> [--terms FILE] [--provenance FILE] [--allow FILE] [--profile FILE] [--json]

--profile (default .crew/profile.md) may name the files with the keys terms_file, provenance_file and
allow_file; a flag on the command line wins, and a missing profile is fine.

Before scanning, a self-test plants a canary (an email, a home path and the first private term) in a temporary
folder and confirms the leak check finds each one. A scan that cannot find its own canary stops with exit 2,
because a silent pattern (for example a BSD grep alternation) would otherwise pass everything.

Checks:
  files       release files are present (LICENSE, NOTICE, README.md, CHANGELOG.md, CITATION.cff, llms.txt)
  licence     the root LICENSE is a known permissive or copyleft licence
  restricted  text that signals non-commercial, proprietary or confidential material (one finding per line;
              --allow FILE holds regexes, one per line, for lines that only talk about licences)
  nested      licence files below the root (vendored third-party code: keep its notice)
  leak        private terms (from --terms, one per line, never committed), emails, personal home paths, private IPs.
              A term may wrap over a line. File names are checked for terms too
  unread      a file that is not text and has no known image, font, media or archive ending: open it by hand
  provenance  rows in a provenance CSV whose decision does not match their origin and licence

Every file is read whatever its ending, hidden files too. Of a link the place it leads to is checked, because that text is what
git publishes. The file behind it is not opened. What it does not see: text inside images, PDFs, archives and
other binary files (they are listed), the git history, the folders .git, node_modules, .venv and __pycache__. It does not
know a name or a customer that is not on the terms list. Without --terms the output says that private terms were not checked.

Exit codes: 0 = no findings, 1 = findings, 2 = bad input. Standard library only. No network.
The terms file is read, never printed: a leak finding shows the line number and which term matched.
"""
from __future__ import annotations

import csv
import io
import json
import os
import pathlib
import re
import sys
import unicodedata

REQUIRED = ["LICENSE", "NOTICE", "README.md", "CHANGELOG.md", "CITATION.cff", "llms.txt"]
LICENCE_MARKERS = {
    "Apache-2.0": "Apache License",
    "MIT": "Permission is hereby granted, free of charge",
    "BSD": "Redistribution and use in source and binary forms",
    "MPL-2.0": "Mozilla Public License",
    "GPL": "GNU GENERAL PUBLIC LICENSE",
}
RESTRICTED = [
    ("non-commercial", re.compile(r"non[- ]?commercial|CC[- ]BY[- ]NC", re.I)),
    ("proprietary", re.compile(r"\bproprietary\b", re.I)),
    ("all rights reserved", re.compile(r"all rights reserved", re.I)),
    ("confidential", re.compile(r"\bconfidential\b|do not distribute|internal use only", re.I)),
]
LICENCE_NAME_RE = re.compile(r"^(?i:LICEN[CS]E|COPYING|NOTICE)(?:[-_][A-Z0-9]+)?(?:\.[A-Za-z]+)?$")
# The limits are those of real addresses. Without them one long line of letters takes minutes.
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,255}\.[A-Za-z]{2,63}")
EMAIL_OK = ("users.noreply.github.com", "example.com", "example.org", "example.net")
HOME_RE = re.compile(r"(?:/(?:Users|home)/(?!<)[\w.-]+/|[A-Za-z]:\\\\?Users\\\\?[\w.-]+)")
IP_RE = re.compile(r"\b(?:10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})\b")
PERMISSIVE = {"mit", "apache-2.0", "bsd-2-clause", "bsd-3-clause", "isc", "0bsd", "unlicense", "cc0-1.0"}
ORIGINS = {"ours", "third-party", "unknown"}
DECISIONS = {"ship", "rewrite", "drop", "ask"}
SKIP_DIRS = {".git", "__pycache__", "node_modules", ".venv"}
BINARY_SUFFIXES = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".ico", ".icns", ".bmp", ".tif", ".tiff", ".heic", ".pdf",
                   ".woff", ".woff2", ".ttf", ".otf", ".eot", ".mp3", ".mp4", ".mov", ".webm", ".wav", ".ogg", ".zip", ".gz",
                   ".tgz", ".xz", ".bz2", ".7z", ".tar", ".whl", ".jar", ".wasm", ".pyc", ".so", ".dylib", ".dll", ".exe",
                   ".docx", ".xlsx", ".pptx"}
YES = {"yes", "y", "true", "x", "1"}

MEMBER = "open-source-program-manager-agent"


def load_profile(path, member=MEMBER):
    """Key: value facts from the crew profile and this member's file beside it (.crew/<member>.md).

    A missing folder or file gives an empty dict, so the script runs the same with no .crew/ at all.
    Only plain keys are read; secrets never belong in these files.
    """
    import os
    facts = {}
    if not path:
        return facts
    folder = os.path.dirname(os.path.abspath(path))
    for p in (path, os.path.join(folder, member + ".md")):
        try:
            with open(p, encoding="utf-8") as fh:
                for line in fh:
                    m = re.match(r"^([a-z][a-z0-9_]*):[ \t]*(.*?)\s*$", line)
                    if m and m.group(2):
                        facts[m.group(1)] = m.group(2)
        except (OSError, UnicodeDecodeError):
            continue
    return facts


def _pick(cli, facts, key, cast, default):
    """Command-line value first, then the profile key, then the built-in default."""
    if cli is not None:
        return cli
    try:
        return cast(facts[key])
    except (KeyError, ValueError, TypeError):
        return default

def decode(data: bytes) -> str | None:
    """Text of a UTF-8, UTF-16 (with a mark) or old Windows file. None when it is not text."""
    try:
        if data[:2] in (b"\xff\xfe", b"\xfe\xff"):
            return data.decode("utf-16")
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = data.decode("latin-1")
    return None if "\0" in text else text


def _files(root: pathlib.Path, exclude: set[pathlib.Path], seen: dict):
    """(path, text) of every file that can be read. seen gets what was read and what was not."""
    for folder, dirs, names in os.walk(root, onerror=lambda e: seen["unread"].append(str(e.filename))):
        seen["skipped"] += sorted(str(pathlib.Path(folder, d)) for d in dirs if d in SKIP_DIRS and d != ".git")
        seen["links"] += [p.relative_to(root).as_posix() for p in sorted(pathlib.Path(folder, n) for n in dirs + names) if p.is_symlink()]
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for name in sorted(names):
            p = pathlib.Path(folder, name)
            if p.is_symlink() or not p.is_file() or p.resolve() in exclude:
                continue
            if p.suffix.lower() in BINARY_SUFFIXES:
                seen["binary"].append(p.relative_to(root).as_posix())
                continue
            try:
                text = decode(p.read_bytes())
            except OSError:
                text = None
            if text is None:
                seen["unread"].append(p.relative_to(root).as_posix())
                continue
            seen["read"] += 1
            yield p, text


def new_seen() -> dict:
    return {"read": 0, "links": [], "binary": [], "unread": [], "skipped": []}


def read_text(path: str) -> str:
    text = decode(pathlib.Path(path).read_bytes())
    if text is None:
        raise OSError(f"{path} is not text")
    return text


def load_terms(path: str | None) -> list[str]:
    if not path:
        return []
    terms = [t.strip() for t in read_text(path).splitlines() if t.strip() and not t.lstrip().startswith("#")]
    if not terms:
        raise OSError(f"{path} holds no line to use")
    return terms


def term_pattern(term: str):
    """The term in any case, with any white space (a line end too) between its words."""
    words = [re.escape(w) for w in unicodedata.normalize("NFC", term).split()]
    return re.compile(r"(?<![A-Za-z0-9])" + r"\s+".join(words) + r"(?![A-Za-z0-9])", re.I)


def read_provenance(path: str) -> list[dict]:
    """The rows, with column names in lower case. Stops when there is no row or a column is missing."""
    rows = [{(k or "").strip().lower(): v if isinstance(v, str) else "" for k, v in r.items()}
            for r in csv.DictReader(io.StringIO(read_text(path), newline=""))]
    if not rows:
        raise OSError(f"{path} has no rows")
    missing = [c for c in ("path", "origin", "decision") if c not in rows[0]]
    if missing:
        raise OSError(f"{path} has no column named {', '.join(missing)}")
    return [dict(r, licence=r.get("licence") or r.get("license") or "") for r in rows]


def check_provenance(rows: list[dict]) -> list[dict]:
    out = []
    for i, row in enumerate(rows, 2):  # row 1 is the header
        item = (row.get("path") or f"row {i}").strip()
        origin = (row.get("origin") or "").strip().lower()
        licence = (row.get("licence") or "").strip().lower()
        decision = (row.get("decision") or "").strip().lower()
        notice = (row.get("notice") or "").strip().lower()
        where = f"provenance:{i}"
        if origin not in ORIGINS:
            out.append({"check": "provenance", "where": where, "message": f"{item}: origin must be ours, third-party or unknown"})
            continue
        if decision not in DECISIONS:
            out.append({"check": "provenance", "where": where, "message": f"{item}: decision must be ship, rewrite, drop or ask"})
            continue
        if decision in ("ship", "rewrite") and origin == "unknown":
            out.append({"check": "provenance", "where": where,
                        "message": f"{item}: unknown origin counts as third-party; prove it is yours or drop it"})
        if origin == "third-party" and decision in ("ship", "rewrite"):
            if licence not in PERMISSIVE:
                out.append({"check": "provenance", "where": where,
                            "message": f"{item}: third-party under '{licence or 'no licence'}' cannot be shipped; link to it instead"})
            elif decision == "ship" and notice not in YES:
                out.append({"check": "provenance", "where": where,
                            "message": f"{item}: shipping third-party code needs its notice kept (notice=yes)"})
    return out


def check_repo(root: pathlib.Path, terms: list[str], exclude: set[pathlib.Path],
               allow: list[str] | None = None, seen: dict | None = None) -> list[dict]:
    out: list[dict] = []
    seen = new_seen() if seen is None else seen
    add = lambda check, where, message: out.append({"check": check, "where": where, "message": message})

    for name in REQUIRED:
        if not (root / name).is_file():
            add("files", name, "missing release file")

    lic = root / "LICENSE"
    if lic.is_file():
        text = decode(lic.read_bytes()) or ""
        if not any(marker in text for marker in LICENCE_MARKERS.values()):
            add("licence", "LICENSE", "not a recognised licence text; pick a standard licence")

    allow_res = [re.compile(a) for a in (allow or [])]
    term_res = [(i, term_pattern(t)) for i, t in enumerate(terms, 1)]

    def leaks(where, line):
        for m in EMAIL_RE.finditer(line):
            domain = m.group(0).lower().rsplit("@", 1)[1]
            if not any(domain == ok or domain.endswith("." + ok) for ok in EMAIL_OK):
                add("leak", where, "email address")
        if HOME_RE.search(line):
            add("leak", where, "personal home path")
        if IP_RE.search(line):
            add("leak", where, "private network address")

    for path, text in _files(root, exclude, seen):
        text = unicodedata.normalize("NFC", text)
        rel = path.relative_to(root).as_posix()
        is_licence_file = LICENCE_NAME_RE.match(path.name) is not None
        if is_licence_file and path.parent != root:
            add("nested", rel, "licence file below the root: vendored code; keep its notice and check its terms")
        for i, rx in term_res:
            if rx.search(unicodedata.normalize("NFC", rel)):
                add("leak", rel, f"private term #{i} in the file name")
            for n in sorted({len(text[:m.end()].splitlines()) for m in rx.finditer(text)}):
                add("leak", f"{rel}:{n}", f"private term #{i} found")
        for n, line in enumerate(text.splitlines(), 1):
            where = f"{rel}:{n}"
            if not is_licence_file and not any(a.search(line) for a in allow_res):
                labels = [label for label, rx in RESTRICTED if rx.search(line)]
                if labels:
                    add("restricted", where, f"text suggests {' and '.join(labels)} material; confirm the right to publish")
            leaks(where, line)
    for rel in seen["links"]:  # git publishes the text of a link, not the file it leads to
        target = unicodedata.normalize("NFC", os.readlink(root / rel))
        for i, rx in term_res:
            if rx.search(unicodedata.normalize("NFC", rel)):
                add("leak", rel, f"private term #{i} in the file name")
            if rx.search(target):
                add("leak", rel, f"private term #{i} in the place this link leads to")
        leaks(f"{rel} (the place this link leads to)", target + "/")
    for name in seen["unread"]:
        add("unread", name, "not text, so nothing in it was checked; open it by hand")
    return out


def self_test(terms, allow):
    """Plant a canary and confirm the leak check finds it. Returns the kinds it missed (empty when fine)."""
    import tempfile
    # Built at run time so this file itself never holds a literal address or home path.
    planted = {"email": "canary.user" + "@" + "canary-mail.test", "home path": "/" + "home/canaryuser/notes.txt"}
    if terms:
        planted["private term"] = terms[0]
    with tempfile.TemporaryDirectory() as tmp:
        folder = pathlib.Path(tmp)
        for i, (kind, text) in enumerate(planted.items()):
            (folder / ("canary%d.txt" % i)).write_text("canary line: %s\n" % text, encoding="utf-8")
        found = check_repo(folder, terms, set(), allow)
    hits = {f["where"].split(":")[0].split("/")[-1] for f in found if f.get("check") == "leak"}
    return [kind for i, kind in enumerate(planted) if "canary%d.txt" % i not in hits]


def main(argv: list[str]) -> int:
    opts = {"--terms": None, "--provenance": None, "--allow": None, "--profile": ".crew/profile.md"}
    as_json = False
    positional = []
    it = iter(argv)
    for a in it:
        if a in opts:
            opts[a] = next(it, None)
            if not opts[a]:
                print(f"{a} needs a file name", file=sys.stderr)
                return 2
        elif a == "--json":
            as_json = True
        else:
            positional.append(a)
    if len(positional) != 1 or not pathlib.Path(positional[0]).is_dir():
        print(__doc__.strip(), file=sys.stderr)
        return 2
    root = pathlib.Path(positional[0])
    facts = load_profile(opts["--profile"])
    for flag, key in (("--terms", "terms_file"), ("--provenance", "provenance_file"), ("--allow", "allow_file")):
        opts[flag] = _pick(opts[flag], facts, key, str, None)
    exclude: set[pathlib.Path] = {pathlib.Path(__file__).resolve()}
    try:
        terms = load_terms(opts["--terms"])
        allow = load_terms(opts["--allow"])
        for key in ("--terms", "--provenance", "--allow"):
            if opts[key]:
                exclude.add(pathlib.Path(opts[key]).resolve())
        missed = self_test(terms, allow)
        if missed:
            print("scanner self-test failed: the leak check missed its canary (%s)" % ", ".join(missed), file=sys.stderr)
            return 2
        seen = new_seen()
        findings = check_repo(root, terms, exclude, allow, seen)
        if opts["--provenance"]:
            findings += check_provenance(read_provenance(opts["--provenance"]))
    except re.error as exc:
        print(f"bad --allow pattern: {exc}", file=sys.stderr)
        return 2
    except OSError as exc:
        print(f"cannot read input: {exc}", file=sys.stderr)
        return 2
    notes = []
    if not opts["--terms"]:
        notes.append("private terms were NOT checked: give a list of names and customers with --terms")
    elif root.resolve() in pathlib.Path(opts["--terms"]).resolve().parents:
        notes.append("the terms file is inside this folder and was not scanned: keep it out of the public repo")
    if not opts["--provenance"]:
        notes.append("provenance was not checked: no --provenance file")
    for key, what in (("links", "link(s), only the place they lead to was checked"), ("binary", "binary file(s) not read, look at them by hand"), ("skipped", "folder(s) skipped")):
        if seen[key]:
            more = f" and {len(seen[key]) - 20} more" if len(seen[key]) > 20 else ""
            notes.append(f"{len(seen[key])} {what}: " + ", ".join(seen[key][:20]) + more)
    if as_json:
        print(json.dumps({"findings": findings, "count": len(findings), "files_read": seen["read"], "notes": notes}, indent=2))
    else:
        for f in findings:
            print(f"{f['where']}: {f['check']}: {f['message']}")
        print(f"{len(findings)} finding(s)")
        print(f"read {seen['read']} file(s)")
        for note in notes:
            print(f"note: {note}")
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
