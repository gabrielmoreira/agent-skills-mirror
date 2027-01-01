#!/usr/bin/env python3
"""Tactical board generator for the modello-di-gioco skill.

Reads a JSON board description and writes a self-contained SVG file
(opens in any browser, VS Code, Cursor, GitHub). Standard library only.

Usage:
    python3 lavagna.py board.json            -> writes board.svg and board.html
    python3 lavagna.py board.json out.svg    -> writes out.svg and out.html
    python3 lavagna.py lavagne/*.json --sheet="Thursday session"
        -> every board, plus lavagne/index.html: all boards on one printable page

board.svg is the static board. board.html is the interactive board: drag the
players, play the example (ball path, runs and dribbles), save PNG or SVG.

A JSON list of boards writes numbered files (out-1.svg, out-2.svg, ...).

Every board is also checked (dots overlapping or outside the view, arrow
numbers or labels covered, hidden arrowheads, runs that move nobody, dot
counts against "expect"). Warnings go to stderr; fix them and run again.
    --check    only run the checks, write no files
    --strict   exit with code 2 if there are warnings (for CI)
    --sheet[="title"]  also write index.html with every board, in file order

Coordinates are in metres on a 105 x 68 pitch, seen from above:
x = 0 is our goal line (we attack left to right), y = 0 is the top touchline.
"kind": "drill" (default) never says who is who: player labels (except S and
N) are dropped and only passes and shots keep a number. "kind": "principle"
keeps role codes. In both, runs and dribbles move the dot at their "from"
point in the animation, in the step of the pass with the same number. The side
without the ball reacts by itself ("react": false keeps it still).
The JSON format is described in references/lavagna-tattica.md.
"""
import json
import math
import sys
from html import escape

L, W = 105.0, 68.0          # pitch size in metres (changed per board by "pitch")
VIEW = (0.0, 0.0, 0.0, 0.0)  # current view box in pixels, set by render()
S = 10.0                    # pixels per metre
PAD = 3.0                   # metres of grass around the pitch

TEAM = {
    "A":  {"fill": "#1f5fbf", "stroke": "#ffffff", "text": "#ffffff"},   # attacking side / us
    "B":  {"fill": "#f2c200", "stroke": "#1b1b1b", "text": "#1b1b1b"},   # other side
    "N":  {"fill": "#ff7a00", "stroke": "#ffffff", "text": "#ffffff"},   # neutral / jolly
    "GK": {"fill": "#2e2e2e", "stroke": "#ffffff", "text": "#ffffff"},   # goalkeeper
    "S":  {"fill": "#ffffff", "stroke": "#1b1b1b", "text": "#1b1b1b"},   # server / coach
}
ARROW = {
    "pass":    {"color": "#ffffff", "dash": "",      "width": 2.2},
    "run":     {"color": "#ffffff", "dash": "8 6",   "width": 2.2},
    "dribble": {"color": "#ffffff", "dash": "2 5",   "width": 2.6},
    "shot":    {"color": "#ff3b3b", "dash": "",      "width": 2.6},
}


def px(v):
    return (v + PAD) * S


def pitch_markings(view):
    """Full-pitch markings; the viewBox later crops to the requested view."""
    g = []
    line = 'stroke="#ffffff" stroke-width="2" fill="none" opacity="0.9"'
    g.append(f'<rect x="{px(0)}" y="{px(0)}" width="{L*S}" height="{W*S}" {line}/>')
    g.append(f'<line x1="{px(L/2)}" y1="{px(0)}" x2="{px(L/2)}" y2="{px(W)}" {line}/>')
    g.append(f'<circle cx="{px(L/2)}" cy="{px(W/2)}" r="{9.15*S}" {line}/>')
    g.append(f'<circle cx="{px(L/2)}" cy="{px(W/2)}" r="3" fill="#ffffff"/>')
    for side in (0, 1):
        x0 = 0 if side == 0 else L
        d = 1 if side == 0 else -1
        # penalty area 16.5 x 40.32, goal area 5.5 x 18.32, spot 11 m
        pa_x = x0 if side == 0 else L - 16.5
        ga_x = x0 if side == 0 else L - 5.5
        g.append(f'<rect x="{px(pa_x)}" y="{px(W/2-20.16)}" width="{16.5*S}" height="{40.32*S}" {line}/>')
        g.append(f'<rect x="{px(ga_x)}" y="{px(W/2-9.16)}" width="{5.5*S}" height="{18.32*S}" {line}/>')
        g.append(f'<circle cx="{px(x0+d*11)}" cy="{px(W/2)}" r="3" fill="#ffffff"/>')
        # arc of the penalty area
        ang = math.acos(5.5 / 9.15)
        sx, sy = x0 + d * (11 + 9.15 * math.cos(ang)), W / 2 - 9.15 * math.sin(ang)
        ex, ey = sx, W / 2 + 9.15 * math.sin(ang)
        sweep = 1 if side == 0 else 0
        g.append(f'<path d="M {px(sx)} {px(sy)} A {9.15*S} {9.15*S} 0 0 {sweep} {px(ex)} {px(ey)}" {line}/>')
        # goal
        gx = x0 - 2 if side == 0 else L
        g.append(f'<rect x="{px(gx)}" y="{px(W/2-3.66)}" width="{2*S}" height="{7.32*S}" '
                 f'fill="#ffffff" fill-opacity="0.25" stroke="#ffffff" stroke-width="2"/>')
    return g


def stripes():
    g = []
    n = 14
    for i in range(n):
        if i % 2 == 0:
            g.append(f'<rect x="{px(i*L/n)}" y="{px(0)}" width="{L/n*S}" height="{W*S}" '
                     f'fill="#ffffff" opacity="0.035"/>')
    return g


def arrow_defs():
    out = ['<defs>']
    for name, a in ARROW.items():
        out.append(f'<marker id="head-{name}" viewBox="0 0 10 10" refX="8" refY="5" '
                   f'markerWidth="5" markerHeight="5" orient="auto-start-reverse">'
                   f'<path d="M 0 0 L 10 5 L 0 10 z" fill="{a["color"]}"/></marker>')
    out.append('</defs>')
    return out


def draw_area(a):
    x0, y0, x1, y1 = a["rect"]
    color = a.get("color", "#ffe14d")
    style = a.get("style", "dashed")
    dash = 'stroke-dasharray="10 7"' if style == "dashed" else ""
    fill = a.get("fill", "#ffffff")
    op = a.get("opacity", 0.06)
    out = [f'<rect x="{px(min(x0,x1))}" y="{px(min(y0,y1))}" width="{abs(x1-x0)*S}" '
           f'height="{abs(y1-y0)*S}" fill="{fill}" fill-opacity="{op}" stroke="{color}" '
           f'stroke-width="2.5" {dash}/>']
    if a.get("label"):
        out.append(f'<text x="{px(min(x0,x1))+6}" y="{px(min(y0,y1))+18}" fill="{color}" '
                   f'font-size="15" font-weight="600">{escape(a["label"])}</text>')
    return out


def draw_line(ln):
    (x0, y0), (x1, y1) = ln["from"], ln["to"]
    color = ln.get("color", "#ffe14d")
    dash = 'stroke-dasharray="10 7"' if ln.get("style", "dashed") == "dashed" else ""
    out = [f'<line x1="{px(x0)}" y1="{px(y0)}" x2="{px(x1)}" y2="{px(y1)}" stroke="{color}" '
           f'stroke-width="2.5" {dash}/>']
    if ln.get("label"):
        # label next to the "from" end of the line, kept inside the board
        tx, ty = px(x0) + 6, px(y0) + (18 if y1 >= y0 else -8)
        anchor = "start"
        right = VIEW[0] + VIEW[2] - 8
        if tx + 8.5 * len(ln["label"]) > right:
            tx, anchor = min(px(x0) - 6, right), "end"
        out.append(f'<text x="{tx}" y="{ty}" text-anchor="{anchor}" fill="{color}" '
                   f'font-size="14" font-weight="600">{escape(ln["label"])}</text>')
    return out


