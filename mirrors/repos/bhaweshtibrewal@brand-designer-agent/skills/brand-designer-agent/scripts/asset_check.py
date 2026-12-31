#!/usr/bin/env python3
"""Exact checks for brand assets. Standard library only.

  asset_check.py size FILE [--platform KEY]      read PNG or JPEG size from the header, compare with a platform size
  asset_check.py contrast HEX1 HEX2 [--large]    WCAG contrast ratio, AA pass or fail
  asset_check.py check FILE --platform KEY [--max-kb N]   size plus file size limit
  asset_check.py sheet OUT.html FILE [FILE ...]   contact sheet page for a series
  asset_check.py platforms                        list platform keys

Exit code 0 when every check passes, 1 when one fails, 2 on bad input.
"""
import argparse
import html
import json
import pathlib
import struct
import sys

SIZES_FILE = pathlib.Path(__file__).resolve().parent.parent / "references" / "platform-sizes.json"


def load_sizes(path=SIZES_FILE):
    return {k: tuple(v) for k, v in json.loads(pathlib.Path(path).read_text())["sizes"].items()}


def image_size(data: bytes):
    """Return (width, height) for PNG or JPEG bytes, or raise ValueError."""
    if data[:8] == b"\x89PNG\r\n\x1a\n" and data[12:16] == b"IHDR":
        return struct.unpack(">II", data[16:24])
    if data[:2] == b"\xff\xd8":
        i = 2
        while i + 4 <= len(data):
            if data[i] != 0xFF:
                i += 1
                continue
            marker = data[i + 1]
            if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
                i += 2
                continue
            seg_len = struct.unpack(">H", data[i + 2:i + 4])[0]
            if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                h, w = struct.unpack(">HH", data[i + 5:i + 9])
                return (w, h)
            i += 2 + seg_len
        raise ValueError("JPEG has no frame header")
    raise ValueError("not a PNG or JPEG file")


def _lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hex_colour: str) -> float:
    h = hex_colour.lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    if len(h) != 6:
        raise ValueError(f"bad hex colour: {hex_colour}")
    r, g, b = (int(h[k:k + 2], 16) for k in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)


def contrast(a: str, b: str) -> float:
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def contact_sheet(out, files):
    cells = "\n".join(
        f'<figure><img src="{html.escape(str(pathlib.Path(f).resolve().as_uri()))}" alt=""><figcaption>'
        f"{html.escape(pathlib.Path(f).name)}</figcaption></figure>" for f in files)
    page = ("<!doctype html><meta charset=utf-8><title>Contact sheet</title><style>body{margin:16px;font:14px sans-serif}"
            "main{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}"
            "img{width:100%;height:auto;border:1px solid #ccc}figure{margin:0}</style><main>" + cells + "</main>")
    pathlib.Path(out).write_text(page)


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "brand-designer-agent"
CREW_KEYS = {'max_asset_kb': ('--max-kb', 'check')}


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


def main(argv=None):
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("size"); s.add_argument("file"); s.add_argument("--platform")
    c = sub.add_parser("contrast"); c.add_argument("a"); c.add_argument("b"); c.add_argument("--large", action="store_true")
    k = sub.add_parser("check"); k.add_argument("file"); k.add_argument("--platform", required=True)
    k.add_argument("--max-kb", type=float, default=500)
    sh = sub.add_parser("sheet"); sh.add_argument("out"); sh.add_argument("files", nargs="+")
    sub.add_parser("platforms")
    a = ap.parse_args(argv)
    try:
        if a.cmd == "platforms":
            for key, (w, h) in sorted(load_sizes().items()):
                print(f"{key}: {w}x{h}")
            return 0
        if a.cmd == "contrast":
            ratio = contrast(a.a, a.b)
            need = 3.0 if a.large else 4.5
            ok = ratio >= need
            print(f"contrast {ratio:.2f}:1, need {need}:1 -> {'PASS' if ok else 'FAIL'}")
            return 0 if ok else 1
        if a.cmd == "sheet":
            contact_sheet(a.out, a.files)
            print(f"contact sheet: {a.out} ({len(a.files)} images)")
            return 0
        path = pathlib.Path(a.file)
        w, h = image_size(path.read_bytes()[:65536] if path.stat().st_size > 65536 else path.read_bytes())
        ok = True
        msg = [f"{path.name}: {w}x{h}"]
        if a.platform:
            sizes = load_sizes()
            if a.platform not in sizes:
                print(f"unknown platform {a.platform}. Run: asset_check.py platforms", file=sys.stderr)
                return 2
            want = sizes[a.platform]
            same = (w, h) == want
            ok &= same
            msg.append(f"{a.platform} wants {want[0]}x{want[1]} -> {'PASS' if same else 'FAIL'}")
        if a.cmd == "check":
            kb = path.stat().st_size / 1024
            under = kb <= a.max_kb
            ok &= under
            msg.append(f"{kb:.0f} KB, limit {a.max_kb:.0f} KB -> {'PASS' if under else 'FAIL'}")
        print("; ".join(msg))
        return 0 if ok else 1
    except (ValueError, OSError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
