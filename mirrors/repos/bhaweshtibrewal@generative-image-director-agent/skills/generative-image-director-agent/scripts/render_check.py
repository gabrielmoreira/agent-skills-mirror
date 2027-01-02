#!/usr/bin/env python3
"""Measure a finished picture (PNG): is the text half really empty and readable, is the wall the colour you asked for,
does each ad size still hold the person, is "transparent" really transparent.

    python3 render_check.py banner.png --text left --wall "#FFFFFF" --ink "#1A1A1A" --sizes 1200x628,1200x1200,720x900
    python3 render_check.py one.png two.png three.png --text left --wall "#FFFFFF"     also compares them with the first
    python3 render_check.py mug.png --cutout                                        a cut-out for a designer

  --text SIDE    left, right, top or bottom: the half that must stay empty for words
  --wall COLOUR  the background colour you asked for
  --ink COLOUR   the colour of your words (default: the better one of black and white)
  --sizes LIST   sizes in pixels it must also work in. Prints where to crop
  --cutout       the picture must have a transparent background

PNG only, up to 40 million pixels. A JPEG on a Mac: sips -s format png in.jpg --out out.png
Colour distances are CIE76: below 6 passes, 12 counts as "something is there". These and the limit of 1.25
times for enlarging are our rules of thumb.
It does not see: hands, faces, age, spelling, logos or taste. Look at those yourself.
Exit 0: no FAIL. Exit 1: a FAIL. Exit 2: nothing was measured.
"""
import argparse
import re
import struct
import sys
import zlib

NEAR, THERE = 6.0, 12.0


class Unreadable(ValueError):
    pass


