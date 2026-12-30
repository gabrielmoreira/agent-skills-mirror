#!/usr/bin/env python3
"""/vox: spec.json -> a paper-collage explainer scene: a red route crosses a paper map, Tibet pops up like a pop-up book, the plane swings around it (1080x1920, 4.4 s).

    python3 build.py <spec.json> [--snap 2.6]
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'title': ['Why planes', 'avoid Tibet'], 'highlight': 'Tibet', 'label': 'avg 14,800 ft',
    'region': 'TIBET', 'from': 'EUROPE', 'to': 'EAST ASIA', 'accent': '#ffd800', 'line': '#e0261c',
    'world': json.loads((HERE / 'world.json').read_text()),      # coastlines + relief for paperMap(); the template reads it as SPEC.world
}


def check(spec):
    if not isinstance(spec['title'], list) or not 1 <= len(spec['title']) <= 2:
        sys.exit('spec: "title" takes 1 or 2 short lines')
    for line in spec['title']:
        if len(line) > 16:
            print(f'note: "{line}" is long; the headline shrinks to fit. Keep each line under ~16 characters.')
    if spec['highlight'] and not any(spec['highlight'] in line for line in spec['title']):
        sys.exit(f'spec: "highlight" has to be a piece of the title, exactly as written ("{spec["highlight"]}" is not in it)')
    for k, n in (('label', 18), ('region', 10), ('from', 12), ('to', 12)):
        if len(spec[k]) > n:
            print(f'note: "{k}" over ~{n} characters makes a wide strip; check the sheet')
    for k in ('accent', 'line'):
        if not re.fullmatch(r'#[0-9a-fA-F]{6}', spec[k]):
            sys.exit(f'spec: "{k}" is a hex colour like #ffd800')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: 4.4, three=True, check=check)