def draw_goal(gl):
    x, y = gl["at"]
    w = gl.get("width", 3.0)
    vertical = gl.get("orientation", "vertical") == "vertical"
    if gl.get("type", "mini") == "goal":
        color, thick = "#ffffff", 0.9
    else:
        color, thick = gl.get("color", "#ff4fa3"), 0.7
    if vertical:
        return [f'<rect x="{px(x)-thick*S/2}" y="{px(y-w/2)}" width="{thick*S}" height="{w*S}" '
                f'fill="{color}" stroke="#1b1b1b" stroke-width="1"/>']
    return [f'<rect x="{px(x-w/2)}" y="{px(y)-thick*S/2}" width="{w*S}" height="{thick*S}" '
            f'fill="{color}" stroke="#1b1b1b" stroke-width="1"/>']


def draw_cone(c):
    x, y = c
    s = 0.9 * S
    return [f'<path d="M {px(x)} {px(y)-s} L {px(x)+s*0.8} {px(y)+s*0.6} L {px(x)-s*0.8} {px(y)+s*0.6} z" '
            f'fill="#ff8c1a" stroke="#1b1b1b" stroke-width="1"/>']


def draw_player(p):
    team = TEAM.get(p.get("team", "A"), TEAM["A"])
    x, y = p["at"]
    r = 1.45 * S
    # an invisible, larger circle makes the dot easy to grab with a finger
    out = [f'<circle class="hit" cx="{px(x)}" cy="{px(y)}" r="{2.6 * S}" fill="#000" fill-opacity="0"/>',
           f'<circle class="dot" cx="{px(x)}" cy="{px(y)}" r="{r}" fill="{team["fill"]}" '
           f'stroke="{team["stroke"]}" stroke-width="2"/>']
    lab = p.get("label", "")
    if lab:
        size = 13 if len(lab) <= 2 else 10.5
        out.append(f'<text class="lab" x="{px(x)}" y="{px(y)+size*0.36}" text-anchor="middle" '
                   f'fill="{team["text"]}" font-size="{size}" font-weight="700">{escape(lab)}</text>')
    return out


def draw_ball(b):
    x, y = b
    return [f'<circle cx="{px(x)+1.1*S}" cy="{px(y)-1.1*S}" r="{0.65*S}" fill="#ffffff" '
            f'stroke="#1b1b1b" stroke-width="1.5"/>']


def draw_arrow(a):
    st = ARROW.get(a.get("type", "pass"), ARROW["pass"])
    via = a.get("via", [])
    if via and isinstance(via[0], (int, float)):
        via = [via]  # a single point given as [x, y]
    pts = [a["from"]] + list(via) + [a["to"]]
    d = f'M {px(pts[0][0])} {px(pts[0][1])}'
    if len(pts) == 3:
        d += f' Q {px(pts[1][0])} {px(pts[1][1])} {px(pts[2][0])} {px(pts[2][1])}'
    else:
        for q in pts[1:]:
            d += f' L {px(q[0])} {px(q[1])}'
    dash = f'stroke-dasharray="{st["dash"]}"' if st["dash"] else ""
    out = [f'<path d="{d}" fill="none" stroke="{st["color"]}" stroke-width="{st["width"]}" {dash} '
           f'stroke-linecap="round" marker-end="url(#head-{a.get("type", "pass")})"/>']
    if a.get("label"):
        mx = sum(q[0] for q in pts) / len(pts)
        my = sum(q[1] for q in pts) / len(pts)
        out.append(f'<circle cx="{px(mx)}" cy="{px(my)}" r="9" fill="#1b1b1b"/>'
                   f'<text x="{px(mx)}" y="{px(my)+4.5}" text-anchor="middle" fill="#ffffff" '
                   f'font-size="12" font-weight="700">{escape(str(a["label"]))}</text>')
    return out


def view_box(spec):
    v = spec.get("view", "full")
    if isinstance(v, list):
        x0, y0, x1, y1 = v
    elif v == "half-right":
        x0, y0, x1, y1 = L / 2 - 4, 0, L, W
    elif v == "half-left":
        x0, y0, x1, y1 = 0, 0, L / 2 + 4, W
    else:
        x0, y0, x1, y1 = 0, 0, L, W
    x0, y0 = px(x0 - PAD), px(y0 - PAD)
    x1, y1 = px(x1 + PAD), px(y1 + PAD)
    return x0, y0, x1 - x0, y1 - y0


def legend_items(spec):
    items = []
    teams = {p.get("team", "A") for p in spec.get("players", [])}
    names = spec.get("legend", {})
    it = (spec.get("lang") or ("it" if spec.get("credit", "").startswith("Metodologia") else "en")) == "it"
    default = {"A": "A", "B": "B", "N": "Jolly" if it else "Neutral", "GK": "P" if it else "GK",
               "S": "Allenatore" if it else "Server"}
    for k in ("A", "B", "N", "GK", "S"):
        if k in teams:
            items.append(("dot", (TEAM[k]["fill"], k), names.get(k, default[k])))
    kinds = {a.get("type", "pass") for a in spec.get("arrows", [])}
    lab = ({"pass": "Passaggio", "run": "Corsa", "dribble": "Conduzione", "shot": "Tiro"} if it
           else {"pass": "Pass", "run": "Run", "dribble": "Dribble", "shot": "Shot"})
    lab.update(names.get("arrows", {}))
    for k in ("pass", "run", "dribble", "shot"):
        if k in kinds:
            items.append(("arrow", k, lab[k]))
    if any(g.get("type", "mini") == "mini" for g in spec.get("goals", [])):
        items.append(("goal", "#ff4fa3", names.get("mini", "Porticina" if it else "Mini-goal")))
    if spec.get("cones"):
        items.append(("cone", "#ff8c1a", names.get("cone", "Cono" if it else "Cone")))
    return items


def item_len(it):
    """Characters to reserve for a legend item: a team named after a colour may be renamed
    by the bib selector of the interactive board, so it gets room for the longest name."""
    text = it[2]
    if it[0] == "dot" and any(text.lower().startswith(n.lower()) for n in TEAM_NAMES):
        return len(text) + 5
    return len(text)


def legend_rows(items, w):
    """Group legend items into rows that fit the board width."""
    rows, cur, used = [], [], 0
    for it in items:
        size = 46 + 7.5 * item_len(it)
        if cur and used + size > w - 32:
            rows.append(cur)
            cur, used = [], 0
        cur.append(it)
        used += size
    if cur:
        rows.append(cur)
    return rows


