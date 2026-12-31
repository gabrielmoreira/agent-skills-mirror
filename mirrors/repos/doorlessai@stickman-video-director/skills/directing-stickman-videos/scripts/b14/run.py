"""B14 Day-by-Day Survival — isolated vector rendering at 30 fps."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parent / 'engine'))
import cv2 as cv
import numpy as np
import pen
import movie42
from board42 import board
from story42 import compile_script, direct

FPS = 30
SFX = dict(bell='bell', chime='ding', thud='thud', click='click', metal='thud',
           step='step', splash='splash', cat='pop', radio='click', hiss='whoosh',
           paper='paper', crowd='whoosh', alarm='horn', drop='thud')


def assemble(project):
    request = json.loads((project / 'request.json').read_text(encoding='utf-8'))
    if request['style'] != 'B14' or request['ratio'] not in ('16:9', '9:16'):
        raise ValueError('Expected B14 in 16:9 or 9:16')
    script = compile_script(board((project / 'film.ngi').read_text(encoding='utf-8')))
    rows = script['shots']
    if script['language'] != 'en':
        raise ValueError('The portable renderer expects an English board')
    cursor, cues, effects = 0, [], []
    for r in rows:
        r.update(start=cursor, n=r['hold'], caps=[])
        cursor += r['n']
        if r['text']:
            if '|' in r['text']:
                raise ValueError('Use one narration phrase per shot')
            r['caps'].append([r['start']+1, cursor-2, r['text']])
            cues.append(dict(start=round(r['start']/FPS, 3), end=round(cursor/FPS, 3), text=r['text']))
    if not cues or ' '.join(c['text'] for c in cues).split() != request['story'].split():
        raise ValueError('request.story must match narration in film.ngi')
    if cursor != FPS*request['seconds']:
        raise ValueError(f'Expected {request["seconds"]*FPS} frames, film.ngi holds total {cursor}')
    direct(rows)
    for r in rows:
        if r['zone'] in ('outside', 'deck') and r['weather'] in ('rain', 'storm') and r['fx'] != 'none':
            effects.append([round(r['start']/FPS, 3), 'rain', 0, .6])
        for frame, kind, vol in r['events']:
            if kind in SFX and 0 <= frame < r['n']:
                effects.append([round((r['start']+frame)/FPS, 3), SFX[kind], 0, round(vol, 2)])
    return request['ratio'] == '9:16', rows, cues, sorted(effects)


def proof(movie, output):
    # Render the midpoint of each shot using the same camera and HUD as the final.
    w, h = (180, 320) if pen.tall else (384, 216)
    cols = min(len(movie.shots), 5 if pen.tall else 3)
    sheet = np.zeros((h*((len(movie.shots)+cols-1)//cols), w*cols, 3), np.uint8)
    for i, q in enumerate(movie.shots):
        y, x = i//cols*h, i%cols*w
        pen.A.fill(0)
        img = movie.frame(q.start + q.n//2)
        sheet[y:y+h, x:x+w] = cv.resize(img, (w, h), interpolation=cv.INTER_AREA)
    if not cv.imwrite(str(output), sheet):
        raise OSError(output)


def render(movie, output):
    encoder = shutil.which('ffmpeg')
    if encoder is None:
        raise RuntimeError('Install ffmpeg with libx264 on PATH')
    h, w, _ = pen.A.shape
    tmp = output.with_suffix('.part.mp4')
    cmd = [encoder, '-hide_banner', '-loglevel', 'error', '-n', '-f', 'rawvideo',
           '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', 'pipe:0',
           '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16',
           '-threads', '2', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(tmp)]
    start = time.monotonic()
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for i in range(movie.end):
            pen.A.fill(0)
            proc.stdin.write(memoryview(movie.frame(i)))
            if (i+1) % 150 == 0:
                print(f'{i+1}/{movie.end} in {time.monotonic()-start:.2f}s', flush=True)
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError('FFmpeg failed; output not promoted')
    tmp.replace(output)
    print(f'{w}x{h}, {movie.end} frames in {time.monotonic()-start:.2f}s')


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument('--project', required=True, type=Path)
    arg.add_argument('--output', required=True, type=Path)
    arg.add_argument('--proof', action='store_true', help='Only render a contact sheet to proof.jpg')
    args = arg.parse_args()
    project, out = args.project.resolve(), args.output.resolve()
    if out.parent != project or out.suffix != '.mp4':
        arg.error('Output must be an MP4 inside the project folder')
    if not args.proof and out.exists():
        arg.error('Output exists. Choose a new filename.')
    cv.setNumThreads(1)
    pen.tall, rows, cues, effects = assemble(project)
    previous = project / 'cues.json'
    if previous.exists():
        approved = json.loads(previous.read_text(encoding='utf-8'))
        if len(approved) != len(cues) or any(any(a[k] != v for k,v in b.items()) for a,b in zip(approved,cues)):
            raise ValueError('Board changed. Reconcile the approved timing and words before rendering.')
    movie42.setup(2 if args.proof else 4)
    movie = movie42.Movie(rows)
    if args.proof:
        proof(movie, project/'proof.jpg')
    else:
        render(movie, out)
    for key, data in (('cues', cues), ('effects', effects)):
        dest = project / (key+'.json')
        if dest.exists():
            # Preserve editorial line breaks and the reviewed effects mix.
            continue
        dest.write_text(json.dumps(data, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')


if __name__ == '__main__':
    main()
