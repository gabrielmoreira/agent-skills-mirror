# Tactical board (lavagna tattica)

The skill can draw each drill or principle on a tactical board (pitch, areas, goals, players,
ball, arrows). The agent writes a small JSON description and runs the bundled script
`scripts/lavagna.py` (Python 3, standard library only), which writes two self-contained files:

- `.svg`: the static board. Opens in any browser, in VS Code and Cursor, and on GitHub.
- `.html`: the interactive board, for the tablet or the dressing-room screen. The coach can drag
  the players, play the example (the ball moves along the passes and the dots make their runs),
  show it one step at a time to explain it, hide the arrows, undo the last move or reset all
  positions, print, and save the board as PNG or SVG. Dragging works with a finger on tablets
  and phones. A selector gives each team the colour of its bibs (red, blue, fluo yellow, green,
  white, orange, black); a team named after a colour in the legend ("Blue team") takes the new
  name, and the board warns against red with green, which many players cannot tell apart.
  No internet connection needed. Published inside another page (e.g. a claude.ai artifact), the
  save and print buttons are blocked, so the board hides them and says to download the file.

For a session or a week, the script also writes `lavagne/index.html`: every board of the
answer on one page, in order, ready to print and take to the pitch.

## When to draw

- **Session or week**: one board for each card (drill, situation, tension block, themed match,
  speed drill). No board for warm-up, free final games, cool-down or one-line items.
- **Single drill**: one board.
- **Principle or shape explanation** (build-up, rest defence, pressing triggers, 2-3-5...):
  one board when it helps to understand, or when the user asks.
- Draw only if you can write files in the user's workspace. In a chat without file access,
  skip the boards and say in one line that they need an agent with file access.

## How

1. Write one JSON file per board in a folder `lavagne/` of the user's workspace (create it),
   named `<nn>-<short-name>.json` (e.g. `lavagne/01-switch-it-in-two.json`). A JSON list of
   boards in one file is also accepted: it writes numbered SVG files.
2. Run, from the workspace, once for all the boards of the answer:
   `python3 <skill-folder>/scripts/lavagna.py "lavagne/*.json" --sheet="<session or week title>"`
   (on Windows `py -3` or `python`; the quotes keep the pattern for the script, which expands
   it itself). The `.svg` and `.html` of each board are written next to its JSON, and
   `--sheet` adds `lavagne/index.html`. For a single drill, give its file and leave out `--sheet`.
3. Under each card add one line with the paths:
   `**Board:** lavagne/01-switch-it-in-two.svg · lavagne/01-switch-it-in-two.html (interactive)`
   (Italian: `**Lavagna:** ... (interattiva)`). With a sheet, add one line before the closing
   line: `**Printable boards:** lavagne/index.html` (Italian: `**Lavagne da stampare:**`).
4. If Python is not available, keep the JSON files and give the user the command in one line.
5. If the script prints an error or a `WARNING`, fix the JSON and run it again until it
   prints `checks: OK, no warnings` (see "Checks" below).
6. When the user asks to change a board (move a player, add a run, change the space), edit its
   JSON and run the script again. Never edit the SVG or HTML by hand.

## Coordinates

Metres on a pitch seen from above, 105 × 68 unless the board sets `pitch` (e.g. `[100, 60]`
when the coach gives the size of his own pitch). `x = 0` is our goal line and **we attack left to
right**; `y = 0` is the top touchline, `y = 68` the bottom one. The centre spot is `[52.5, 34]`,
their penalty spot `[94, 34]`, their goal `[105, 34]`. With a custom `pitch` [L, W]: centre
spot `[L/2, W/2]`, their penalty spot `[L-11, W/2]`, their goal `[L, W/2]`. Points just outside the lines
(up to 2.5 m) are still drawn: use them for a server on the touchline.

For a drill on a smaller space, place the space where it is on the real pitch (rule 5 of the
method: match spaces) and draw it as an area.

## Fields