def read_png(path):
    """(width, height, sampled rows of (r, g, b, a), step, has_alpha)."""
    with open(path, "rb") as handle:
        raw = handle.read()
    if raw[:3] == b"\xff\xd8\xff":
        raise Unreadable("this is a JPEG, whatever its name says. Save it as PNG first (on a Mac: sips -s format png in.jpg --out out.png)")
    if raw[:8] != b"\x89PNG\r\n\x1a\n":
        raise Unreadable("this is not a PNG file")
    at, data, plte, trns, head = 8, [], b"", None, None
    while at + 8 <= len(raw):
        size, kind = struct.unpack(">I4s", raw[at:at + 8])
        body = raw[at + 8:at + 8 + size]
        if kind == b"IHDR":
            head = struct.unpack(">IIBBBBB", body)
        elif kind == b"PLTE":
            plte = body
        elif kind == b"tRNS":
            trns = body
        elif kind == b"IDAT":
            data.append(body)
        at += size + 12
    if not head or not data:
        raise Unreadable("the PNG holds no picture")
    w, h, depth, colour, _, _, woven = head
    parts = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}.get(colour)
    if woven or parts is None or depth not in (8, 16) or (colour == 3 and depth != 8):
        raise Unreadable("this kind of PNG is not supported. Open it and save it again as a normal 8-bit PNG")
    if w * h > 40_000_000:
        raise Unreadable("more than 40 million pixels. Make a smaller copy")
    wide = parts * depth // 8
    line = w * wide
    try:
        flat = zlib.decompress(b"".join(data))
    except zlib.error:
        raise Unreadable("the PNG is damaged") from None
    if len(flat) < (line + 1) * h:
        raise Unreadable("the PNG is cut off")
    step = max(1, int((w * h / 200_000) ** 0.5))
    last, rows = bytearray(line), []
    for y in range(h):
        start = y * (line + 1)
        how, now = flat[start], bytearray(flat[start + 1:start + 1 + line])
        if how == 1:
            for i in range(wide, line):
                now[i] = (now[i] + now[i - wide]) & 255
        elif how == 2:
            now = bytearray((a + b) & 255 for a, b in zip(now, last))
        elif how == 3:
            for i in range(line):
                now[i] = (now[i] + (((now[i - wide] if i >= wide else 0) + last[i]) >> 1)) & 255
        elif how == 4:
            for i in range(line):
                a, b, c = (now[i - wide], last[i], last[i - wide]) if i >= wide else (0, last[i], 0)
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                now[i] = (now[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        elif how != 0:
            raise Unreadable("the PNG is damaged")
        last = now
        if y % step == 0:
            row = []
            for x in range(0, w, step):
                p = now[x * wide:x * wide + wide:depth // 8]
                if colour == 3:
                    i = p[0]
                    rgb = tuple(plte[i * 3:i * 3 + 3]) or (0, 0, 0)
                    row.append(rgb + (trns[i] if trns and i < len(trns) else 255,))
                elif colour in (0, 4):
                    row.append((p[0],) * 3 + (p[1] if colour == 4 else 255,))
                else:
                    row.append(tuple(p[:3]) + (p[3] if colour == 6 else 255,))
            rows.append(row)
    return w, h, rows, step, any(p[3] < 255 for r in rows for p in r)


def lin(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def light(p):
    return 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2])


def contrast(p, q):
    a, b = sorted((light(p), light(q)))
    return (b + 0.05) / (a + 0.05)


_lab = {}


def lab(p):
    p = p[:3]
    if p not in _lab:
        r, g, b = (lin(v) for v in p)
        xyz = ((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b,
               (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
        x, y, z = (v ** (1 / 3) if v > 0.008856 else 7.787 * v + 16 / 116 for v in xyz)
        _lab[p] = (116 * y - 16, 500 * (x - y), 200 * (y - z))
    return _lab[p]


def apart(p, q):
    return sum((a - b) ** 2 for a, b in zip(lab(p), lab(q))) ** 0.5


def middle(points):
    return tuple(sorted(p[i] for p in points)[len(points) // 2] for i in range(3))


def cast(got, want):
    (l1, a1, b1), (l2, a2, b2) = lab(got), lab(want)
    names = [(abs(l1 - l2), "darker" if l1 < l2 else "lighter"), (abs(a1 - a2), "more pink" if a1 > a2 else "more green"),
             (abs(b1 - b2), "more yellow" if b1 > b2 else "more blue")]
    return " and ".join(n for d, n in sorted(names, reverse=True) if d >= 3) or "a little off"


def colour(text):
    m = re.fullmatch(r"#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})", text.strip())
    if not m:
        raise argparse.ArgumentTypeError(f"{text!r} is not a colour such as #FFFFFF")
    t = m.group(1) if len(m.group(1)) == 6 else "".join(c * 2 for c in m.group(1))
    return tuple(int(t[i:i + 2], 16) for i in (0, 2, 4))


def size_list(text):
    out = []
    for part in text.split(","):
        m = re.fullmatch(r"\s*(\d{2,5})\s*[xX×]\s*(\d{2,5})\s*", part)
        if not m:
            raise argparse.ArgumentTypeError(f"{part!r} is not a size such as 1200x628")
        out.append((int(m.group(1)), int(m.group(2))))
    return out


def hexa(p):
    return "#%02X%02X%02X" % p[:3]


def zone(rows, side):
    h, w = len(rows), len(rows[0])
    if side == "left":
        return [(x, y, rows[y][x]) for y in range(h) for x in range(w // 2)]
    if side == "right":
        return [(x, y, rows[y][x]) for y in range(h) for x in range(w - w // 2, w)]
    span = range(h // 2) if side == "top" else range(h - h // 2, h)
    return [(x, y, rows[y][x]) for y in span for x in range(w)]


def corners(rows):
    h, w = len(rows), len(rows[0])
    a, b = max(1, w // 12), max(1, h // 12)
    return [rows[y][x] for y in (*range(b), *range(h - b, h)) for x in (*range(a), *range(w - a, w))]


def painted_squares(rows):
    """Two light greys, each a big part of the corners: a checkerboard that was painted, not transparency."""
    count = {}
    for p in corners(rows):
        key = tuple(v // 8 for v in p[:3])
        count[key] = count.get(key, 0) + 1
    top = sorted(count.items(), key=lambda c: -c[1])[:2]
    total = sum(count.values())
    grey = all(max(k) - min(k) <= 1 and min(k) >= 16 for k, _ in top)
    return len(top) == 2 and grey and top[1][1] / total > 0.25 and sum(c for _, c in top) / total > 0.8


def where(points, w, h):
    x, y = (sorted(p[i] for p in points)[len(points) // 2] for i in (0, 1))
    return ("top", "middle", "bottom")[min(2, 3 * y // h)] + " " + ("left", "centre", "right")[min(2, 3 * x // w)]


def subject_box(rows, wall):
    h, w = len(rows), len(rows[0])
    mask = [[apart(p, wall) > THERE for p in row] for row in rows]
    if sum(map(sum, mask)) > 0.7 * w * h:
        return None
    cols = [x for x in range(w) if sum(mask[y][x] for y in range(h)) >= max(1, h // 100)]
    lines = [y for y in range(h) if sum(mask[y]) >= max(1, w // 100)]
    return (min(cols), min(lines), max(cols) + 1, max(lines) + 1) if cols and lines else ()


def look(path, args, first, say):
    w, h, rows, step, alpha = read_png(path)
    print(f"{path}: {w} x {h}")
    gw, gh = len(rows[0]), len(rows)
    if args.cutout:
        clear = sum(p[3] == 0 for p in corners(rows)) / len(corners(rows))
        if not alpha:
            say("FAIL", "a checkerboard is painted into the picture, nothing is transparent" if painted_squares(rows)
                else "no transparency: the background is solid", "Ask for a transparent background in the tool's setting, not only in words (references/faults.md)")
        elif clear < 0.9:
            say("FAIL", f"only {clear:.0%} of the corners are clear", "Something is left of the background. Or the object touches the edge")
        else:
            say("ok", "the background is really transparent")
        return first
    if painted_squares(rows):
        say("FAIL", "the corners show a painted checkerboard", "The tool drew transparency. Name a wall colour or use its transparent setting")
    part = zone(rows, args.text) if args.text else None
    wall = middle([p for _, _, p in part] if part else corners(rows))
    if args.text:
        busy = [(x, y) for x, y, p in part if apart(p, wall) > THERE]
        share = len(busy) / len(part)
        if share > 0.02:
            say("FAIL", f"the {args.text} half is not empty: {share:.0%} of it is covered, mostly {where(busy, gw, gh)}",
                "Name what goes there as empty wall. Or make the object as its own picture")
        else:
            say("ok", f"the {args.text} half is empty ({share:.1%} covered)")
        ink = args.ink or max(((0, 0, 0), (255, 255, 255)), key=lambda c: contrast(c, wall))
        ratios = sorted(contrast(ink, p) for _, _, p in part)
        low = ratios[len(ratios) // 50]
        mark = "ok" if low >= 4.5 else "FAIL"
        say(mark, f"words in {hexa(ink)} on it: contrast {low:.1f} to 1 in the worst places" + ("" if low >= 4.5 else ", 4.5 is needed (3 for large type)"),
            "Another colour for the words or a calmer background (WCAG 2.2, 1.4.3)")
    if args.wall:
        gap = apart(wall, args.wall)
        say("ok" if gap < NEAR else "FAIL", f"the wall is {hexa(wall)}" + (f", asked {hexa(args.wall)}" if gap < NEAR else
            f" and not {hexa(args.wall)}: {cast(wall, args.wall)} (distance {gap:.0f})"), "Take mood words away from the wall and write the colour. Or correct the white in any photo app")
    if first and apart(wall, first) >= NEAR:
        say("FAIL", f"the wall differs from the first picture: {hexa(wall)} and {hexa(first)}", "Side by side people see this. Make the wall once and reuse it")
    elif first:
        say("ok", "the wall is the same as in the first picture")
    if args.sizes:
        box = subject_box(rows, wall)
        if not box:
            say("NOT CHECKED", "crops: " + ("nothing stands out from the wall" if box == () else "the background is not plain, so the person cannot be found"),
                "Look at each crop yourself")
        else:
            x0, y0, x1, y1 = (min(v * step, m) for v, m in zip(box, (w, h, w, h)))
            for tw, th in args.sizes:
                cw, ch = (w, w * th / tw) if w * th / tw <= h else (h * tw / th, h)
                if x1 - x0 > cw + step or y1 - y0 > ch + step:
                    lost = max((x1 - x0 - cw) / (x1 - x0), (y1 - y0 - ch) / (y1 - y0))
                    say("FAIL", f"{tw}x{th}: cuts {lost:.0%} off the subject", "Make this size as its own picture, from the same reference")
                    continue
                keep = {"left": (x1 - cw, None), "right": (x0, None), "top": (None, y1 - ch), "bottom": (None, y0)}.get(args.text, (None, None))
                cx = min(max(keep[0] if keep[0] is not None else (x0 + x1 - cw) / 2, 0), w - cw)
                cy = min(max(keep[1] if keep[1] is not None else (y0 + y1 - ch) / 2, 0), h - ch)
                room = {"left": (x0 - cx) / cw, "right": (cx + cw - x1) / cw, "top": (y0 - cy) / ch, "bottom": (cy + ch - y1) / ch}.get(args.text)
                note = f"{tw}x{th}: crop {cw:.0f}x{ch:.0f} from x={cx:.0f}, y={cy:.0f}"
                if room is not None and room < 0.3:
                    say("FAIL", note + f". Only {max(room, 0):.0%} is left for the words", "Put the words above or below here. Or make this size as its own picture")
                elif cw < tw / 1.25:
                    say("FAIL", note + f". Too few pixels: it is blown up {tw / cw:.1f} times", "Generate it larger")
                else:
                    say("ok", note + (f". {room:.0%} is left for the words" if room is not None else "") + (f", enlarged {tw / cw:.1f} times" if cw < tw * 0.99 else ""))
    return first or wall


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+")
    ap.add_argument("--text", choices=["left", "right", "top", "bottom"])
    ap.add_argument("--wall", type=colour)
    ap.add_argument("--ink", type=colour)
    ap.add_argument("--sizes", type=size_list)
    ap.add_argument("--cutout", action="store_true")
    args = ap.parse_args(argv)
    if not (args.text or args.wall or args.sizes or args.cutout or len(args.files) > 1):
        print("render_check: say what to measure: --text, --wall, --sizes or --cutout", file=sys.stderr)
        return 2
    marks, broken, first = [], 0, None

    def say(mark, what, fix=""):
        marks.append(mark)
        print(f"  {mark:<11} {what}" + (f"\n              {fix}" if fix and mark != "ok" else ""))

    for path in args.files:
        try:
            first = look(path, args, first, say)
        except (OSError, Unreadable, struct.error) as err:
            broken += 1
            print(f"{path}: NOT MEASURED: {err if isinstance(err, Unreadable) else type(err).__name__}")
    print(f"{len(args.files) - broken} of {len(args.files)} pictures measured: {marks.count('FAIL')} FAIL, {marks.count('NOT CHECKED')} NOT CHECKED, "
          f"{marks.count('ok')} ok. Hands, faces, age, spelling and logos: look yourself.")
    return 2 if broken or not marks else 1 if "FAIL" in marks else 0


if __name__ == "__main__":
    sys.exit(main())
