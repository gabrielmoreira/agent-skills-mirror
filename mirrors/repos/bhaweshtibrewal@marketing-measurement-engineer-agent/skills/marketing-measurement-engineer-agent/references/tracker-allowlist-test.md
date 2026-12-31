# Tracker allowlist test

Ids from a sister site, an employer or a copied template can end up on the wrong property. One allowlist file and
one test stop that.

## The allowlist

Keep one plain text file (default `tracker-allowlist.txt`, saved as `tracker_allowlist` in
`.crew/marketing-measurement-engineer-agent.md`). One id per line, with a comment after `#` saying which tool and
which property it belongs to. Every analytics, ads, tag-manager and pixel id that may appear on this site goes in it.

## The test

Run it in the build or in CI. It reads every built page and source file, finds anything shaped like a tracking id
and fails on any id that is not in the allowlist. Shapes to look for (invented examples):

- analytics measurement ids such as `G-AB12CD34EF`
- ads conversion ids such as `AW-1234567890`
- tag-manager container ids such as `GTM-ABC1234`
- pixel or session-recording ids passed to an init call, such as `init('PIXEL_ID')` where the id is a long run of digits

A minimal standard-library version:

```python
import pathlib
import re
import sys

ALLOW = {l.split("#")[0].strip() for l in open("tracker-allowlist.txt") if l.split("#")[0].strip()}
SHAPES = re.compile(r"\b(?:G-[A-Z0-9]{6,12}|AW-\d{6,12}|GTM-[A-Z0-9]{4,9})\b")
PIXEL = re.compile(r"init['\"]?\s*[,(]\s*['\"](\d{10,20})['\"]")
bad = []
for path in pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".").rglob("*"):
    if path.suffix in {".html", ".js", ".ts", ".tsx", ".jsx", ".json"} and "node_modules" not in path.parts:
        text = path.read_text(errors="ignore")
        for found in SHAPES.findall(text) + PIXEL.findall(text):
            if found not in ALLOW:
                bad.append(f"{path}: {found}")
print("\n".join(bad) or "trackers ok")
sys.exit(1 if bad else 0)
```

## Rules

- A failing test is fixed by removing the stray id, never by adding it to the allowlist without the owner's yes.
- Adding a new tool means adding its id and a comment in the same change.
- Re-run the live page audit after any template or theme change, since templates often carry their own ids.