def legend(rows, x, y):
    out = []
    for r, row in enumerate(rows):
        cx, cy = x, y + 24 * r
        for it in row:
            kind, val, text = it
            if kind == "dot":
                out.append(f'<circle class="key" data-team="{val[1]}" cx="{cx+8}" cy="{cy}" r="8" '
                           f'fill="{val[0]}" stroke="#ffffff" stroke-width="1.5"/>')
            elif kind == "goal":
                out.append(f'<rect x="{cx}" y="{cy-3}" width="18" height="6" fill="{val}" stroke="#1b1b1b"/>')
            elif kind == "cone":
                out.append(f'<path d="M {cx+8} {cy-8} L {cx+15} {cy+6} L {cx+1} {cy+6} z" fill="{val}" stroke="#1b1b1b"/>')
            else:
                st = ARROW[val]
                dash = f'stroke-dasharray="{st["dash"]}"' if st["dash"] else ""
                out.append(f'<line x1="{cx}" y1="{cy}" x2="{cx+24}" y2="{cy}" stroke="{st["color"]}" '
                           f'stroke-width="2.4" {dash} marker-end="url(#head-{val})"/>')
            team = f' class="keytxt" data-team="{val[1]}"' if kind == "dot" else ""
            out.append(f'<text{team} x="{cx+30}" y="{cy+5}" fill="#ffffff" font-size="14">{escape(text)}</text>')
            cx += 46 + 7.5 * item_len(it)
    return out


def apply_kind(spec):
    """A drill board never says who is who (author's rule: no role-by-role
    tasks): player labels other than S and N are removed. Arrows stay: they
    show one example of how the play develops, with unlabelled dots."""
    if spec.get("kind", "drill") != "drill":
        return spec
    spec = dict(spec)
    players = []
    for p in spec.get("players", []):
        p = dict(p)
        if p.get("team", "A") not in ("S", "N"):
            p.pop("label", None)
        players.append(p)
    spec["players"] = players
    arrows = []
    for a in spec.get("arrows", []):
        a = dict(a)
        if a.get("type", "pass") not in ("pass", "shot"):
            a.pop("label", None)      # only the ball path is numbered
        arrows.append(a)
    spec["arrows"] = arrows
    return spec


def wrap(text, max_chars):
    """Split text into lines of at most max_chars characters, on spaces."""
    lines, cur = [], ""
    for word in text.split():
        if cur and len(cur) + 1 + len(word) > max_chars:
            lines.append(cur)
            cur = word
        else:
            cur = f"{cur} {word}" if cur else word
    if cur:
        lines.append(cur)
    return lines


def render(spec):
    global L, W, VIEW
    L, W = (float(v) for v in spec.get("pitch", [105, 68]))
    spec = apply_kind(spec)
    vx, vy, vw, vh = view_box(spec)
    VIEW = (vx, vy, vw, vh)
    credit_lines = wrap(spec.get("credit", ""), int((vw - 32) / 6.0))
    rows = legend_rows(legend_items(spec), vw)
    head = 58
    foot = 22 + 24 * max(1, len(rows)) + 16 * max(1, len(credit_lines))
    total_h = vh + head + foot
    body = []
    body += arrow_defs()
    body.append(f'<rect x="{vx}" y="{vy-head}" width="{vw}" height="{total_h}" fill="#123b24"/>')
    body.append(f'<rect x="{px(-PAD)}" y="{px(-PAD)}" width="{(L+2*PAD)*S}" height="{(W+2*PAD)*S}" fill="#2f7d45"/>')
    body += stripes()
    body += pitch_markings(spec.get("view", "full"))
    for a in spec.get("areas", []):
        body += draw_area(a)
    for ln in spec.get("lines", []):
        body += draw_line(ln)
    for c in spec.get("cones", []):
        body += draw_cone(c)
    for gl in spec.get("goals", []):
        body += draw_goal(gl)
    body.append('<g id="arrows">')
    for a in spec.get("arrows", []):
        body.append('<g class="arrow">')
        body += draw_arrow(a)
        body.append('</g>')
    body.append('</g>')
    for p in spec.get("players", []):
        body.append(f'<g class="pl" data-team="{escape(p.get("team", "A"))}">')
        body += draw_player(p)
        body.append('</g>')
    body.append('<g id="balls">')
    for b in spec.get("balls", []):
        body += draw_ball(b)
    body.append('</g>')
    # opaque header and footer bands: on a small view the pitch would show through
    body.append(f'<rect x="{vx}" y="{vy-head}" width="{vw}" height="{head}" fill="#123b24"/>')
    body.append(f'<rect x="{vx}" y="{vy+vh}" width="{vw}" height="{foot}" fill="#123b24"/>')
    # header
    title = escape(spec.get("title", ""))
    sub = escape(spec.get("subtitle", ""))
    body.append(f'<text x="{vx+16}" y="{vy-head+26}" fill="#ffffff" font-size="20" font-weight="700">{title}</text>')
    if sub:
        body.append(f'<text x="{vx+16}" y="{vy-head+47}" fill="#cfe8d6" font-size="14">{sub}</text>')
    # footer: legend + closing line
    body += legend(rows, vx + 16, vy + vh + 20)
    cy = vy + vh + 26 + 24 * max(1, len(rows))
    for i, line in enumerate(credit_lines):
        body.append(f'<text x="{vx+16}" y="{cy+16*i}" fill="#cfe8d6" font-size="11.5" '
                    f'font-style="italic">{escape(line)}</text>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vx} {vy-head} {vw} {total_h}" '
            f'width="{vw:.0f}" height="{total_h:.0f}" font-family="Helvetica, Arial, sans-serif" '
            f'role="img">\n<title>{title}</title>\n<desc>{sub}</desc>\n'
            + "\n".join(body) + "\n</svg>\n")

BIBS = {   # fill, outline, label colour
    "red": ("#d62828", "#ffffff", "#ffffff"), "blue": ("#1f5fbf", "#ffffff", "#ffffff"),
    "yellow": ("#e4ff1a", "#1b1b1b", "#1b1b1b"), "green": ("#1e9e3a", "#ffffff", "#ffffff"),
    "white": ("#ffffff", "#1b1b1b", "#1b1b1b"), "orange": ("#ff7a00", "#ffffff", "#ffffff"),
    "black": ("#1b1b1b", "#ffffff", "#ffffff"),
}

UI = {
    "it": {"play": "▶ Guarda l'esempio", "step": "⏭ Un passo", "reset": "↺ Posizioni iniziali",
           "undo": "↶ Annulla", "bibs": "Fratini", "orig": "colore della lavagna",
           "colours": {"red": "Rosso", "blue": "Blu", "yellow": "Giallo fluo", "green": "Verde",
                       "white": "Bianco", "orange": "Arancio", "black": "Nero"},
           "teams": {"red": "Squadra rossa", "blue": "Squadra blu", "yellow": "Squadra gialla",
                     "green": "Squadra verde", "white": "Squadra bianca", "orange": "Squadra arancio",
                     "black": "Squadra nera"},
           "cbwarn": "Rosso contro verde: in Europa circa 1 uomo su 12 non distingue bene questi colori. "
                     "Meglio giallo e blu.",
           "samewarn": "Due squadre con lo stesso colore.",
           "arrows": "Frecce sì/no", "png": "⬇ Salva PNG", "svg": "⬇ Salva SVG", "print": "🖨 Stampa",
           "hint": "Trascina i giocatori per spostarli. «Guarda l'esempio» anima palla e movimenti; "
                   "«Un passo» mostra un passaggio alla volta, per spiegarlo alla squadra.",
           "framed": "Per salvare o stampare la lavagna, scarica il file e aprilo nel browser.",
           "open": "Apri la lavagna interattiva", "sheet": "Lavagne"},
    "en": {"play": "▶ Play the example", "step": "⏭ One step", "reset": "↺ Starting positions",
           "undo": "↶ Undo", "bibs": "Bibs", "orig": "board colour",
           "colours": {"red": "Red", "blue": "Blue", "yellow": "Fluo yellow", "green": "Green",
                       "white": "White", "orange": "Orange", "black": "Black"},
           "teams": {"red": "Red team", "blue": "Blue team", "yellow": "Yellow team",
                     "green": "Green team", "white": "White team", "orange": "Orange team",
                     "black": "Black team"},
           "cbwarn": "Red against green: in Europe about 1 man in 12 cannot tell these colours apart well. "
                     "Yellow and blue are safer.",
           "samewarn": "Two teams have the same colour.",
           "arrows": "Arrows on/off", "png": "⬇ Save PNG", "svg": "⬇ Save SVG", "print": "🖨 Print",
           "hint": "Drag the players to move them. \u201cPlay the example\u201d animates the ball and "
                   "the runs; \u201cOne step\u201d shows one pass at a time, to explain it to the team.",
           "framed": "To save or print the board, download the file and open it in your browser.",
           "open": "Open the interactive board", "sheet": "Boards"},
}