| Field | Content |
|---|---|
| `kind` | `"drill"` (default) or `"principle"` |
| `pitch` | `[length, width]` in metres, default `[105, 68]` |
| `title` | Card name (drill) or principle name |
| `subtitle` | One line: moment · numbers · space · series (e.g. "Organised attack · 7 v 6 + GK · 52 × 68 m · 4 × 6′") |
| `view` | `"full"`, `"half-right"` (their half), `"half-left"` (our half) or `[x0, y0, x1, y1]` |
| `areas` | `{"rect": [x0, y0, x1, y1], "label": "52 × 68 m", "color": "#ffe14d", "style": "dashed"/"solid"}` |
| `lines` | `{"from": [x, y], "to": [x, y], "label": "...", "style": "dashed"/"solid"}`: zone or offside lines, corridors |
| `goals` | `{"at": [x, y], "width": 3, "type": "mini"/"goal", "orientation": "vertical"/"horizontal"}`: defaults: `type` "mini", `orientation` "vertical"; the two full-size goals are always drawn |
| `cones` | `[x, y]` points |
| `players` | `{"team": "A"/"B"/"N"/"GK"/"S", "at": [x, y], "label": "..."}`. A blue, B yellow, N neutral (orange), GK dark, S coach or server (white) |
| `balls` | `[x, y]` points (the ball is drawn next to the player at that point) |
| `arrows` | `{"type": "pass"/"run"/"dribble"/"shot", "from": [x, y], "to": [x, y], "via": [x, y], "label": "1", "step": 2}`: `via` bends the arrow; `step` sets when it moves in the animation (see below) |
| `legend` | Names in the user's language: `{"A": "Attack (7)", "B": "Defence (6)", "GK": "GK", "S": "Coach", "N": "Neutral", "mini": "Mini-goal", "cone": "Cone", "arrows": {"pass": "Ball path"}}` |
| `credit` | The mandatory closing line, in the user's language |
| `lang` | `"it"` or `"en"` for the buttons of the interactive board (default: guessed from `credit`) |
| `expect` | Dots per side as written in the card, e.g. `{"A": 7, "B": 6, "GK": 1, "S": 1}`: the script warns if the board differs. Always set it on drill boards |
| `react` | `false` keeps the side without the ball still in the animation (default: it reacts, see below) |

## Drill boards (`"kind": "drill"`)

The author's rule holds on the board too: **no role-by-role tasks, no "who plays which
opponent"**. The board shows what can happen, never who is who. A drill board shows:

- the space with its size, goals, mini-goals, lines and cones;
- the players as **unlabelled dots**, one colour per side, with numbers matching the card;
  `S` for the coach or server and `N` for neutral players are the only labels. In the legend,
  name each side by its colour or by what it does in the drill ("Blue team", "Attack (7)"),
  never as the opponent or as the side that copies the opponent;
- **one example of how the play develops**: 2 to 4 passes numbered in order (0 for the
  restart by the coach or server, then 1, 2, 3...; when the goalkeeper restarts, start from 1),
  plus at most 3 runs or dribbles that make those passes possible (the dot that moves into
  the free space before the ball reaches it). Runs and dribbles carry no number. In a
  transition drill the path can show the turnover: one pass ends on a dot of the other side,
  and the numbering goes on with the passes of the side that won the ball.

**Animation.** The interactive board plays the example step by step. Each pass or shot is a
step, in number order. A run or dribble moves the dot that stands at its `from` point
(within 4 m), in the step given by `step`: give it the number of the pass it prepares, so
the dot reaches the space while that ball travels (set the pass `to` at the run's end, about
1.5 m short of it). Without `step`, a run moves with the first pass. A dot can run twice:
the second run starts where the first ended. A dribble moves the ball with the dot.

**The side without the ball moves by itself.** In every step the script slides its block with
the ball, sends the closest dot towards the new ball carrier and brings back the dots the ball
has passed. Write nothing for this: no extra arrows, no labels, and no comment on these moves in
the card. Your arrows always win (a dot that has to win the ball is there when the ball
arrives), and the moves keep off the ball's path. They do not count towards the 3 runs. They
follow the direction of play, so place the sides as in "Coordinates". The static board shows
the starting positions, as before.

