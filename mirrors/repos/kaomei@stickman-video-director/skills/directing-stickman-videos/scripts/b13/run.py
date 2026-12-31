"""Run trusted project-authored B13 scene code. No filesystem writes in the skill."""
from pathlib import Path
import argparse, json, os, subprocess as sp, time

def run():
    parser=argparse.ArgumentParser()
    parser.add_argument('--project',type=Path,required=True)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--proof',action='store_true',help='Sample a JPEG contact sheet')
    args=parser.parse_args()
    d=args.project.resolve(strict=True)
    out=args.output.resolve()
    req=json.loads((d/'request.json').read_text(encoding='utf-8'))
    sec=req.get('seconds')
    if not (req.get('style')=='B13' and req.get('ratio') in ('16:9','9:16') and type(sec) in (int,float) and 0<sec<=3600 and sec*30==int(sec*30) and isinstance(req.get('story'),str) and req['story'].strip()):
        parser.error('Set B13, 16:9 or 9:16, seconds on a 30 fps boundary, and a nonempty story.')
    if not (d/'scene.cjs').is_file():parser.error('Write and review scene.cjs in the project first.')
    if out.suffix.lower()!=('.jpg' if args.proof else '.mp4') or out.exists():
        parser.error('Use a fresh .mp4 destination (.jpg for --proof).')
    start=time.monotonic()
    env={**os.environ,'RAYON_NUM_THREADS':'2'}
    cmd=['node',str(Path(__file__).with_name('render.cjs').resolve()),str(d),'proof' if args.proof else 'render',json.dumps({k:req[k] for k in ('ratio','seconds')})]
    if args.proof:
        page=sp.check_output(cmd,env=env)
        with out.open('xb') as f:f.write(page)
        return
    size='1920x1080' if req['ratio']=='16:9' else '1080x1920'
    encoder=['ffmpeg','-v','error','-nostdin','-n','-f','rawvideo','-pix_fmt','rgba','-s',size,'-r','30','-i','pipe:0','-an','-threads','2','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(out)]
    with sp.Popen(cmd,stdout=sp.PIPE,env=env) as renderer:
        try:sp.run(encoder,stdin=renderer.stdout,check=True)
        finally:renderer.stdout.close()
        if renderer.wait()!=0:raise RuntimeError('Incomplete scene. Do not use this output.')
    n=sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',str(out)]).strip()
    if int(n)!=int(sec*30):raise ValueError('Wrong frame count')
    print(json.dumps({'dimensions':size,'frames':int(n),'runtime':round(time.monotonic()-start,3)}))

if __name__=='__main__':run()
