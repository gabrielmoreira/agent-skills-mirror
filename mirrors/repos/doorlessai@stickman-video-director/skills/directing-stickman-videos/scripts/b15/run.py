"""Render a reviewed, project-local B15 scene.py. Both --check and --output execute trusted Python."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import time
sys.dont_write_bytecode = True
try:
    from canvas import Art, sk
except ImportError:
    raise SystemExit("B15 needs skia-python and NumPy. See scripts/b15/requirements.txt")

FPS = 30


def read(project):
    def load(file):
        return json.loads((project / file).read_text(encoding='utf-8'))

    spec, cues, effects = [load(f + '.json') for f in ('request', 'cues', 'effects')]
    if spec.get('style') != 'B15' or spec.get('ratio') not in ('16:9', '9:16'):
        raise ValueError('B15 needs style B15 and ratio 16:9 or 9:16')
    duration = spec['seconds']
    if type(duration) not in (int, float) or not math.isfinite(duration) or duration <= 0 or round(duration*FPS) < 1:
        raise ValueError('Expected positive duration')
    end = 0
    for cue in cues:
        if not (end <= cue['start'] < cue['end'] <= duration and cue['text'].strip()):
            raise ValueError('Check the timing, order and content of '+str(cue))
        end = cue['end']
    if not cues or spec['story'].split() != ' '.join(c['text'] for c in cues).split():
        raise ValueError('Story changed or lines are missing. Re-author the cues and scene for this script.')
    for s, kind, pan, level in effects:
        if not (0 <= s < duration and isinstance(kind, str) and kind.strip()
                and -1 <= pan <= 1 and math.isfinite(level) and level >= 0):
            raise ValueError('Invalid effect at '+str(s))
    return spec, cues


def render(project, output, check):
    spec, cues = read(project)
    scene = project / 'scene.py'
    if not scene.is_file() or scene.is_symlink():
        raise ValueError("Create and review a project-local scene.py before rendering")
    if not check and (output.exists() or output.is_symlink() or output.suffix != '.mp4'):
        raise ValueError('Give an unused .mp4 path')
    if not check and (not shutil.which('ffmpeg') or not shutil.which('ffprobe')):
        raise SystemExit('FFmpeg with libx264 and ffprobe required')
    start = time.monotonic()
    # Explicit trusted-code boundary. No path in JSON is passed to run_path.
    draw = runpy.run_path(str(scene))['draw']
    count = round(spec['seconds']*FPS)
    tall = spec['ratio'] == '9:16'
    w,h = (1080,1920) if tall else (1920,1080)
    probes = {0, count-1}
    for c in cues:
        probes.update(min(count-1, int(t*FPS)) for t in (c['start'],(c['start']+c['end'])/2))
    checks = {}

    def frame(i):
        a = Art(2, tall)
        draw(a, i/FPS, spec, cues)
        img = a.snap()
        if img.colorType() == sk.ColorType.kRGBA_8888_ColorType:
            data = img.tobytes()
        else:
            data = img.toarray(colorType=sk.ColorType.kRGBA_8888_ColorType).tobytes()
        if i in probes:
            checks[i] = hashlib.sha256(data).hexdigest()
        return data

    if check:
        for i in sorted(probes):
            frame(i)
    else:
        args = ['ffmpeg','-nostdin','-v','error','-n','-f','rawvideo','-s',f'{w}x{h}',
                '-pixel_format','rgba','-framerate',str(FPS),'-i','pipe:0','-an',
                '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
                '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
                '-c:v','libx264','-preset','veryfast','-crf','15','-threads','3',
                '-tune','animation','-movflags','+faststart',str(output)]
        with subprocess.Popen(args, stdin=subprocess.PIPE) as p:
            with p.stdin as stream:
                for i in range(count):
                    stream.write(frame(i))
            if p.wait():
                raise RuntimeError("FFmpeg failed")
        video = json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames',
            '-show_entries','stream=width,height,nb_read_frames','-of','json',str(output)]))['streams']
        if video != [dict(width=w,height=h,nb_read_frames=str(count))]:
            raise ValueError('Unexpected decoded stream count or geometry '+str(video))
    print(json.dumps(dict(width=w,height=h,fps=FPS,frames=count,check_only=check,
          sha256=checks,elapsed=round(time.monotonic()-start,3),skia=sk.__version__)))


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project', type=Path, required=True)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--check', action='store_true', help='Run the trusted painter at shot boundaries without encoding')
    args=parser.parse_args()
    if not args.check and not args.output:
        parser.error('Use --output or --check')
    render(args.project.resolve(),args.output.absolute() if args.output else None,args.check)