def arrow_points(a):
    via = a.get("via", [])
    if via and isinstance(via[0], (int, float)):
        via = [via]
    return [a["from"]] + list(via) + [a["to"]]


def build_steps(spec):
    """Group the arrows into animation steps.

    A pass or shot takes its "step", else its numeric label. A run or dribble
    takes its "step", else the step of the first pass: it moves the player
    that stands at its "from" point (nearest dot within 4 m), at the same time
    as the ball of that step. A dribble moves the ball with the player."""
    arrows = spec.get("arrows", [])
    players = spec.get("players", [])

    def num(v):
        try:
            return float(v)
        except (TypeError, ValueError):
            return None
    ball_steps = [num(a.get("step", a.get("label"))) for a in arrows
                  if a.get("type", "pass") in ("pass", "shot")]
    first = min([v for v in ball_steps if v is not None], default=1.0)
    keyed = []
    for i, a in enumerate(arrows):
        kind = a.get("type", "pass")
        if kind in ("pass", "shot"):
            st = num(a.get("step", a.get("label")))
            st = st if st is not None else 1000.0 + i
        else:
            st = num(a.get("step"))
            st = st if st is not None else first
        keyed.append((st, i, a))
    keyed.sort(key=lambda t: (t[0], t[1]))
    pos = [list(p["at"]) for p in players]
    steps, cur, cur_key = [], [], None
    for st, i, a in keyed:
        if cur and st != cur_key:
            steps.append(cur)
            cur = []
        cur_key = st
        pts = arrow_points(a)
        kind = a.get("type", "pass")
        act = {"type": kind, "index": i, "pts": [[px(x), px(y)] for x, y in pts], "player": -1}
        if kind in ("run", "dribble") and players:
            fx, fy = pts[0]
            j = min(range(len(players)), key=lambda k: (pos[k][0] - fx) ** 2 + (pos[k][1] - fy) ** 2)
            if (pos[j][0] - fx) ** 2 + (pos[j][1] - fy) ** 2 <= 16:
                act["player"] = j
                act["origin"] = [px(players[j]["at"][0]), px(players[j]["at"][1])]
                act["start"] = [px(pos[j][0]), px(pos[j][1])]
                pos[j] = list(pts[-1])
        cur.append(act)
    if cur:
        steps.append(cur)
    return steps


# Animation only: how the side without the ball reacts while the ball travels.
SHIFT = (0.25, 0.35)   # share of the ball's movement (length, width) the block follows
MAX_SHIFT = 5.0        # metres a dot of the block moves in one step
MAX_PRESS = 5.5        # metres the closest dot moves towards the new ball carrier
PRESS_FROM = 16.0      # beyond this distance nobody jumps to press
BALL_GAP = 2.4         # metres to keep from the ball's path (dot and ball do not touch)
DOT_GAP = 3.4          # metres to keep between two dots


def path_at(pts, t):
    """Point at time t (0-1) on an arrow, with the same curve as the animation."""
    if len(pts) == 3:
        u = 1 - t
        return [u * u * pts[0][k] + 2 * u * t * pts[1][k] + t * t * pts[2][k] for k in (0, 1)]
    n = len(pts) - 1
    k = min(int(t * n), n - 1)
    f = t * n - k
    return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]


def react_at(t):
    """Progress of a reaction: it starts a moment after the ball, then slows down."""
    t = max(0.0, (t - 0.12) / 0.88)
    return t * t * (3 - 2 * t)


