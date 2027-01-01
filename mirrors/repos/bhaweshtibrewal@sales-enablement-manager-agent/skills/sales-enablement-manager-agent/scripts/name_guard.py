#!/usr/bin/env python3
"""Flag names that must not appear in written sales material. Standard library only.

usage: name_guard.py --names customers.txt [--consent consented.txt] FILE [FILE ...]

customers.txt: one customer or person name per line (keep it private, out of version control).
consented.txt: names with written consent for written use.
Also flags greetings with a personal name and unfilled placeholders.
It does not see a nickname, a misspelt name or a name inside a picture.
Exit 0: every file was read and nothing found. Exit 1: something was found. Exit 2: nothing could be checked.
"""
import pathlib
import re
import sys

GREETING = re.compile(r"\b(Hi|Hello|Dear|Hey)\s+(Mr\.?|Mrs\.?|Ms\.?|Dr\.?\s+)?([A-Z][a-z]+)\b")
POLITE = {"Team", "There", "All", "Everyone", "Sir", "Madam", "Friend", "Friends", "World"}
HEADER = {"name", "names", "customer", "customers", "company"}
PLACEHOLDER = re.compile(r"<[^<>\n]{2,120}>|\[[A-Z_ ]{3,30}\]|\{\{[^}]+\}\}")


def load_list(path):
    if not path:
        return []
    lines = [l.strip().strip('"').strip() for l in read(path).splitlines()]
    lines = [l for l in lines if l and not l.startswith("#")]
    return lines[1:] if lines and lines[0].lower() in HEADER else lines


def read(path):
    """The text of a file, with or without the byte order mark a spreadsheet adds. Stops when it cannot be read."""
    try:
        raw = pathlib.Path(path).read_bytes()
        return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    except (OSError, UnicodeDecodeError) as e:
        print(f"name_guard: cannot read {path} ({e.__class__.__name__}). Nothing was checked", file=sys.stderr)
        raise SystemExit(2)


def scan(text, names, consented=()):
    ok = {c.lower() for c in consented}
    hits = []
    for n in names:
        if n.lower() in ok:
            continue
        # A name may wrap over a line, so the space in it matches a line break too.
        words = r"\s+".join(re.escape(w) for w in n.split())
        lines = {text.count("\n", 0, m.start()) + 1 for m in re.finditer(r"(?<!\w)" + words + r"(?!\w)", text, re.I)}
        hits += [(i, f"customer or person name without written consent: {n}") for i in lines]
    for i, line in enumerate(text.split("\n"), 1):
        m = GREETING.search(line)
        if m and m.group(3) not in POLITE:
            hits.append((i, f"greeting uses a personal name: {m.group(0)}"))
        for p in PLACEHOLDER.findall(line):
            hits.append((i, f"unfilled placeholder: {p}"))
    return sorted(hits)


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "sales-enablement-manager-agent"
CREW_KEYS = {'consent_file': ('--consent', None), 'names_file': ('--names', None)}


def _read_crew_keys(path):
    """Read `key: value` lines above the first `## ` heading of a .crew/ file. Missing file: no keys."""
    import re as _re
    keys = {}
    try:
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
    except OSError:
        return keys
    for line in text.splitlines():
        if line.startswith("## "):
            break
        m = _re.match(r"^\s*(?:[-*]\s+)?([A-Za-z0-9_]+):\s*(.+?)\s*$", line)
        if m:
            keys[m.group(1).lower()] = m.group(2)
    return keys


def _with_crew_profile(argv):
    """Take out --profile PATH (default .crew/profile.md) and fill flags the user did not type from the saved keys."""
    import os as _os
    path, rest, i = _os.path.join(".crew", "profile.md"), [], 0
    while i < len(argv):
        a = argv[i]
        if a == "--profile" and i + 1 < len(argv):
            path, i = argv[i + 1], i + 2
            continue
        if a.startswith("--profile="):
            path, i = a.split("=", 1)[1], i + 1
            continue
        rest.append(a)
        i += 1
    keys = _read_crew_keys(path)
    keys.update(_read_crew_keys(_os.path.join(_os.path.dirname(path) or ".", CREW_SLUG + ".md")))
    for key, (flag, sub) in CREW_KEYS.items():
        subs = (sub,) if isinstance(sub, str) else tuple(sub or ())
        if key not in keys or (subs and not any(x in rest for x in subs)) or "-h" in rest or "--help" in rest:
            continue
        if any(x == flag or x.startswith(flag + "=") for x in rest):
            continue
        rest += [flag, keys[key]]
    return rest


def main(argv):
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    if "--names" not in argv:
        print(__doc__)
        return 2
    names = load_list(argv[argv.index("--names") + 1])
    consented = load_list(argv[argv.index("--consent") + 1]) if "--consent" in argv else []
    skip = {argv.index("--names"), argv.index("--names") + 1}
    if "--consent" in argv:
        skip |= {argv.index("--consent"), argv.index("--consent") + 1}
    files = [a for i, a in enumerate(argv) if i not in skip]
    if not names:
        print("name_guard: the names list is empty, so nothing was checked", file=sys.stderr)
        return 2
    if not files:
        print("name_guard: no file to check was given, so nothing was checked", file=sys.stderr)
        return 2
    texts = [(f, read(f)) for f in files]
    total = 0
    for f, text in texts:
        for line, msg in scan(text, names, consented):
            total += 1
            print(f"{f}:{line}: {msg}")
    print(f"name_guard: {total} finding(s), {len(files)} file{'s' if len(files) != 1 else ''} read, {len(names)} name{'s' if len(names) != 1 else ''} looked for")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
