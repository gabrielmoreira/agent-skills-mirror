"""A text view of an editable grid patch."""

import json
from unicodedata import bidirectional, category, east_asian_width


def _glyph_label(glyph):
    if glyph == " ":
        return r"'\x20'"
    if (
        glyph.isprintable()
        and not category(glyph).startswith("M")
        and east_asian_width(glyph) not in ("W", "F")
        and bidirectional(glyph) not in ("R", "AL", "AN")
    ):
        return repr(glyph)
    return ascii(glyph)


def ruler(patch: dict) -> str:
    """Show native coordinates and the key for glyphs used in a patch."""
    x, y = patch["at"]
    width, height = patch["size"]
    rows = patch["rows"]
    labels = {c: _glyph_label(c) for c in dict.fromkeys("".join(rows))}
    glyphs = {c: label[1:-1] for c, label in labels.items()}
    cell_width = max(map(len, glyphs.values()))
    separator = " " if cell_width > 1 else ""

    def cells(tokens):
        return separator.join(token.rjust(cell_width) for token in tokens)

    x_width = len(str(x + width - 1))
    y_width = len(str(y + height - 1))
    columns = [str(column).rjust(x_width) for column in range(x, x + width)]
    lines = []
    for level, digits in enumerate(zip(*columns), 1):
        label = "x" if level == x_width else ""
        lines.append(f"{label:>{y_width}} | {cells(digits)}")
    for row_number, row in enumerate(rows, y):
        lines.append(f"{row_number:>{y_width}} | {cells(glyphs[c] for c in row)}")

    reserved = {"~": "clear", ".": "keep", " ": "keep"}
    key = []
    for glyph, label in labels.items():
        value = reserved.get(glyph)
        if value is None:
            value = json.dumps(patch["key"][glyph], separators=(",", ":"))
        key.append(f"{label}={value}")
    lines.append("key " + " ".join(key))
    return "\n".join(lines)