def add_reactions(spec, steps):
    """Add "react" moves to the steps, so that the side without the ball does not stand still.

    In every step the block slides with the ball, the closest dot goes towards the new
    carrier and dots left behind the ball run back. No arrow and no label is drawn for them.
    Arrows of the board always win: a dot that receives the ball is at its place when
    the ball arrives, and nobody steps onto the ball's path of this step or the next."""
    players = spec.get("players", [])
    if spec.get("react") is False or not players:
        return steps
    n = len(players)
    team = [p.get("team", "A") for p in players]
    side = [t if t in ("A", "B") else ("A" if t == "GK" and p["at"][0] < L / 2 else
                                       "B" if t == "GK" else None)
            for t, p in zip(team, players)]
    goal_x = {"A": 0.0, "B": L}               # the goal each side defends
    vx0, vy0, vx1, vy1 = view_metres(spec)
    areas = [(min(a["rect"][0], a["rect"][2]), min(a["rect"][1], a["rect"][3]),
              max(a["rect"][0], a["rect"][2]), max(a["rect"][1], a["rect"][3]))
             for a in spec.get("areas", [])]
    bounds = []                               # a dot stays in the smallest area it starts in
    for p in players:
        x, y = p["at"]
        box = (max(0.0, vx0), max(0.0, vy0), min(L, vx1), min(W, vy1))
        if spec.get("kind", "drill") == "drill":
            inside = [a for a in areas if a[0] <= x <= a[2] and a[1] <= y <= a[3]]
            if inside:
                box = min(inside, key=lambda a: (a[2] - a[0]) * (a[3] - a[1]))
        bounds.append((min(x, box[0] + 1.5), min(y, box[1] + 1.5),
                       max(x, box[2] - 1.5), max(y, box[3] - 1.5)))

    def metres(q):
        return [q[0] / S - PAD, q[1] / S - PAD]

    def dist(a, b):
        return math.hypot(a[0] - b[0], a[1] - b[1])

    # 1. replay the arrows alone: who touches the ball, where, and in which step
    pos = [list(p["at"]) for p in players]
    plan = []
    for step in steps:
        ball = next((a for a in reversed(step) if a["type"] != "run"), None)
        path = [metres(q) for q in ball["pts"]] if ball else None
        runs = {a["player"]: [metres(q) for q in a["pts"]] for a in step if a["player"] >= 0}
        giver = taker = -1
        if ball:
            giver = min(range(n), key=lambda k: dist(pos[k], path[0]))
            giver = giver if dist(pos[giver], path[0]) <= 4 else -1
        for j, pts in runs.items():
            pos[j] = list(pts[-1])
        if ball and ball["type"] == "dribble":
            giver = taker = ball["player"]
        elif ball and ball["type"] == "pass":
            taker = min(range(n), key=lambda k: dist(pos[k], path[-1]))
            taker = taker if dist(pos[taker], path[-1]) <= 4 else -1
        plan.append({"type": ball["type"] if ball else None, "path": path, "runs": runs,
                     "giver": giver, "taker": taker, "drawn": [list(q) for q in pos]})

    # 2. step by step, move the side that does not have the ball
    real = [list(p["at"]) for p in players]
    base = [list(p["at"]) for p in players]    # where the board puts each dot
    ref = [None] * n                           # where the ball was when it stood there
    owner = None
    for i, (step, now) in enumerate(zip(steps, plan)):
        after = plan[i + 1] if i + 1 < len(plan) else None
        for act in step:                       # a run starts from where the dot really is
            if act["player"] >= 0:
                x, y = real[act["player"]]
                act["pts"][0] = act["start"] = [px(x), px(y)]
                now["runs"][act["player"]][0] = [x, y]
        path = now["path"]
        ends = {j: list(pts[-1]) for j, pts in now["runs"].items()}
        fixed = dict(ends)
        for j in range(n):                     # dots that must be at their place
            must = j in (now["giver"], now["taker"]) or (after and j == after["giver"])
            if j not in fixed and must:
                fixed[j] = list(real[j] if j == now["giver"] and j != now["taker"]
                                and not (after and j == after["giver"]) else now["drawn"][j])
        moves = {}
        if path:
            for k in (now["giver"], now["taker"]):
                if k >= 0 and side[k]:
                    owner = side[k]
                    break
            rest = "A" if owner == "B" else "B"
            here, there = path[0], path[-1]
            for j in range(n):
                if ref[j] is None:
                    ref[j] = here
            free = [j for j in range(n) if side[j] == rest and j not in fixed]
            goal = [goal_x[rest], W / 2]
            carrier = fixed.get(now["taker"], there)
            behind = 1 if goal[0] > L / 2 else -1     # direction towards the goal to defend
            presser = -1
            covered = any(side[j] == rest and dist(q, carrier) < 5 for j, q in ends.items())
            outfield = [j for j in free if team[j] != "GK"]
            if outfield and not covered and now["type"] != "shot":
                presser = min(outfield, key=lambda j: dist(real[j], carrier)
                              + (4 if (carrier[0] - real[j][0]) * behind > 0 else 0))
                if dist(real[presser], carrier) > PRESS_FROM:
                    presser = -1
            free.sort(key=lambda j: (j != presser, dist(real[j], there)))
            lane = after["path"] if after and after["path"] else None
            ball_now = [path_at(path, k / 12) for k in range(13)]
            ball_next = [path_at(lane, k / 12) for k in range(13)] if lane else []

            def fit(j, end, ideal):
                """How bad an end point is: distance from the ideal plus what it would hit."""
                x, y = end
                cost = dist(end, ideal)
                x0, y0, x1, y1 = bounds[j]
                if not (x0 <= x <= x1 and y0 <= y <= y1):
                    cost += 200
                a = real[j]
                way = [[a[0] + (x - a[0]) * react_at(k / 12), a[1] + (y - a[1]) * react_at(k / 12)]
                       for k in range(13)]
                if not (now["type"] == "shot" and team[j] == "GK"):
                    gap = min(dist(w, b) for w, b in zip(way, ball_now))
                    cost += 40 * max(0.0, BALL_GAP - gap)
                    if ball_next:
                        cost += 40 * max(0.0, BALL_GAP - min(dist(end, b) for b in ball_next))
                for k in range(n):
                    if k == j:
                        continue
                    stop = fixed.get(k, moves.get(k, real[k]))
                    if k in free and k not in moves:
                        continue               # it will make room for this dot
                    cost += 40 * max(0.0, DOT_GAP - dist(end, stop))
                    b = real[k]
                    for t in range(2, 12):
                        if k in now["runs"]:
                            q = path_at(now["runs"][k], t / 12)
                        else:
                            f = react_at(t / 12)
                            q = [b[0] + (stop[0] - b[0]) * f, b[1] + (stop[1] - b[1]) * f]
                        cost += 30 * max(0.0, 3.1 - dist(way[t], q))
                return cost

            for j in free:
                a = real[j]
                if team[j] == "GK":
                    aim = there if now["type"] == "shot" else [a[0], W / 2 + (there[1] - W / 2) * 0.12]
                    ideals, top = [[a[0], aim[1]]], 2.5
                elif j == presser:
                    # in front of the carrier, on the goal side; other angles if the way is taken
                    turn = math.atan2(goal[1] - carrier[1], goal[0] - carrier[0])
                    ideals = [[carrier[0] + 3.8 * math.cos(turn + d), carrier[1] + 3.8 * math.sin(turn + d)]
                              for d in (0, 0.5, -0.5, 1, -1, 1.5, -1.5)]
                    top = MAX_PRESS
                else:
                    x = base[j][0] + SHIFT[0] * (there[0] - ref[j][0])
                    y = base[j][1] + SHIFT[1] * (there[1] - ref[j][1])
                    late = (there[0] - x) * behind    # the ball is past this dot: run back
                    x += behind * min(max(late, 0) * 0.5, 4)
                    ideals, top = [[x, y]], MAX_SHIFT
                options = []
                for rank, ideal in enumerate(ideals):
                    d = dist(a, ideal)
                    f = min(1.0, top / d) if d else 0
                    aim = [a[0] + (ideal[0] - a[0]) * f, a[1] + (ideal[1] - a[1]) * f]
                    for r in (0, 1.2, 2.4, 3.6):
                        for w in range(8 if r else 1):
                            end = [aim[0] + r * math.cos(w * math.pi / 4),
                                   aim[1] + r * math.sin(w * math.pi / 4)]
                            if dist(a, end) <= top + 0.1:
                                options.append((fit(j, end, aim) + 0.5 * rank, len(options), end))
                    options.append((fit(j, a, aim) + 0.5 * rank, len(options), list(a)))
                moves[j] = min(options)[2]
        for j in list(fixed):
            if j not in ends:
                moves[j] = fixed[j]
        for j, end in moves.items():
            if dist(real[j], end) > 0.05:
                step.append({"type": "react", "index": -1, "player": j,
                             "pts": [[px(real[j][0]), px(real[j][1])], [px(end[0]), px(end[1])]],
                             "origin": [px(players[j]["at"][0]), px(players[j]["at"][1])],
                             "start": [px(real[j][0]), px(real[j][1])]})
            real[j] = list(end)
        for j, end in ends.items():
            real[j] = list(end)
            base[j] = list(end)
            ref[j] = path[-1] if path else ref[j]
    return steps


