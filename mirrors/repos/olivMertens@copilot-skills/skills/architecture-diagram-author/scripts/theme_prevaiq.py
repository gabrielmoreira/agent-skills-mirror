"""Apply the "prevaiq" theme to an architecture-diagram-author .drawio, in place.

Look: tinted dashed lanes (each lane takes a light tint of its accent colour), white nodes outlined
in their lane's accent, one dark navy primary node with teal bullets, solid teal pills, accent edges.
Roles are detected from the existing styles, so geometry, labels and routing are untouched:
  lane    = container=1                       -> fillColor = tint(strokeColor), strokeWidth 1.5
  primary = fillColor #1B2A4A (one dark node) -> kept navy; "•" bullets turned teal
  pill    = rounded=1 (badge inside a node)   -> fill #2BB5A5, white bold text
  node    = any other shape=label vertex      -> strokeColor = accent of its lane, strokeWidth 1.5
Edges, text cells and legend cells (legend=1) are left as they are.

Usage:
  python theme_prevaiq.py diagram.drawio [--lane-icon NODE_ID[,NODE_ID...]]
  --lane-icon copies the title icon of the node's lane onto the node (for example a product logo
  on the lane title that the node should share). Re-render SVG/PNG and re-run the geometry checks after.
Keep PALETTE in sync with references/themes.md.
"""
import html
import re
import sys

PALETTE = {  # lane accent (strokeColor) -> lane tint (fillColor)
    "#8A96A3": "#F7F8FA",  # neutral: users, operations, external
    "#1B2A4A": "#F3F5FA",  # navy: AI platform / core project
    "#7B3FBF": "#F6F1FD",  # purple: knowledge, data, security
    "#0E8F8A": "#EAF7F5",  # teal: analytics, apps
    "#C2410C": "#FDF3EE",  # orange: governance, cost
}
PRIMARY = "#1B2A4A"
TEAL = "#2BB5A5"
BULLET = "#2EC4B6"

if len(sys.argv) < 2:
    sys.exit(__doc__)
path = sys.argv[1]
lane_icon_for = sys.argv[sys.argv.index("--lane-icon") + 1].split(",") if "--lane-icon" in sys.argv else []
xml = open(path, encoding="utf-8").read()


def parse_style(s):
    out = []
    for part in s.split(";"):
        if part:
            k, _, v = part.partition("=")
            out.append([k, v])
    return out


def get(st, k):
    for kk, v in st:
        if kk == k:
            return v
    return None


def put(st, k, v):
    for p in st:
        if p[0] == k:
            p[1] = v
            return
    st.append([k, v])


cells = {}
for m in re.finditer(r'<mxCell\b([^>]*?)(?:/>|>([\s\S]*?)</mxCell>)', xml):
    head = m.group(1)
    cid = re.search(r'\bid="([^"]*)"', head).group(1)
    par = re.search(r'\bparent="([^"]*)"', head)
    st = re.search(r'\bstyle="([^"]*)"', head)
    g = re.search(r'<mxGeometry\b([^>]*)', m.group(2) or "")
    num = lambda k: float((re.search(rf'\b{k}="([^"]*)"', g.group(1)) or [0, 0])[1]) if g else 0.0
    cells[cid] = {
        "parent": par.group(1) if par else None,
        "style": parse_style(html.unescape(st.group(1))) if st else [],
        "box": (num("x"), num("y"), num("width"), num("height")),
    }


def is_lane(c):
    return get(c["style"], "container") == "1"


def lane_of(cid):
    """Lane that holds the node: by parent chain, else the smallest lane containing it geometrically
    (many generated diagrams draw nodes at absolute coordinates with parent=1)."""
    p = cells.get(cid, {}).get("parent")
    while p in cells:
        if is_lane(cells[p]):
            return cells[p]
        p = cells[p]["parent"]
    x, y, w, h = cells[cid]["box"]
    best = None
    for c in cells.values():
        if not is_lane(c):
            continue
        X, Y, W, H = c["box"]
        if X <= x and Y <= y and x + w <= X + W and y + h <= Y + H and (best is None or W * H < best[0]):
            best = (W * H, c)
    return best[1] if best else None


def restyle(m):
    head = m.group(1)
    cid = re.search(r'\bid="([^"]*)"', head).group(1)
    c = cells[cid]
    st = c["style"]
    if not st or 'edge="1"' in head or get(st, "text") is not None or get(st, "legend") == "1":
        return m.group(0)
    if is_lane(c):
        put(st, "fillColor", PALETTE.get(get(st, "strokeColor"), "#F7F8FA"))
        put(st, "strokeWidth", "1.5")
    elif get(st, "rounded") == "1":
        put(st, "fillColor", TEAL)
        put(st, "fontColor", "#FFFFFF")
        put(st, "fontStyle", "1")
    elif get(st, "fillColor") == PRIMARY:
        pass
    elif get(st, "shape") == "label":
        lane = lane_of(cid)
        if lane:
            put(st, "strokeColor", get(lane["style"], "strokeColor"))
            put(st, "strokeWidth", "1.5")
            if cid in lane_icon_for and get(lane["style"], "image"):
                put(st, "image", get(lane["style"], "image"))
    new_style = html.escape(";".join(f"{k}={v}" if v != "" else k for k, v in st) + ";", quote=True)
    head2 = re.sub(r'\bstyle="[^"]*"', lambda _: f'style="{new_style}"', head)
    return m.group(0).replace(head, head2)


xml = re.sub(r'<mxCell\b([^>]*?)(/>|>)', restyle, xml)
# teal bullets (labels are html-escaped inside the value attribute); idempotent guard
if f"color='{BULLET}'" not in xml:
    xml = xml.replace("&#8226; ", f"&lt;font color='{BULLET}'&gt;&#8226;&lt;/font&gt; ").replace(
        "• ", f"&lt;font color='{BULLET}'&gt;•&lt;/font&gt; ")
open(path, "w", encoding="utf-8").write(xml)
print("prevaiq theme applied" + (f" (lane icon on: {', '.join(lane_icon_for)})" if lane_icon_for else ""))
