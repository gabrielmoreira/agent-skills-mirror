#!/usr/bin/env python3
"""Check an explainer plan before spending credits. Python 3.9+, standard library."""
import sys, json, math
from pathlib import Path

def check(p):
    def require(ok, why):
        if not ok:
            raise ValueError(why)
    def seconds(x):
        return type(x) in (float, int) and math.isfinite(x) and x > 0
    def filled(x):
        return isinstance(x, str) and bool(x.strip())
    require(isinstance(p, dict), 'Expected a JSON object')
    for k in ('title','source','landmark'):
        require(filled(p.get(k)), 'Missing ' + k)
    length = p.get('duration')
    require(seconds(length), 'Invalid duration')
    rows = p.get('beats')
    require(isinstance(rows, list) and rows, 'Supply a list of beats')
    start, count, proof, warnings = 0, 0, [], []
    for i, b in enumerate(rows, 1):
        require(isinstance(b, dict), f'Beat {i} must be an object')
        t = b.get('end')
        require(seconds(t) and start < t <= length, f'Beat {i} end must increase within duration')
        require(filled(b.get('picture')), f'Missing picture at beat {i}')
        require(isinstance(b.get('line',''), str), f'Invalid line at beat {i}')
        n = len(b.get('line','').split())
        if n / (t - start) > 3.4:
            warnings.append(f'Beat {i} may be rushed. Time it against the voice.')
        count += n
        if 'proof' in b:
            proof.append(b['proof'])
        start = t
    require(abs(start - length) < 0.001, 'Last beat must end at duration')
    require(proof == ['before','during','after'], 'Mark one before, during and after beat in that order')
    pictures = [' '.join(b['picture'].lower().split()) for b in rows if 'proof' in b]
    if len(set(pictures)) < 3:
        warnings.append('Proof pictures repeat. Identify a distinct visible state at each step.')
    if count and not 2.4 <= count/length <= 3.2:
        warnings.append('Pace differs from the sample. Check the actual delivery.')
    return dict(seconds=length, beats=len(rows), words=count, words_per_second=round(count/length,2), warnings=warnings)

def brief(p, result):
    lines = ['# ' + p['title'], '', p['source'], '',
             f"{result['seconds']:g} seconds · {result['words']} words · {result['words_per_second']:.2f} words per second",
             '', 'Keep in view', '', p['landmark'], '', '## Shot and voice cues', '']
    start = 0
    for b in p['beats']:
        label = ' / ' + b['proof'].upper() if 'proof' in b else ''
        lines += [f"**{start:.2f}–{b['end']:.2f}s{label}**", '', b['picture'], '']
        if b.get('line', '').strip():
            lines += ['> ' + b['line'].strip(), '']
        start = b['end']
    lines += ['## Check against the returned footage', '']
    lines.extend('- ' + w for w in result['warnings'])
    for b in p['beats']:
        if 'proof' in b:
            lines += [f"- [ ] {b['proof'].title()} — {b['picture']} Record the actual timestamp."]
    lines += ['- [ ] The transition is understandable on mute.',
              '- [ ] Captions do not overlap the evidence.',
              '- [ ] Sound and picture agree at normal speed.',
              '- [ ] Record raw result, edits and outstanding approvals separately.']
    return '\n'.join(lines)

if __name__ == '__main__':
    if len(sys.argv) not in (2, 3) or (len(sys.argv) == 3 and sys.argv[2] != '--brief'):
        sys.exit('Usage: python3 check_plan.py plan.json [--brief]')
    try:
        plan = json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
        result = check(plan)
        print(brief(plan, result) if len(sys.argv) == 3 else json.dumps(result, indent=2))
    except (OSError, ValueError, OverflowError) as e:
        sys.exit('Plan error: ' + str(e))
