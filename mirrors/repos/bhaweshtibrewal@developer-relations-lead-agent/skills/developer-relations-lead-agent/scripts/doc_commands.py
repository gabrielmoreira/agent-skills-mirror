#!/usr/bin/env python3
"""List every shell command in Markdown docs as a numbered run list with file and line.

    python3 doc_commands.py docs/                 table to stdout (Markdown), ready to fill in
    python3 doc_commands.py docs/ README.md --tsv  tab-separated: number, file, line, command

Reads fenced blocks tagged bash, sh, shell, zsh or console. In console blocks only lines that start with "$ " count;
the rest is output. Lines ending in a backslash, here-documents, loops and open quotes are kept together as one command.
Comment lines are skipped. A block whose fence line is directly preceded by <!-- no-run --> or {/* no-run */} (blank lines
allowed between) is skipped. Untagged blocks are skipped unless --include-untagged is given, and the count says how many.
Not seen: commands inside a sentence, in tabs that a site builds from components and in PowerShell or cmd blocks.
Standard library only. Reads files, writes nothing, runs nothing: run_docs.py runs them.
Exit codes: 0 commands found, 2 a path is missing or no command was found.
"""
import argparse
import pathlib
import re
import shlex
import sys

SHELL_TAGS = {"bash", "sh", "shell", "zsh", "console"}
FENCE = re.compile(r"^\s*(```+|~~~+)\s*([\w+-]*)")
NO_RUN = {"<!-- no-run -->", "{/* no-run */}"}
HERE = re.compile(r"<<-?\s*([\"']?)([A-Za-z_]\w*)\1")
SUFFIXES = {".md", ".mdx", ".markdown"}


def is_open(cmd):
    """True while a command goes on in the next line: a here-document, a quote or a loop that is not closed."""
    m = HERE.search(cmd)
    if m and "\n" + m.group(2) not in re.sub(r"\n[ \t]+", "\n", cmd):
        return True
    if m:
        return False
    try:
        words = shlex.split(cmd, comments=True)
    except ValueError:
        return True
    starts = re.findall(r"(?:^|[;\n&|]|\bdo\b|\bthen\b)[ \t]*(for|while|until|if|case)\b", cmd)
    ends = re.findall(r"(?:^|[;\n&|])[ \t]*(done|fi|esac)\b", cmd)
    return bool(words) and len(starts) > len(ends)


def untagged_blocks(text):
    n, fence = 0, None
    for line in text.splitlines():
        m = FENCE.match(line)
        if fence and line.strip().startswith(fence):
            fence = None
        elif m and not fence:
            fence, n = m.group(1)[:3], n + (m.group(2) == "")
    return n


def has_end(lines, j, fence, whole):
    """Look ahead in the block: an open quote that never closes is a typo in the docs, not a long command."""
    for line in lines[j + 1:]:
        if line.strip().startswith(fence[:3]):
            return False
        whole += "\n" + line
        if not is_open(whole):
            return True
    return False


def commands_in(text, include_untagged=False):
    """Yield (line_number, command) for every runnable command in one Markdown text."""
    lines = text.splitlines()
    i, out = 0, []
    while i < len(lines):
        m = FENCE.match(lines[i])
        if not m:
            i += 1
            continue
        fence, tag = m.group(1), m.group(2).lower()
        prev = i - 1
        while prev >= 0 and not lines[prev].strip():
            prev -= 1
        skip = prev >= 0 and lines[prev].strip() in NO_RUN
        wanted = tag in SHELL_TAGS or (include_untagged and tag == "")
        j = i + 1
        pending, start = "", None
        while j < len(lines) and not lines[j].strip().startswith(fence[:3]):
            raw = lines[j]
            if wanted and not skip:
                s = raw.strip()
                if tag == "console":
                    if not s.startswith("$ ") and not pending:
                        j += 1
                        continue
                    s = s[2:] if s.startswith("$ ") else s
                else:
                    s = s[2:] if s.startswith("$ ") else s
                if not pending and (not s or s.startswith("#")):
                    j += 1
                    continue
                if start is None:
                    start = j + 1
                whole = pending + (raw if HERE.search(pending) else s)
                if s.endswith("\\") and not HERE.search(pending):
                    pending += s[:-1].rstrip() + " "
                elif is_open(whole) and has_end(lines, j, fence, whole):
                    pending = whole + "\n"
                else:
                    out.append((start, whole.strip()))
                    pending, start = "", None
            j += 1
        if pending:
            out.append((start, pending.strip()))
        i = j + 1
    return out


def find_files(paths):
    files = []
    for p in map(pathlib.Path, paths):
        if p.is_dir():
            files += sorted(f for f in p.rglob("*") if f.suffix.lower() in SUFFIXES and f.is_file())
        elif p.is_file():
            files.append(p)
        else:
            raise FileNotFoundError(str(p))
    return files


def collect(paths, include_untagged=False):
    rows = []
    for f in find_files(paths):
        for line, cmd in commands_in(f.read_text(encoding="utf-8", errors="replace"), include_untagged):
            rows.append((str(f), line, cmd))
    return rows


def render(rows, tsv=False):
    if tsv:
        rows = [(f, line, cmd.replace("\n", "\\n").replace("\t", " ")) for f, line, cmd in rows]
        return "".join(f"{n}\t{f}\t{line}\t{cmd}\n" for n, (f, line, cmd) in enumerate(rows, 1))
    out = ["| # | File:line | Command | Result (pass / fail / not run: reason) | Fix or bug link |",
           "|---|---|---|---|---|"]
    for n, (f, line, cmd) in enumerate(rows, 1):
        first, *more = cmd.split("\n")
        safe = first.replace("|", "\\|") + (f" (and {len(more)} more lines)" if more else "")
        out.append(f"| {n} | {f}:{line} | `{safe}` | | |")
    out.append("")
    out.append(f"{len(rows)} command(s). Run them with run_docs.py, against a test account. Never real keys.")
    return "\n".join(out) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("paths", nargs="+", help="Markdown files or folders")
    ap.add_argument("--tsv", action="store_true", help="tab-separated output instead of a Markdown table")
    ap.add_argument("--include-untagged", action="store_true", help="also read fenced blocks with no language tag")
    a = ap.parse_args(argv)
    try:
        rows = collect(a.paths, a.include_untagged)
    except OSError as e:
        print(f"doc_commands: no such file or folder: {e}", file=sys.stderr)
        return 2
    files = find_files(a.paths)
    bare = 0 if a.include_untagged else sum(untagged_blocks(f.read_text(encoding="utf-8", errors="replace")) for f in files)
    if bare:
        print(f"doc_commands: {bare} block(s) without a language tag were not read. --include-untagged reads them", file=sys.stderr)
    if not rows:
        print(f"doc_commands: no command found in {len(files)} Markdown file(s)", file=sys.stderr)
        return 2
    sys.stdout.write(render(rows, a.tsv))
    return 0


if __name__ == "__main__":
    sys.exit(main())