HTML_JS = r"""
(function () {
  var svg = document.querySelector('#board svg');
  var DATA = JSON.parse(document.getElementById('board-data').textContent);
  svg.style.touchAction = 'none';
  function pt(e) {
    var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }
  var players = Array.prototype.slice.call(svg.querySelectorAll('.pl'));
  var history = [];                       // manual moves, for "Undo"
  function setPos(g, dx, dy) {
    g.dx = dx; g.dy = dy;
    if (dx || dy) g.setAttribute('transform', 'translate(' + dx + ',' + dy + ')');
    else g.removeAttribute('transform');
  }
  function grab(g, x, y) {
    var p = pt({ clientX: x, clientY: y });
    g.sx = p.x - g.dx; g.sy = p.y - g.dy; g.ox = g.dx; g.oy = g.dy; g.drag = true;
    g.style.cursor = 'grabbing';
  }
  function move(g, x, y) {
    if (!g.drag) return;
    var p = pt({ clientX: x, clientY: y });
    setPos(g, p.x - g.sx, p.y - g.sy);
  }
  function drop(g) {
    if (!g.drag) return;
    g.drag = false; g.style.cursor = 'grab';
    if (g.dx !== g.ox || g.dy !== g.oy) history.push({ g: g, dx: g.ox, dy: g.oy });
  }
  players.forEach(function (g) {
    g.dx = 0; g.dy = 0; g.style.cursor = 'grab';
    if (window.PointerEvent) {
      // Pointer Events cover finger, mouse and pen on current tablets and phones
      g.addEventListener('pointerdown', function (e) {
        if (busy) return;
        grab(g, e.clientX, e.clientY); g.setPointerCapture(e.pointerId); e.preventDefault();
      });
      g.addEventListener('pointermove', function (e) { move(g, e.clientX, e.clientY); });
      g.addEventListener('pointerup', function () { drop(g); });
      g.addEventListener('pointercancel', function () { drop(g); });
      // stop the page from scrolling or zooming while a finger drags a player
      g.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    } else {
      // older browsers without Pointer Events: touch events, then mouse
      g.addEventListener('touchstart', function (e) {
        if (busy) return;
        var t = e.touches[0]; grab(g, t.clientX, t.clientY); e.preventDefault();
      }, { passive: false });
      g.addEventListener('touchmove', function (e) {
        var t = e.touches[0]; move(g, t.clientX, t.clientY); e.preventDefault();
      }, { passive: false });
      g.addEventListener('touchend', function () { drop(g); });
      g.addEventListener('touchcancel', function () { drop(g); });
      g.addEventListener('mousedown', function (e) {
        if (busy) return;
        grab(g, e.clientX, e.clientY); e.preventDefault();
        function mm(ev) { move(g, ev.clientX, ev.clientY); }
        function mu() { drop(g); document.removeEventListener('mousemove', mm);
                        document.removeEventListener('mouseup', mu); }
        document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu);
      });
    }
  });
  function undo() {
    if (busy) return;
    var h = history.pop();
    if (h) setPos(h.g, h.dx, h.dy);
  }
  // bib colours
  var BIBS = DATA.bibs;
  function paint(team, key) {
    var c = BIBS[key];
    svg.querySelectorAll('.pl[data-team="' + team + '"]').forEach(function (g) {
      var d = g.querySelector('.dot'), l = g.querySelector('.lab');
      if (c) { d.setAttribute('fill', c[0]); d.setAttribute('stroke', c[1]); if (l) l.setAttribute('fill', c[2]); }
      else { d.setAttribute('fill', d.dataset.f); d.setAttribute('stroke', d.dataset.s); if (l) l.setAttribute('fill', l.dataset.f); }
    });
    svg.querySelectorAll('.key[data-team="' + team + '"]').forEach(function (k) {
      k.setAttribute('fill', c ? c[0] : k.dataset.f);
    });
    // a team named after a colour ("Squadra blu", "Blue team") takes the name of its new bibs
    document.querySelectorAll('.keytxt[data-team="' + team + '"], .selname[data-team="' + team + '"]')
      .forEach(function (t) {
        if (t.dataset.t === undefined) t.dataset.t = t.textContent;
        var orig = t.dataset.t, low = orig.toLowerCase(), txt = orig;
        if (c) DATA.known.forEach(function (n) {
          if (txt === orig && low.indexOf(n.toLowerCase()) === 0) txt = DATA.teams[key] + orig.slice(n.length);
        });
        t.textContent = txt;
      });
  }
  svg.querySelectorAll('.dot,.key,.lab').forEach(function (n) {
    n.dataset.f = n.getAttribute('fill'); n.dataset.s = n.getAttribute('stroke') || '';
  });
  var sels = Array.prototype.slice.call(document.querySelectorAll('select[data-team]'));
  function checkColours() {
    var v = sels.map(function (s) { return s.value; });
    var warn = v.indexOf('red') >= 0 && v.indexOf('green') >= 0;
    var same = v.some(function (x, i) { return x && v.indexOf(x) !== i; });
    document.getElementById('cb-warn').style.display = warn ? '' : 'none';
    document.getElementById('same-warn').style.display = same ? '' : 'none';
  }
  sels.forEach(function (s) {
    s.addEventListener('change', function () { paint(s.dataset.team, s.value); checkColours(); });
  });
  var arrows = Array.prototype.slice.call(svg.querySelectorAll('#arrows .arrow'));
  var balls = svg.querySelector('#balls');
  var ns = 'http://www.w3.org/2000/svg';
  var mball = document.createElementNS(ns, 'circle');
  mball.setAttribute('r', '7'); mball.setAttribute('fill', '#ffffff');
  mball.setAttribute('stroke', '#1b1b1b'); mball.setAttribute('stroke-width', '1.5');
  mball.style.display = 'none'; svg.appendChild(mball);
  function at(pts, t) {
    if (pts.length === 3) {
      var u = 1 - t;
      return [u*u*pts[0][0] + 2*u*t*pts[1][0] + t*t*pts[2][0],
              u*u*pts[0][1] + 2*u*t*pts[1][1] + t*t*pts[2][1]];
    }
    var n = pts.length - 1, k = Math.min(Math.floor(t * n), n - 1), f = t * n - k;
    return [pts[k][0] + (pts[k+1][0] - pts[k][0]) * f, pts[k][1] + (pts[k+1][1] - pts[k][1]) * f];
  }
  var busy = false, timers = [], next = 0;   // next = index of the next step to show
  var DUR = 1200, PAUSE = 300;
  function ease(t) {
    // the side without the ball reacts a moment after the pass (same curve as react_at)
    t = Math.max(0, (t - 0.12) / 0.88);
    return t * t * (3 - 2 * t);
  }
  function placePlayer(g, act, q) {
    // move the dot so that its centre follows the run: start offset + path progress
    var dx = act.start[0] - act.origin[0] + (q[0] - act.pts[0][0]);
    var dy = act.start[1] - act.origin[1] + (q[1] - act.pts[0][1]);
    g.setAttribute('transform', 'translate(' + dx + ',' + dy + ')');
  }
  function prepare() {
    reset(); next = 0;
    var hasBall = DATA.steps.some(function (st) { return st.some(function (a) { return a.type !== 'run' && a.type !== 'react'; }); });
    if (hasBall) { balls.style.display = 'none'; }
    arrows.forEach(function (a) { a.style.opacity = '0.15'; });
  }
  function runStep(i, done) {
    var step = DATA.steps[i], t0 = null;
    busy = true;
    step.forEach(function (act) { if (arrows[act.index]) arrows[act.index].style.opacity = '1'; });
    function frame(ts) {
      if (t0 === null) t0 = ts;
      var t = Math.min((ts - t0) / DUR, 1);
      step.forEach(function (act) {
        var q = at(act.pts, act.type === 'react' ? ease(t) : t);
        if (act.type === 'pass' || act.type === 'shot' || act.type === 'dribble') {
          mball.style.display = '';
          var off = act.type === 'dribble' ? 9 : 0;
          mball.setAttribute('cx', q[0] + off); mball.setAttribute('cy', q[1] - off);
        }
        if (act.player >= 0 && players[act.player]) placePlayer(players[act.player], act, q);
      });
      if (t < 1) { requestAnimationFrame(frame); return; }
      busy = false; next = i + 1; if (done) done();
    }
    requestAnimationFrame(frame);
  }
  function play() {
    if (busy || !DATA.steps.length) return;
    prepare();
    function go(i) {
      runStep(i, function () {
        if (i + 1 < DATA.steps.length) {
          timers.push(setTimeout(function () { go(i + 1); }, PAUSE));
        } else {
          busy = true;
          timers.push(setTimeout(function () { busy = false; reset(); }, 1800));
        }
      });
    }
    go(0);
  }
  function stepOnce() {
    // one step per click: the coach explains, then shows the next move
    if (busy || !DATA.steps.length) return;
    if (next === 0 || next >= DATA.steps.length) prepare();
    runStep(next);
  }
  function reset() {
    if (busy) return;
    timers.forEach(clearTimeout); timers = [];
    players.forEach(function (g) { setPos(g, 0, 0); });
    history = [];
    mball.style.display = 'none'; balls.style.display = '';
    arrows.forEach(function (a) { a.style.opacity = ''; });
    next = 0;
  }
  var arrowsOn = true;
  function toggleArrows() {
    arrowsOn = !arrowsOn; svg.querySelector('#arrows').style.display = arrowsOn ? '' : 'none';
  }
  function source() {
    var clone = svg.cloneNode(true);
    clone.querySelectorAll('.pl').forEach(function (g) { g.removeAttribute('style'); });
    return new XMLSerializer().serializeToString(clone);
  }
  function download(href, name) {
    var a = document.createElement('a'); a.href = href; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function saveSvg() {
    download('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source()), DATA.name + '.svg');
  }
  function savePng() {
    var img = new Image(), w = svg.width.baseVal.value, h = svg.height.baseVal.value;
    img.onload = function () {
      var c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
      var ctx = c.getContext('2d'); ctx.scale(2, 2); ctx.drawImage(img, 0, 0, w, h);
      download(c.toDataURL('image/png'), DATA.name + '.png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source());
  }
  document.getElementById('b-play').onclick = play;
  document.getElementById('b-undo').onclick = undo;
  document.getElementById('b-step').onclick = stepOnce;
  document.getElementById('b-print').onclick = function () { window.print(); };
  document.getElementById('b-reset').onclick = reset;
  document.getElementById('b-arrows').onclick = toggleArrows;
  document.getElementById('b-png').onclick = savePng;
  document.getElementById('b-svg').onclick = saveSvg;
  // Inside another page (a claude.ai artifact, a chat preview) saving and printing are blocked,
  // with no message: show how to do it instead of three buttons that do nothing.
  if (window.self !== window.top) {
    ['b-png', 'b-svg', 'b-print'].forEach(function (id) {
      document.getElementById(id).style.display = 'none';
    });
    document.getElementById('save-note').style.display = '';
  }
})();
"""