The script enforces the rule: with `kind` "drill" it removes player labels (except S and N)
and the numbers of runs and dribbles. The written card does not change: it still gives
numbers only.

## Principle boards (`"kind": "principle"`)

For shapes and principles, use the role codes of `codici-ruolo.md` for our players (English
codes in English answers, Italian codes in Italian) and the generic letters for opponents.
All arrow types are allowed; keep it to the few arrows that show the principle (at most 4-5).
Areas and lines can mark corridors, the rest defence, the pressing zone.

## Checks

The script checks every board, so agents that cannot look at images get the same safety. It
prints a `WARNING` line (on stderr) for each problem:

- dots less than 3 m apart, or outside the view;
- an arrow's number, an area label or a line label covered by a dot;
- an arrow that ends under a dot, so its head is hidden (end it about 1.5 m short);
- a run or dribble with no dot within 4 m of its start (it would move nobody);
- a number of dots per side that differs from `expect`;
- a title or subtitle too long for the width of the board.

Tips that avoid most warnings: area and line labels sit at the top-left corner of the area or
at the start of the line, so keep dots about 3 m away from there; the number of an arrow sits
at its middle, so a very short pass puts it on a dot (make it longer or bend it with `via`);
on half or custom views keep the subtitle short (about 55 characters on a half pitch).
When a drill runs on two or more identical pitches, draw one of them, give `expect` the
numbers of one pitch and write "× 2" in the area label. A run with `"step": 0` moves with the
restart pass "0".

Fix every warning and run again. `--check` runs only the checks; `--strict` exits with code 2
when there are warnings. Then check what the script cannot see:
- Title, subtitle and legend are in the user's language; `credit` is the closing line.
- Do not redraw diagrams from the book: every board is new, built from the card it illustrates.

## Example (the filled-in card of SKILL.md)

```json
{
 "kind": "drill",
 "title": "Switch it in two",
 "subtitle": "Organised attack · 7 v 6 + GK · 52 × 68 m · 4 × 6′",
 "view": "half-right",
 "areas": [{"rect": [52.5, 0, 105, 68], "label": "52 × 68 m"}],
 "goals": [{"at": [52.5, 17], "width": 3}, {"at": [52.5, 51], "width": 3}],
 "players": [
  {"team": "A", "at": [60, 34]}, {"team": "A", "at": [66, 22]}, {"team": "A", "at": [66, 46]},
  {"team": "A", "at": [82, 4]}, {"team": "A", "at": [85, 24]}, {"team": "A", "at": [88, 40]},
  {"team": "A", "at": [84, 63]},
  {"team": "B", "at": [90, 14]}, {"team": "B", "at": [92, 27]}, {"team": "B", "at": [92, 41]},
  {"team": "B", "at": [90, 54]}, {"team": "B", "at": [78, 30]}, {"team": "B", "at": [78, 44]},
  {"team": "GK", "at": [102.5, 34]},
  {"team": "S", "at": [66, 70.5], "label": "S"}
 ],
 "balls": [[66, 70.5]],
 "arrows": [
  {"type": "pass", "from": [66, 69], "to": [66, 47.5], "label": "0"},
  {"type": "pass", "from": [66, 46], "to": [60, 35.5], "label": "1"},
  {"type": "pass", "from": [60, 34], "to": [81, 5.5], "via": [68, 14], "label": "2"}
 ],
 "expect": {"A": 7, "B": 6, "GK": 1, "S": 1},
 "legend": {"A": "Attack (7)", "B": "Defence (6)", "S": "Coach / server", "arrows": {"pass": "Ball path"}},
 "credit": "Methodology from the forthcoming book \"The Game Model. Building, Training and Testing Your Team's Identity, from the Ninth to the Fourth Tier of Italian Football\" by Andrea Bussone."
}
```

Arrows end about 1.5 m before the receiving dot so the arrowhead stays visible.
