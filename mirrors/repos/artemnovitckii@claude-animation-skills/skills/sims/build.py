#!/usr/bin/env python3
"""/sims: spec.json -> a 2004 life-sim game scene: a cut-away house, a Sim with a floating crystal, and a toaster that goes wrong (1080x1920, 4.4 s).

    python3 build.py <spec.json> [--snap 2.6]
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

PAPERS = ('teal', 'mustard', 'rose', 'sky')
DEFAULTS = {'lines': ['New skill: Cooking', 'level 0'], 'needs': ['Hunger', 'Fun', 'Comfort', 'Energy'],
            'wallpaper': 'teal', 'shirt': '#6a5136'}


def check(spec):
    if not isinstance(spec['lines'], list) or not 1 <= len(spec['lines']) <= 2:
        sys.exit('spec: "lines" takes 1 or 2 short lines for the game message')
    for text, n in zip(spec['lines'], (19, 24)):
        if len(text) > n:
            print(f'note: "{text}" is over {n} characters; the message box may cut it off')
    if not isinstance(spec['needs'], list) or len(spec['needs']) != 4:
        sys.exit('spec: "needs" takes exactly 4 words for the bars')
    for w in spec['needs']:
        if len(w) > 8:
            print(f'note: "{w}" is over 8 characters; it may run into its bar')
    if not re.fullmatch(r'#[0-9a-fA-F]{6}', str(spec['shirt'])):
        sys.exit('spec: "shirt" is a hex colour with 6 digits, like "#6a5136"')
    if spec['wallpaper'] not in PAPERS:
        sys.exit(f'spec: "wallpaper" is one of {", ".join(PAPERS)}')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: 4.4, three=True, check=check)
