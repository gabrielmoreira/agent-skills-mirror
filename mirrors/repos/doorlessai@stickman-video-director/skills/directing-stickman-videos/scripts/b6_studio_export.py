"""CLI export for Studio 62. Keep the fingerprinted engine intact for existing reviews."""
import argparse
import os
from pathlib import Path
import subprocess
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'assets/b6/studio'))
from studio import Image, Plan, Screen, need, target


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('cmd', choices=['preview', 'render'])
    parser.add_argument('project', type=Path)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--frames', type=int)
    args = parser.parse_args()
    final = args.cmd == 'render'
    need(target().exists(), 'Build native library first with build.py on a supported compiler')
    plan = Plan(args.project, 1080 if final else 540)
    count = plan.n if args.frames is None else args.frames
    need(0 < count <= plan.n and not (final and args.frames is not None), 'Invalid preview range')

    def progress(n):
        print(f'[B6 {args.cmd}] {n}/{count} frames', file=sys.stderr, flush=True)

    progress(0)
    # Validate the whole timeline even when rendering only its opening.
    for i in range(plan.n):
        plan.frame(None, i / 30)
    screen = Screen('rock', plan.width, 2 if final else 1, plan)
    tmp = args.out.with_suffix('.part.mp4')
    # Match the Studio 62 encoder settings. Only a short preview needs an audio cutoff.
    cmd = [os.environ.get('FFMPEG', 'ffmpeg'), '-v', 'error', '-nostdin', '-n',
           '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{plan.width}x{plan.height}',
           '-r', '30', '-i', 'pipe:0', '-i', str(plan.dir / 'mix.wav'),
           '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-color_primaries', 'bt709',
           '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:v', 'libx264', '-crf', '15',
           '-preset', 'fast', '-c:a', 'aac', '-b:a', '224k', '-movflags', '+faststart']
    if count < plan.n:
        cmd.extend(['-t', f'{count / 30:.9f}'])
    cmd.append(str(tmp))
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        last = time.monotonic()
        for i in range(count):
            raw = screen.render(i / 30)
            image = Image.frombuffer('RGBA', (plan.width, plan.height), raw, 'raw', 'RGBA', 0, 1)
            if i in plan.labels:
                image.alpha_composite(*plan.labels[i])
            proc.stdin.write(image.tobytes())
            now = time.monotonic()
            if i == 0 or i + 1 == count or now - last >= 2:
                progress(i + 1)
                last = now
    need(proc.returncode == 0, 'FFmpeg failed')
    tmp.rename(args.out)


if __name__ == '__main__':
    main()
