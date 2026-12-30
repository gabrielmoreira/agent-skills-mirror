#!/usr/bin/env python3
"""/anthropic: spec.json -> one locked horizon, whole worlds cutting around it, a tiny traveller who never stops, a quiet serif title (1080x1920, 4.4 s).

    python3 build.py <spec.json> [--snap 0.3,0.9,1.5,1.9,2.15,2.4,2.65,3.2]
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

BUILT_IN = ['savanna', 'steppe', 'sea', 'dune', 'ice', 'orbit', 'moon', 'mars']
DEFAULTS = {'title': 'Keep going', 'worlds': BUILT_IN, 'grain': 1}


def check(spec):
    w = spec['worlds']
    if not isinstance(w, list) or not 2 <= len(w) <= 10:
        sys.exit('spec: "worlds" takes a list of 2 to 10 world names; the last one stays and holds the title')
    unknown = [x for x in w if x not in BUILT_IN]
    if unknown and not spec.get('template'):
        sys.exit(f'spec: no world called {", ".join(map(str, unknown))}. Built in: {", ".join(BUILT_IN)}. To add your own, copy template.html (see SKILL.md)')
    if len(str(spec['title'])) > 16:
        print('note: a title over ~16 characters gets small, and the traveller may still be beside it when it appears')
    if w[-1] == 'ice':
        print('note: "ice" has a pale sky, so a white title is hard to read on it; end on another world')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: 4.4, check=check)
