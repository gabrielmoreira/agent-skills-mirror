#!/usr/bin/env python3
"""Check game translation files. Standard library only.

Reads CSV/TSV string tables (Godot, Unity Localization exports, generic key + locale columns)
and gettext .po/.pot files (Godot, Unreal Engine, any gettext pipeline).

Checks:
  * files that aren't UTF-8, a BOM in Godot CSVs, rows with more cells than the header
    (usually an unquoted comma), header cells that aren't locale codes (Godot)
  * empty, duplicate and whitespace-padded keys (msgctxt + msgid for PO)
  * placeholders that differ between source and translation: {0} {name} %s %d %1$s %(name)s
  * rich-text tags that differ: [b]..[/b], <color=..>..</color>, UE rich text <Bold>..</>
  * leading/trailing whitespace and line-break differences, untranslated copies of the source
  * translations much wider than the source (--max-ratio, CJK counts double): likely UI overflow
  * missing translations and fuzzy entries per locale (errors with --strict)
  * PO plural forms that don't match the Plural-Forms header; .po files behind their .pot
  * Godot: translations not registered in project.godot, registered files that don't exist
  * --code DIR: keys used in tr()/tr_n()/atr()/Tr()/TrN() calls that no table defines

Usage:
  python loc_check.py PATH [PATH ...] [--source en] [--code DIR] [--strict] [--max-ratio 1.5]
                      [--json] [--max N]
Exit code: 0 = no errors, 1 = errors, 2 = no translation files found.
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import os
import re
import sys
import unicodedata
from collections import Counter
from dataclasses import asdict, dataclass, field
from pathlib import Path

SKIP_DIRS = {".git", ".godot", ".import", ".venv", "__pycache__", "node_modules", "Library", "Temp", "Logs",
             "obj", "bin", "Build", "Builds", "Intermediate", "Saved", "DerivedDataCache", "Binaries"}
LOCALE_STRICT = re.compile(r"^[a-z]{2,3}(?:[_-][A-Z][a-z]{3})?(?:[_-](?:[A-Z]{2}|\d{3}))?(?:[_-][A-Za-z0-9]+)*$")
LOCALE_LOOSE = re.compile(r"^[A-Za-z]{2,3}(?:[_-][A-Za-z0-9]+)*$")
ISO639_1 = set("""aa ab ae af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da
de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io
is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my
na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq
sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu
fil haw yue ast ckb""".split())
UNITY_LOCALE_COL = re.compile(r"^(.+?)\s*\(([A-Za-z]{2,3}(?:[_-][A-Za-z0-9]+)*)\)$")
PRINTF = re.compile(r"%%|%\((\w+)\)[-+0#]*\d*(?:\.\d+)?[sdifeEgGxXcr]"
                    r"|%(?:(\d+)\$)?[-+0#]*(?:\d+|\*)?(?:\.(?:\d+|\*))?([sdifeEgGxXcv])")
ANGLE_TAG = re.compile(r"</>|<(/?)([A-Za-z][\w-]*)(?:[=\s][^<>]*)?/?>")
BBCODE_NAMES = ("b|i|u|s|code|center|left|right|fill|indent|url|img|font|font_size|color|bgcolor|fgcolor|"
                "outline_size|outline_color|table|cell|ul|ol|lb|rb|lrm|rlm|wave|tornado|shake|fade|rainbow|"
                "pulse|hint|p|br|hr|dropcap|opentype_features|lang|char|quote")
BBCODE_TAG = re.compile(r"\[(/?)(" + BBCODE_NAMES + r")(?:[=\s][^\]]*)?\]")
PO_KEYWORD = re.compile(r'^(msgctxt|msgid_plural|msgid|msgstr)(?:\[(\d+)\])?\s+(".*")\s*$')
PO_STRING = re.compile(r'^"((?:[^"\\]|\\.)*)"$')
MARKUP = re.compile(r"\{[^}]*\}|%\S|<[^>]*>|\[[^\]]*\]")  # placeholders and tags, dropped before measuring text
MAX_RATIO = 1.5        # length-ratio: translation display width / source display width
MIN_RATIO_WIDTH = 12   # length-ratio: shorter sources are skipped ("OK" -> "Aceptar" fits fine)
# gettext Plural-Forms per language, from the GNU gettext manual. Languages where sources disagree on whole numbers
# (Irish, Welsh, Latvian) are left out rather than guessed.
_SLAVIC_3 = "(n%10==1 && n%100!=11 ? 0 : n%10>=2 && n%10<=4 && (n%100<10 || n%100>=20) ? 1 : 2)"
PLURAL_FORMS = {
    **{k: (1, "0") for k in ("ja", "zh", "ko", "vi", "th", "id", "ms")},
    **{k: (2, "(n != 1)") for k in ("en", "de", "nl", "sv", "da", "nb", "nn", "no", "fi", "it", "es", "el", "hu",
                                     "bg", "et", "ca", "eu", "gl")},
    **{k: (2, "(n > 1)") for k in ("fr", "tr")},
    "pt": (2, "(n != 1)"),  # pt_BR is often (n > 1); only the count is compared
    **{k: (3, _SLAVIC_3) for k in ("ru", "uk", "be", "sr", "hr", "bs")},
    "pl": (3, "(n==1 ? 0 : n%10>=2 && n%10<=4 && (n%100<10 || n%100>=20) ? 1 : 2)"),
    "cs": (3, "(n==1) ? 0 : (n>=2 && n<=4) ? 1 : 2"),
    "sk": (3, "(n==1) ? 0 : (n>=2 && n<=4) ? 1 : 2"),
    "lt": (3, "(n%10==1 && n%100!=11 ? 0 : n%10>=2 && (n%100<10 || n%100>=20) ? 1 : 2)"),
    "ro": (3, "(n==1 ? 0 : (n==0 || (n%100 > 0 && n%100 < 20)) ? 1 : 2)"),
    "sl": (4, "(n%100==1 ? 0 : n%100==2 ? 1 : n%100==3 || n%100==4 ? 2 : 3)"),
    "ar": (6, "(n==0 ? 0 : n==1 ? 1 : n==2 ? 2 : n%100>=3 && n%100<=10 ? 3 : n%100>=11 ? 4 : 5)"),
}
# CLDR adds a "many" form for 1 000 000, 2 000 000 ... in these languages, and tools that follow CLDR write
# nplurals=3 headers for them. That is just as correct, so it isn't flagged.
PLURAL_FORMS_CLDR = {k: 3 for k in ("fr", "es", "it", "pt", "ca")}
CALL_START = re.compile(r"(?<![\w$])(tr_n|atr_n|TrN|tr|atr|Tr|TranslationServer\.(?:translate_plural|translate|"
                        r"TranslatePlural|Translate))\s*\(")


@dataclass
class Finding:
    severity: str
    code: str
    file: str
    message: str
    line: int | None = None
    locale: str | None = None
    key: str | None = None


@dataclass
class Entry:
    key: str
    line: int
    context: str = ""
    source: str | None = None           # source-language text (CSV source column, PO msgid)
    plural: str | None = None           # CSV ?plural column, PO msgid_plural
    texts: dict[str, list[str]] = field(default_factory=dict)  # locale -> [form0, form1, ...]
    fuzzy: bool = False


@dataclass
class Table:
    file: str
    path: Path
    fmt: str                            # godot-csv | unity-csv | csv | po | pot
    source_locale: str | None
    locales: list[str]
    entries: list[Entry]
    nplurals: int | None = None
    header_line: int | None = None      # PO header entry (msgid "")


# ---------------------------------------------------------------- string marks

def braces(s: str) -> set[str]:
    """Top-level {placeholders}: {0} {name} {0:N2} {count:plural:...}. {{ and }} are escapes."""
    out, i, n = set(), 0, len(s)
    while i < n:
        if s.startswith("{{", i) or s.startswith("}}", i):
            i += 2
            continue
        if s[i] == "{":
            depth, j = 1, i + 1
            while j < n and depth:
                depth += (s[j] == "{") - (s[j] == "}")
                j += 1
            if depth:
                break
            name = re.split(r"[:,]", s[i + 1:j - 1], maxsplit=1)[0].strip()
            if re.fullmatch(r"[\w.\[\]-]{0,40}", name):
                out.add("{" + name + "}")
            i = j
            continue
        i += 1
    return out


@dataclass
class Marks:
    braces: set[str]
    named: set[str]
    positional: set[str]
    sequence: list[str]
    tags: Counter
    newlines: int
    lead: bool
    trail: bool

    @classmethod
    def of(cls, s: str) -> "Marks":
        named, positional, seq = set(), set(), []
        for m in PRINTF.finditer(s):
            if m.group(0) == "%%":
                continue
            if m.group(1):
                named.add(m.group(0))
            elif m.group(2):
                positional.add(f"%{m.group(2)}${m.group(3).replace('i', 'd')}")
            else:
                seq.append("%" + m.group(3).replace("i", "d"))
        tags = Counter()
        for m in ANGLE_TAG.finditer(s):
            tags["</>" if m.group(0) == "</>" else f"<{m.group(1)}{m.group(2)}>"] += 1
        for m in BBCODE_TAG.finditer(s):
            tags[f"[{m.group(1)}{m.group(2).lower()}]"] += 1
        return cls(braces(s), named, positional, seq, tags, s.count("\n") + s.count("\\n"),
                   s[:1].isspace(), s[-1:].isspace())


def plain(s: str) -> str:
    """Text without placeholders and rich-text tags."""
    return MARKUP.sub("", s)


def display_width(s: str) -> int:
    """Columns on screen: wide and full-width (CJK) characters count 2; line breaks, combining and format marks 0."""
    w = 0
    for ch in plain(s).replace("\\n", "\n"):
        if unicodedata.combining(ch) or unicodedata.category(ch) in ("Cc", "Cf", "Me"):
            continue
        w += 2 if unicodedata.east_asian_width(ch) in ("W", "F") else 1
    return w


def length_problem(src_width: int, text: str, max_ratio: float) -> str | None:
    if not max_ratio or src_width < MIN_RATIO_WIDTH:
        return None
    width = display_width(text)
    if width <= src_width * max_ratio:
        return None
    return (f"Translation is {width / src_width:.1f}x the source's display width ({width} vs {src_width} columns, "
            f"limit {max_ratio:g}x). Check that it fits its button or label.")


def placeholder_problem(src: Marks, tr: Marks, extra_only: bool = False) -> str | None:
    parts = []
    for a, b in ((src.braces, tr.braces), (src.named, tr.named), (src.positional, tr.positional)):
        missing, extra = sorted(a - b), sorted(b - a)
        if missing and not extra_only:
            parts.append("missing " + " ".join(missing))
        if extra:
            parts.append("unknown " + " ".join(extra))
    if extra_only:
        unknown = sorted(set(tr.sequence) - set(src.sequence))
        if unknown:
            parts.append("unknown " + " ".join(unknown))
    elif src.sequence != tr.sequence:
        parts.append(f"printf placeholders differ: source '{' '.join(src.sequence) or '-'}', "
                     f"translation '{' '.join(tr.sequence) or '-'}' (count, order and type must match)")
    return "; ".join(parts) or None


# ---------------------------------------------------------------- readers

def read_text(path: Path, rel: str, findings: list[Finding]) -> tuple[str | None, bool]:
    raw = path.read_bytes()
    bom = raw.startswith(b"\xef\xbb\xbf")
    try:
        return raw.decode("utf-8-sig"), bom
    except UnicodeDecodeError as e:
        findings.append(Finding("error", "not-utf8", rel,
                                f"Not valid UTF-8 (byte {e.start}). Re-save as UTF-8: in Excel use 'CSV UTF-8', or use "
                                "LibreOffice / Google Sheets. Accented and non-Latin text is garbled otherwise."))
        return None, bom


def csv_kind(path: Path, header: list[str], explicit: bool) -> str | None:
    """godot-csv / unity-csv / csv, or None if this CSV is not a translation table."""
    imp = path.with_name(path.name + ".import")
    if imp.is_file():
        m = re.search(r'^importer="([^"]+)"', imp.read_text(encoding="utf-8", errors="replace"), re.M)
        if m:
            return "godot-csv" if m.group(1) == "csv_translation" else None
    if any(UNITY_LOCALE_COL.match(h) and not h.lower().endswith("comments") for h in header):
        return "unity-csv"
    langs = [h for h in header[1:] if LOCALE_STRICT.match(h) and lang(h) in ISO639_1]
    if len(langs) >= (1 if explicit else 2):  # folder scans skip data tables with one 'id'/'hi' column
        return "godot-csv" if find_godot_project(path) else "csv"
    return None


def parse_csv(path: Path, rel: str, text: str, bom: bool, source: str | None,
              findings: list[Finding], explicit: bool) -> Table | None:
    first = text.split("\n", 1)[0]
    delim = "\t" if path.suffix.lower() == ".tsv" else max(",;\t", key=first.count)
    rows = []
    reader = csv.reader(io.StringIO(text, newline=""), delimiter=delim)
    prev = 0
    try:
        for row in reader:
            rows.append((prev + 1, row))
            prev = reader.line_num
    except csv.Error as e:
        findings.append(Finding("error", "malformed-csv", rel, f"CSV parse error: {e}", reader.line_num))
        return None
    if not rows:
        return None
    header = [h.strip() for h in rows[0][1]]
    kind = csv_kind(path, header, explicit)
    if kind is None:
        if explicit:
            findings.append(Finding("warning", "not-a-table", rel,
                                    "No locale columns found (expected e.g. 'keys,en,fr' or Unity's 'Key,Id,English(en)'). Skipped."))
        return None
    if kind == "godot-csv" and bom:
        findings.append(Finding("warning", "bom", rel, "File starts with a UTF-8 BOM. Godot's docs ask for UTF-8 without BOM."))

    key_col, ctx_col, plural_col, loc_cols = 0, None, None, {}
    if kind == "unity-csv":
        lower = [h.lower() for h in header]
        key_col = lower.index("key") if "key" in lower else lower.index("id") if "id" in lower else 0
    for i, h in enumerate(header):
        if kind == "unity-csv":
            m = UNITY_LOCALE_COL.match(h)
            if m and not h.lower().endswith("comments"):
                loc_cols[i] = m.group(2)
            continue
        if i == 0:
            continue  # Godot ignores the top-left cell
        if h == "?context":
            ctx_col = i
        elif h == "?plural":
            plural_col = i
        elif h.startswith(("_", "?")) or h == "":
            continue  # comment column
        elif LOCALE_LOOSE.match(h) if kind == "godot-csv" else (LOCALE_STRICT.match(h) and lang(h) in ISO639_1):
            loc_cols[i] = h
        elif kind == "godot-csv":
            findings.append(Finding("error", "bad-locale", rel,
                                    f"Header '{h}' is not a locale code. Godot expects codes like en, fr, pt_BR, zh_Hans; "
                                    "start the header with '_' to make it a comment column.", 1))
    locales = list(dict.fromkeys(loc_cols.values()))
    if not locales:
        return None
    src = source if source in locales else ("en" if "en" in locales else locales[0])
    entries: list[Entry] = []
    seen: dict[tuple[str, str], int] = {}
    for line, row in rows[1:]:
        if not any(c.strip() for c in row):
            continue
        if len(row) > len(header):
            findings.append(Finding("error", "malformed-row", rel,
                                    f"Row has {len(row)} cells but the header has {len(header)}. Usually a comma inside "
                                    "unquoted text: wrap that text in double quotes.", line, key=row[key_col] if row else None))
            continue
        cell = lambda i: row[i] if i is not None and i < len(row) else ""  # noqa: E731
        key = cell(key_col)
        if key == "?pluralrule":
            continue
        if not key.strip():
            if plural_col is None:
                findings.append(Finding("error", "empty-key", rel, "Row has text but no key.", line))
            continue
        if key != key.strip():
            findings.append(Finding("warning", "key-whitespace", rel,
                                    f"Key '{key}' has leading/trailing spaces, so tr(\"{key.strip()}\") won't find it.", line, key=key))
        ctx = cell(ctx_col)
        if (key, ctx) in seen:
            findings.append(Finding("error", "duplicate-key", rel,
                                    f"Key '{key}'{f' (context {ctx!r})' if ctx else ''} is defined again; first on line {seen[(key, ctx)]}. "
                                    "Only one of them is used.", line, key=key))
            continue
        seen[(key, ctx)] = line
        e = Entry(key=key, line=line, context=ctx, source=cell(next(i for i, l in loc_cols.items() if l == src)),
                  plural=cell(plural_col) or None)
        for i, loc in loc_cols.items():
            e.texts[loc] = [cell(i)]
        entries.append(e)
    return Table(rel, path, kind, src, locales, entries)


def po_unquote(lit: str) -> str | None:
    m = PO_STRING.match(lit)
    if not m:
        return None
    esc = {"n": "\n", "t": "\t", "r": "\r", '"': '"', "\\": "\\", "a": "\a", "b": "\b", "f": "\f", "v": "\v"}
    return re.sub(r"\\(.)", lambda x: esc.get(x.group(1), x.group(0)), m.group(1))


def parse_po(path: Path, rel: str, text: str, findings: list[Finding]) -> Table:
    entries: list[dict] = []
    cur: dict | None = None
    last: tuple | None = None
    flags: set[str] = set()

    def finish():
        nonlocal cur, last
        if cur is not None and cur["msgid"] is not None:
            entries.append(cur)
        cur, last = None, None

    for no, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not line:
            finish()
            continue
        if line.startswith("#"):
            if cur is not None and cur["msgstr"]:
                finish()
            if line.startswith("#,"):
                flags |= {f.strip() for f in line[2:].split(",") if f.strip()}
            continue
        if line.startswith('"'):
            val = po_unquote(line)
            if last is None or val is None:
                findings.append(Finding("error", "po-syntax", rel, f"Unexpected line: {line[:60]}", no))
                continue
            kw, idx = last
            if kw == "msgstr":
                cur["msgstr"][idx] += val
            else:
                cur[kw] += val
            continue
        m = PO_KEYWORD.match(line)
        val = po_unquote(m.group(3)) if m else None
        if not m or val is None:
            findings.append(Finding("error", "po-syntax", rel, f"Unexpected line: {line[:60]}", no))
            continue
        kw = m.group(1)
        if kw in ("msgctxt", "msgid") and cur is not None and (cur["msgid"] is not None or (kw == "msgctxt" and cur["msgctxt"] is not None)):
            finish()
        if cur is None:
            if kw not in ("msgctxt", "msgid"):
                findings.append(Finding("error", "po-syntax", rel, f"{kw} without msgid.", no))
                continue
            cur = {"line": no, "msgctxt": None, "msgid": None, "msgid_plural": None, "msgstr": {}, "flags": flags}
            flags = set()
        if kw == "msgstr":
            idx = int(m.group(2) or 0)
            cur["msgstr"][idx] = val
            last = ("msgstr", idx)
        else:
            cur[kw] = val
            last = (kw, None)
    finish()

    header = next((e for e in entries if e["msgid"] == "" and e["msgctxt"] is None), None)
    meta = {}
    if header:
        for hl in header["msgstr"].get(0, "").split("\n"):
            if ":" in hl:
                k, v = hl.split(":", 1)
                meta[k.strip().lower()] = v.strip()
    is_pot = path.suffix.lower() == ".pot"
    if is_pot:
        locale = None
    elif meta.get("language"):
        locale = meta["language"]
    else:  # Godot: locale/fr.po, Unreal: Localization/Game/fr/Game.po
        locale = path.stem if LOCALE_LOOSE.match(path.stem) or not LOCALE_LOOSE.match(path.parent.name) else path.parent.name
    np_match = re.search(r"nplurals\s*=\s*(\d+)", meta.get("plural-forms", ""))
    table = Table(rel, path, "pot" if is_pot else "po", None, [locale] if locale else [], [],
                  int(np_match.group(1)) if np_match else None, header["line"] if header else None)
    seen: dict[tuple[str, str], int] = {}
    for e in entries:
        if e is header:
            continue
        k = (e["msgctxt"] or "", e["msgid"])
        if k in seen:
            findings.append(Finding("error", "duplicate-key", rel,
                                    f"msgid {e['msgid']!r}{f' (msgctxt {k[0]!r})' if k[0] else ''} is defined again; first on "
                                    f"line {seen[k]}. msgfmt rejects the file.", e["line"], locale, e["msgid"]))
            continue
        seen[k] = e["line"]
        forms = [e["msgstr"].get(i, "") for i in range(max(e["msgstr"], default=0) + 1)] if e["msgstr"] else [""]
        ent = Entry(key=e["msgid"], line=e["line"], context=e["msgctxt"] or "", source=e["msgid"],
                    plural=e["msgid_plural"], fuzzy="fuzzy" in e["flags"])
        if locale:
            ent.texts[locale] = forms
        table.entries.append(ent)
    return table


# ---------------------------------------------------------------- godot project

_godot_cache: dict[Path, Path | None] = {}


def find_godot_project(path: Path) -> Path | None:
    d = path.resolve().parent
    chain = []
    while True:
        if d in _godot_cache:
            res = _godot_cache[d]
            break
        chain.append(d)
        if (d / "project.godot").is_file():
            res = d
            break
        if d.parent == d:
            res = None
            break
        d = d.parent
    for c in chain:
        _godot_cache[c] = res
    return res


def registered_translations(project: Path) -> list[str]:
    text = (project / "project.godot").read_text(encoding="utf-8", errors="replace")
    m = re.search(r"^locale/translations\s*=\s*(?:Packed|Pool)StringArray\((.*)\)\s*$", text, re.M)
    return re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1)) if m else []


def check_godot_registration(tables: list[Table], findings: list[Finding], rel) -> None:
    projects: dict[Path, list[Table]] = {}
    for t in tables:
        if t.fmt in ("godot-csv", "po"):
            proj = find_godot_project(t.path)
            if proj:
                projects.setdefault(proj, []).append(t)
    for proj, ts in projects.items():
        listed = registered_translations(proj)
        for t in ts:
            res = "res://" + t.path.resolve().relative_to(proj).as_posix()
            if t.fmt == "po":
                ok = res in listed
            else:
                stem = res.rsplit(".", 1)[0] + "."
                ok = any(p.startswith(stem) and p.endswith(".translation") for p in listed)
            if not ok:
                findings.append(Finding("warning", "not-registered", t.file,
                                        "Not listed in Project Settings > Localization > Translations, so Godot never loads it."
                                        + (" Add the generated .translation files." if t.fmt == "godot-csv" else "")))
        for p in listed:
            if not p.startswith("res://"):
                continue
            disk = proj / p[6:]
            if p.endswith(".translation"):
                base = disk.name.split(".")[0]
                exists = disk.exists() or (disk.parent / f"{base}.csv").exists()
            else:
                exists = disk.exists()
            if not exists:
                findings.append(Finding("error", "registered-file-missing", rel(proj / "project.godot"),
                                        f"locale/translations lists {p}, which doesn't exist."))


# ---------------------------------------------------------------- code scan

def read_string_arg(text: str, i: int) -> tuple[str | None, int]:
    """Parse a string literal argument at text[i:], return (value, index after it)."""
    while i < len(text) and text[i] in " \t\r\n&":
        i += 1
    if i >= len(text) or text[i] not in "\"'":
        return None, i
    q, j, out = text[i], i + 1, []
    while j < len(text) and text[j] != q:
        if text[j] == "\\" and j + 1 < len(text):
            out.append({"n": "\n", "t": "\t"}.get(text[j + 1], text[j + 1]))
            j += 2
            continue
        if text[j] == "\n":
            return None, j
        out.append(text[j])
        j += 1
    return "".join(out), j + 1


def scan_code(root: Path) -> tuple[list[tuple[str, int, str]], set[str]]:
    """Return (tr keys with file/line, every string literal seen in code and scenes)."""
    calls, literals = [], set()
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith(".")]
        for fn in filenames:
            p = Path(dirpath) / fn
            if p.suffix not in (".gd", ".cs", ".tscn", ".tres"):
                continue
            try:
                text = p.read_text(encoding="utf-8-sig", errors="replace")
            except OSError:
                continue
            literals.update(re.findall(r'"((?:[^"\\\n]|\\.)*)"', text))
            if p.suffix in (".tscn", ".tres"):
                continue
            literals.update(re.findall(r"'((?:[^'\\\n]|\\.)*)'", text))
            comment = "#" if p.suffix == ".gd" else "//"
            for m in CALL_START.finditer(text):
                ls = text.rfind("\n", 0, m.start()) + 1
                if text[ls:m.start()].lstrip().startswith(comment) or text[ls:m.start()].lstrip().startswith("func "):
                    continue
                key, _ = read_string_arg(text, m.end())
                if key is not None:
                    calls.append((p.as_posix(), text.count("\n", 0, m.start()) + 1, key))
    return calls, literals


# ---------------------------------------------------------------- checks

def lang(loc: str | None) -> str:
    return re.split(r"[_-]", loc or "")[0].lower()


def check_plural_header(t: Table, findings: list[Finding]) -> None:
    """A Plural-Forms header copied from another language: the engine picks the wrong form for some numbers."""
    loc = t.locales[0] if t.locales else None
    want = PLURAL_FORMS.get(lang(loc))
    if t.nplurals is None or want is None or t.nplurals in (want[0], PLURAL_FORMS_CLDR.get(lang(loc))):
        return
    findings.append(Finding("warning", "plural-forms-language", t.file,
                            f"Plural-Forms says nplurals={t.nplurals}, but {lang(loc)} has {want[0]} plural form"
                            f"{'s' if want[0] > 1 else ''}, so some numbers get the wrong form. Standard gettext header: "
                            f"\"Plural-Forms: nplurals={want[0]}; plural={want[1]};\". Then give every plural entry "
                            f"{want[0]} msgstr[n] forms.", t.header_line, loc))


def check_table(t: Table, findings: list[Finding], strict: bool, max_ratio: float = MAX_RATIO) -> dict:
    stats = {}
    if t.fmt == "pot":
        return stats  # templates have no translations
    if t.fmt == "po":
        check_plural_header(t, findings)
    plural_warned = False
    for loc in t.locales:
        if t.fmt != "po" and loc == t.source_locale:
            stats[loc] = {"translated": sum(bool(e.source) for e in t.entries), "total": len(t.entries)}
            continue
        missing, fuzzy, same = [], [], []
        for e in t.entries:
            forms = e.texts.get(loc, [""])
            if e.fuzzy:
                fuzzy.append(e)
                continue
            if not any(forms) or (e.plural and t.fmt == "po" and not all(forms)):
                if e.source:
                    missing.append(e)
                continue
            if not e.source:
                continue
            if t.fmt == "po" and e.plural:
                if t.nplurals is None and not plural_warned:
                    plural_warned = True
                    findings.append(Finding("warning", "no-plural-forms", t.file,
                                            "Plural entries but no Plural-Forms header, so the engine can't pick a form.", locale=loc))
                elif t.nplurals is not None and len(forms) != t.nplurals:
                    findings.append(Finding("error", "plural-count", t.file,
                                            f"{len(forms)} plural forms, but Plural-Forms says nplurals={t.nplurals}.",
                                            e.line, loc, e.key))
            src_marks = Marks.of(e.source)
            src_width = max(display_width(e.source), display_width(e.plural or ""))
            for i, form in enumerate(forms):
                prob = form and length_problem(src_width, form, max_ratio)
                if prob:
                    findings.append(Finding("info", "length-ratio", t.file,
                                            (f"Plural form {i}: " if len(forms) > 1 else "") + prob, e.line, loc, e.key))
            if e.plural:
                both = Marks.of(e.source + "\x00" + e.plural)
                for form in forms:
                    prob = form and placeholder_problem(both, Marks.of(form), extra_only=True)
                    if prob:
                        findings.append(Finding("error", "placeholder-mismatch", t.file, prob, e.line, loc, e.key))
                continue
            text = forms[0]
            tr_marks = Marks.of(text)
            prob = placeholder_problem(src_marks, tr_marks)
            if prob:
                findings.append(Finding("error", "placeholder-mismatch", t.file, prob, e.line, loc, e.key))
            if src_marks.tags != tr_marks.tags:
                diff = (src_marks.tags - tr_marks.tags) + (tr_marks.tags - src_marks.tags)
                findings.append(Finding("warning", "tag-mismatch", t.file,
                                        f"Rich-text tags differ from the source: {' '.join(sorted(diff))}. Broken tags show as raw text "
                                        "or style the rest of the line.", e.line, loc, e.key))
            if (src_marks.lead, src_marks.trail) != (tr_marks.lead, tr_marks.trail):
                findings.append(Finding("warning", "whitespace-mismatch", t.file,
                                        "Leading/trailing whitespace differs from the source. If the code concatenates this "
                                        "string, words run together or gaps appear.", e.line, loc, e.key))
            if src_marks.newlines != tr_marks.newlines:
                findings.append(Finding("info", "newline-mismatch", t.file,
                                        f"{tr_marks.newlines} line breaks, source has {src_marks.newlines}.", e.line, loc, e.key))
            if (text == e.source and lang(loc) != lang(t.source_locale or "en")
                    and len(re.findall(r"[^\W\d_]", plain(text))) >= 4):
                same.append(e)
        total = len([e for e in t.entries if e.source])
        stats[loc] = {"translated": total - len(missing) - len(fuzzy), "total": total}
        for code, items, sev, msg in (
            ("missing-translation", missing, "error" if strict else "warning", "untranslated"),
            ("fuzzy", fuzzy, "error" if strict else "warning",
             "marked fuzzy; Godot and msgfmt ignore fuzzy entries until a translator reviews them"),
            ("same-as-source", same, "info", "identical to the source text (untranslated copy?)"),
        ):
            if items:
                keys = ", ".join(e.key[:40] for e in items[:8]) + (" ..." if len(items) > 8 else "")
                findings.append(Finding(sev, code, t.file, f"{len(items)} of {total} strings {msg}: {keys}",
                                        items[0].line, loc))
    return stats


def check_templates(tables: list[Table], findings: list[Finding], strict: bool) -> None:
    pots = [t for t in tables if t.fmt == "pot"]
    for po in (t for t in tables if t.fmt == "po"):
        cands = [p for p in pots if p.path.parent == po.path.parent] or \
                [p for p in pots if p.path.parent == po.path.parent.parent]
        if len(cands) != 1:
            continue
        pot = cands[0]
        have = {(e.context, e.key) for e in po.entries}
        want = {(e.context, e.key) for e in pot.entries}
        missing = sorted(want - have, key=lambda k: k[1])
        if missing:
            findings.append(Finding("error" if strict else "warning", "outdated-po", po.file,
                                    f"{len(missing)} strings from {pot.path.name} are missing. Update it with: msgmerge --update "
                                    f"{po.path.name} {pot.path.name}  (first: {missing[0][1][:40]!r})", locale=po.locales[0]))
        obsolete = want and sorted(have - want, key=lambda k: k[1])
        if obsolete:
            findings.append(Finding("info", "obsolete-entries", po.file,
                                    f"{len(obsolete)} entries are no longer in {pot.path.name} (msgmerge marks them obsolete).",
                                    locale=po.locales[0]))


def collect(paths: list[Path]) -> list[tuple[Path, bool]]:
    files = []
    for p in paths:
        if p.is_file():
            files.append((p, True))
        elif p.is_dir():
            for dirpath, dirnames, filenames in os.walk(p):
                dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS and not d.startswith("."))
                for fn in sorted(filenames):
                    if Path(fn).suffix.lower() in (".csv", ".tsv", ".po", ".pot"):
                        files.append((Path(dirpath) / fn, False))
    return files


def check(paths: list[Path], source: str | None = None, code: Path | None = None, strict: bool = False,
          max_ratio: float = MAX_RATIO) -> dict:
    missing = [str(p) for p in paths if not p.exists()]
    if missing:
        raise FileNotFoundError(f"not found: {', '.join(missing)}")
    dirs = [p.resolve() if p.is_dir() else p.resolve().parent for p in paths + ([code] if code else [])]
    try:
        base = Path(os.path.commonpath(dirs))
    except ValueError:  # different drives on Windows
        base = dirs[0]
    findings: list[Finding] = []

    def rel(p: Path) -> str:
        p = p.resolve()
        return p.relative_to(base).as_posix() if p.is_relative_to(base) else p.as_posix()

    tables: list[Table] = []
    for path, explicit in collect(paths):
        r = rel(path)
        text, bom = read_text(path, r, findings)
        if text is None:
            continue
        if path.suffix.lower() in (".po", ".pot"):
            tables.append(parse_po(path, r, text, findings))
        else:
            t = parse_csv(path, r, text, bom, source, findings, explicit)
            if t:
                tables.append(t)
    if not tables and not findings:
        raise FileNotFoundError("no translation tables found (.csv/.tsv with locale columns, .po, .pot)")

    report_tables = []
    for t in tables:
        stats = check_table(t, findings, strict, max_ratio)
        report_tables.append({"file": t.file, "format": t.fmt, "source_locale": t.source_locale,
                              "entries": len(t.entries), "locales": stats})
    check_templates(tables, findings, strict)
    check_godot_registration(tables, findings, rel)

    if code is not None:
        calls, literals = scan_code(code)
        known = {e.key for t in tables for e in t.entries}
        for file, line, key in calls:
            if key not in known:
                findings.append(Finding("warning", "unknown-key", rel(Path(file)),
                                        f"tr(\"{key}\") has no entry in any translation table, so it is never translated.",
                                        line, key=key))
        code_root = code.resolve()
        for t in tables:
            if t.fmt in ("po", "pot") or not t.path.resolve().is_relative_to(code_root):
                continue  # PO msgids are source text owned by the template generator
            unused = [e.key for e in t.entries if e.key not in literals]
            if unused:
                findings.append(Finding("info", "unused-keys", t.file,
                                        f"{len(unused)} keys never appear in code or scenes: "
                                        + ", ".join(unused[:8]) + (" ..." if len(unused) > 8 else "")))

    order = {"error": 0, "warning": 1, "info": 2}
    findings.sort(key=lambda f: (order[f.severity], f.file, f.line or 0, f.code, f.locale or ""))
    summary = {s: sum(1 for f in findings if f.severity == s) for s in ("error", "warning", "info")}
    return {"base": str(base), "tables": report_tables, "summary": summary, "findings": [asdict(f) for f in findings]}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="*", default=["."], help="translation files or folders to scan")
    ap.add_argument("--source", help="source locale column in CSV tables (default: en, else the first locale)")
    ap.add_argument("--code", help="also scan this folder's .gd/.cs/.tscn files for tr() keys")
    ap.add_argument("--strict", action="store_true", help="missing, fuzzy and outdated translations are errors")
    ap.add_argument("--max-ratio", type=float, default=MAX_RATIO,
                    help=f"note translations wider than this many times the source (default {MAX_RATIO}, 0 = off); "
                         f"sources under {MIN_RATIO_WIDTH} columns are skipped")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--max", type=int, default=200)
    a = ap.parse_args(argv)
    if a.max_ratio < 0:
        ap.error("--max-ratio must be 0 (off) or positive")
    for stream in (sys.stdout, sys.stderr):  # Windows consoles: don't crash on CJK keys or paths
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="backslashreplace")
    try:
        rep = check([Path(p) for p in a.paths], a.source, Path(a.code) if a.code else None, a.strict, a.max_ratio)
    except FileNotFoundError as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    if a.json:
        print(json.dumps(rep, indent=1, ensure_ascii=False))
    else:
        for t in rep["tables"]:
            locs = []
            for loc, s in t["locales"].items():
                pct = 100 * s["translated"] // s["total"] if s["total"] else 100
                locs.append(f"{loc} (source)" if loc == t["source_locale"] else f"{loc} {pct}%")
            print(f"{t['file']} [{t['format']}]: {t['entries']} entries" + (f", {', '.join(locs)}" if locs else ""))
        s = rep["summary"]
        print(f"{s['error']} errors, {s['warning']} warnings, {s['info']} notes")
        for f in rep["findings"][: a.max]:
            loc = f"{f['file']}:{f['line']}" if f["line"] else f["file"]
            ctx = " ".join(x for x in (f"[{f['locale']}]" if f["locale"] else "", f["key"] or "") if x)
            print(f"  [{f['severity']}] {f['code']}: {loc}{' ' + ctx if ctx else ''} - {f['message']}")
        if len(rep["findings"]) > a.max:
            print(f"  ... {len(rep['findings']) - a.max} more (use --json)")
    return 1 if rep["summary"]["error"] else 0


if __name__ == "__main__":
    sys.exit(main())
