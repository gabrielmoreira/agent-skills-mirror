#!/usr/bin/env python3
"""/ps2: spec.json -> a PlayStation-2-era game scene: grandma drifts away from two police cars (1080x1920, 4.4 s).

    python3 build.py <spec.json> [--snap 1.7,2.6,3.4]
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {'title': 'MISSION PASSED', 'sub': 'home before bingo', 'prompt': 'Press ✕ to drift',
            'plate': 'NANA', 'car': '#d8c49a', 'cardigan': '#e0568c', 'stars': 5}


def check(spec):
    if not spec['title'] or len(spec['title']) > 16:
        sys.exit('spec: "title" is 1 to 16 characters (it is the big gold line)')
    if len(spec['sub']) > 26:
        sys.exit('spec: "sub" fits up to 26 characters')
    if len(spec['prompt']) > 22 or sum(spec['prompt'].count(b) for b in '✕○□△') > 1:
        sys.exit('spec: "prompt" fits up to 22 characters with one button (✕ ○ □ △)')
    if len(spec['plate']) > 7:
        sys.exit('spec: "plate" fits up to 7 characters')
    for k in ('car', 'cardigan'):
        if not re.fullmatch(r'#[0-9a-fA-F]{6}', spec[k]):
            sys.exit(f'spec: "{k}" is a colour like #d8c49a')
    if spec['stars'] not in range(1, 6):
        sys.exit('spec: "stars" is 1 to 5')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: 4.4, three=True, check=check)