TEAM_NAMES = [n for lang in UI.values() for n in lang["teams"].values()]


def render_html(spec, svg, name):
    lang = spec.get("lang") or ("it" if spec.get("credit", "").startswith("Metodologia") else "en")
    ui = UI.get(lang, UI["en"])
    data = json.dumps({"steps": add_reactions(spec, build_steps(apply_kind(spec))), "name": name,
                       "bibs": BIBS, "teams": ui["teams"],
                       "known": TEAM_NAMES}).replace("</", "<\\/")
    names = spec.get("legend", {})
    teams = [t for t in ("A", "B", "N") if any(p.get("team", "A") == t for p in spec.get("players", []))]
    selects = []
    for t in teams:
        label = str(names.get(t, t))
        label = label if len(label) <= 22 else label[:21] + "…"
        opts = f'<option value="">{escape(ui["orig"])}</option>' + "".join(
            f'<option value="{k}">{escape(v)}</option>' for k, v in ui["colours"].items())
        selects.append(f'<label><span class="selname" data-team="{t}">{escape(label)}</span> '
                       f'<select data-team="{t}">{opts}</select></label>')
    bibs_bar = (f'<div class="bar bibs"><span>{escape(ui["bibs"])}:</span>{"".join(selects)}'
                f'<span id="cb-warn" style="display:none">{escape(ui["cbwarn"])}</span>'
                f'<span id="same-warn" style="display:none">{escape(ui["samewarn"])}</span></div>'
                if selects else "")
    svg_inline = svg.strip()
    btn = ('<button id="b-play">{play}</button><button id="b-step">{step}</button>'
           '<button id="b-undo">{undo}</button>'
           '<button id="b-reset">{reset}</button><button id="b-arrows">{arrows}</button>'
           '<button id="b-png">{png}</button><button id="b-svg">{svg}</button>'
           '<button id="b-print">{print}</button>').format(
               **{k: escape(v) for k, v in ui.items() if isinstance(v, str)})
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(spec.get("title", "Lavagna tattica"))}</title>
<style>
  body {{ margin: 0; background: #0d2a1a; color: #e8f3ec; font-family: Helvetica, Arial, sans-serif; }}
  .bar {{ display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 12px; }}
  button {{ background: #1f5fbf; color: #fff; border: 0; border-radius: 6px; padding: 8px 12px;
           font-size: 14px; cursor: pointer; }}
  button:hover {{ background: #2a72e0; }}
  .hint {{ font-size: 13px; opacity: .8; padding: 0 12px 8px; }}
  .bibs {{ padding-top: 0; font-size: 14px; }}
  .bibs select {{ font-size: 14px; padding: 5px; border-radius: 6px; margin-left: 4px; }}
  #cb-warn, #same-warn {{ color: #ffd166; font-size: 13px; }}
  #board {{ padding: 0 12px 12px; }}
  #board svg {{ width: 100%; max-width: 1200px; height: auto; display: block; user-select: none; }}
  #board .pl {{ touch-action: none; -webkit-user-select: none; -webkit-touch-callout: none; }}
  @media print {{ .bar, .hint, .bibs {{ display: none; }} body {{ background: #fff; }} #board {{ padding: 0; }} }}
</style>
</head>
<body>
<div class="bar">{btn}</div>
{bibs_bar}
<div class="hint">{escape(ui["hint"])}<span id="save-note" style="display:none"> {escape(ui["framed"])}</span></div>
<div id="board">
{svg_inline}
</div>
<script type="application/json" id="board-data">{data}</script>
<script>{HTML_JS}</script>
</body>
</html>
"""


DOT_R = 1.45        # player radius in metres (as drawn)
NUM_R = 0.9         # radius of an arrow's number badge in metres
CHAR_M = 0.85       # approximate width of one label character in metres


def view_metres(spec):
    v = spec.get("view", "full")
    if isinstance(v, list):
        return tuple(float(c) for c in v)
    if v == "half-right":
        return (L / 2 - 4, 0.0, L, W)
    if v == "half-left":
        return (0.0, 0.0, L / 2 + 4, W)
    return (0.0, 0.0, L, W)


def check_board(spec):
    """Geometric checks for agents that cannot look at the result.

    Returns a list of warnings (strings). Works on the spec as drawn
    (after apply_kind). Positions are the starting positions."""
    warn = []
    players = spec.get("players", [])
    arrows = spec.get("arrows", [])
    x0, y0, x1, y1 = view_metres(spec)
    m = PAD - 0.5     # a dot may stand up to ~2.5 m outside the lines

    def name(k):
        p = players[k]
        lab = f' "{p["label"]}"' if p.get("label") else ""
        return f'player {k+1} ({p.get("team", "A")}{lab}) at {p["at"]}'

    def d2(a, b):
        return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2

    # 1. inside the board
    for k, p in enumerate(players):
        x, y = p["at"]
        if not (x0 - m <= x <= x1 + m and y0 - m <= y <= y1 + m):
            warn.append(f"{name(k)} is outside the board view {list(view_metres(spec))}")
    # 2. dots too close
    for a in range(len(players)):
        for b in range(a + 1, len(players)):
            if d2(players[a]["at"], players[b]["at"]) < 3.0 ** 2:
                warn.append(f"{name(a)} and {name(b)} are less than 3 m apart (dots overlap)")
    # 3. arrow numbers covered, arrowheads hidden, runs without a dot
    for i, a in enumerate(arrows):
        pts = arrow_points(a)
        if a.get("label") not in (None, ""):
            mx = sum(q[0] for q in pts) / len(pts)
            my = sum(q[1] for q in pts) / len(pts)
            for k, p in enumerate(players):
                if d2(p["at"], (mx, my)) < (DOT_R + NUM_R) ** 2:
                    warn.append(f'number "{a["label"]}" of arrow {i+1} is covered by {name(k)}: '
                                "move the dot or bend the arrow with via")
        for k, p in enumerate(players):
            if d2(p["at"], pts[-1]) < (DOT_R - 0.1) ** 2:
                warn.append(f"arrow {i+1} ends under {name(k)}: end it about 1.5 m short so "
                            "the arrowhead stays visible")
    for st in build_steps(spec):
        for act in st:
            if act["type"] in ("run", "dribble") and act["player"] < 0:
                a = arrows[act["index"]]
                warn.append(f'{act["type"]} arrow {act["index"]+1} from {a["from"]} has no dot '
                            "within 4 m of its start: it will not move anyone in the animation")
    # 4. labels of areas and lines covered by dots
    boxes = []
    for a in spec.get("areas", []):
        if a.get("label"):
            ax, ay = min(a["rect"][0], a["rect"][2]), min(a["rect"][1], a["rect"][3])
            boxes.append((f'area label "{a["label"]}"', ax + 0.6, ay + 0.3,
                          ax + 0.6 + CHAR_M * len(a["label"]), ay + 2.1))
    for ln in spec.get("lines", []):
        if ln.get("label"):
            (lx, ly), (_, ly1) = ln["from"], ln["to"]
            w = CHAR_M * len(ln["label"])
            top = ly + 0.3 if ly1 >= ly else ly - 2.3
            if px(lx) + 6 + 8.5 * len(ln["label"]) > VIEW[0] + VIEW[2] - 8:
                boxes.append((f'line label "{ln["label"]}"', lx - 0.6 - w, top, lx - 0.6, top + 1.8))
            else:
                boxes.append((f'line label "{ln["label"]}"', lx + 0.6, top, lx + 0.6 + w, top + 1.8))
    for what, bx0, by0, bx1, by1 in boxes:
        for k, p in enumerate(players):
            x, y = p["at"]
            nx, ny = min(max(x, bx0), bx1), min(max(y, by0), by1)
            if (x - nx) ** 2 + (y - ny) ** 2 < DOT_R ** 2:
                warn.append(f"{what} is covered by {name(k)}")
    # 5. title and subtitle must fit the board width
    vw_px = (x1 - x0 + 2 * PAD) * S
    if 11.0 * len(spec.get("title", "")) > vw_px - 32:
        warn.append(f'title is too long for this board ({len(spec["title"])} characters, '
                    f'about {int((vw_px - 32) / 11)} fit): shorten it')
    if 7.3 * len(spec.get("subtitle", "")) > vw_px - 32:
        warn.append(f'subtitle is too long for this board ({len(spec["subtitle"])} characters, '
                    f'about {int((vw_px - 32) / 7.3)} fit): shorten it')
    # 6. numbers of the card
    exp = spec.get("expect")
    if isinstance(exp, dict):
        for team, n in exp.items():
            got = sum(1 for p in players if p.get("team", "A") == team)
            if got != n:
                warn.append(f'team {team}: the card says {n}, the board has {got} dots')
    return warn


def render_sheet(items, title):
    """One printable page with every board of a session or week, in order."""
    first = items[0][0] if items else {}
    lang = first.get("lang") or ("it" if first.get("credit", "").startswith("Metodologia") else "en")
    ui = UI.get(lang, UI["en"])
    cards = []
    for spec, svg, html_name in items:
        cards.append(f'<section class="board">{svg.strip()}'
                     f'<p><a href="{escape(html_name)}">{escape(ui["open"])}: '
                     f'{escape(spec.get("title", ""))}</a></p></section>')
    page_title = escape(title or ui["sheet"])
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{page_title}</title>
<style>
  body {{ margin: 0 auto; max-width: 1100px; padding: 12px; background: #0d2a1a; color: #e8f3ec;
         font-family: Helvetica, Arial, sans-serif; }}
  h1 {{ font-size: 22px; margin: 6px 0 14px; }}
  .board {{ margin: 0 0 22px; }}
  .board svg {{ width: 100%; height: auto; display: block; }}
  a {{ color: #9fd0ff; }}
  @media print {{
    body {{ background: #fff; color: #000; max-width: none; padding: 0; }}
    .board {{ break-inside: avoid; page-break-inside: avoid; margin: 0 0 8mm; }}
    .board svg {{ max-height: 125mm; width: auto; max-width: 100%; margin: 0 auto; }}
    .board p {{ display: none; }}
  }}
</style>
</head>
<body>
<h1>{page_title}</h1>
{chr(10).join(cards)}
</body>
</html>
"""



def main():
    import glob
    flags = {a.split("=", 1)[0]: (a.split("=", 1)[1] if "=" in a else True)
             for a in sys.argv[1:] if a.startswith("--")}
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    inputs, out_arg = [], None
    for a in args:
        if a.lower().endswith(".svg"):
            out_arg = a
        elif any(c in a for c in "*?["):
            inputs += sorted(glob.glob(a))          # Windows shells do not expand globs
        else:
            inputs.append(a)
    if not inputs:
        print(__doc__)
        sys.exit(1)
    if out_arg and len(inputs) > 1:
        sys.exit("lavagna.py: an output .svg name works with one input file only")
    total, sheet_items = 0, []
    for src in inputs:
        try:
            with open(src, encoding="utf-8") as f:
                spec = json.load(f)
        except (OSError, json.JSONDecodeError) as e:
            sys.exit(f"lavagna.py: cannot read {src}: {e}")
        dst = out_arg or src.rsplit(".", 1)[0] + ".svg"
        boards = spec if isinstance(spec, list) else [spec]
        for i, b in enumerate(boards):
            out = dst if len(boards) == 1 else dst.rsplit(".", 1)[0] + f"-{i+1}.svg"
            where = src if len(boards) == 1 else f"{src} board {i+1}"
            try:
                svg = render(b)                 # also sets pitch size and view
                warnings = check_board(apply_kind(b))
            except (KeyError, TypeError, ValueError, IndexError) as e:
                sys.exit(f"lavagna.py: {where} is not valid ({e!r}); "
                         "see references/lavagna-tattica.md for the format")
            for w in warnings:
                print(f"WARNING {where}: {w}", file=sys.stderr)
            total += len(warnings)
            if "--check" in flags:
                continue
            with open(out, "w", encoding="utf-8") as f:
                f.write(svg)
            print(out)
            html_out = out.rsplit(".", 1)[0] + ".html"
            name = html_out.replace("\\", "/").rsplit("/", 1)[-1].rsplit(".", 1)[0]
            with open(html_out, "w", encoding="utf-8") as f:
                f.write(render_html(b, svg, name))
            print(html_out)
            sheet_items.append((b, svg, name + ".html"))
    if "--sheet" in flags and sheet_items:
        folder = inputs[0].replace("\\", "/").rsplit("/", 1)[0] if "/" in inputs[0].replace("\\", "/") else "."
        title = flags["--sheet"] if isinstance(flags["--sheet"], str) else ""
        sheet_out = folder + "/index.html"
        with open(sheet_out, "w", encoding="utf-8") as f:
            f.write(render_sheet(sheet_items, title))
        print(sheet_out)
    print(f"checks: {total} warning(s)" if total else "checks: OK, no warnings")
    if total and "--strict" in flags:
        sys.exit(2)


if __name__ == "__main__":
    main()
