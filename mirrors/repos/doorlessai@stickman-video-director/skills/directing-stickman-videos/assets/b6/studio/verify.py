"""Portable test. No external assets, existing shots or video files are needed."""
from pathlib import Path
import os, sys, subprocess as sp, wave, json, shutil, platform, argparse
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parent
TESTS={
 'rock':(22,[.4,1.10,1.5667,2.33333,7.3,12.3,14.75,18.8]),
 'beam':(21,[.26667,2.0,10.43333,11.26667,18.56667,19.1,19.66667,20.667]),
 'zip':(33,[.13333,1.06667,2.06667,6.8,11.5333,17.66667,31.8,32.83333])
}
def require(ok,detail):
    if not ok:
        raise RuntimeError(detail)
# This is an offline record of the local rendering test. Never upload paths or logs.
def step(name):
    progress['stage']=name
    record()
def record():
    tmp=report.with_suffix('.tmp')
    tmp.write_text(json.dumps(progress,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    tmp.replace(report)
def test(name,seconds,times,path,width):
    step(name+' script, audio and captions')
    times=[round(t*30)/30 for t in times]
    src=ROOT/'sound'/name
    with wave.open(str(src/'mix.wav')) as audio:
        require(audio.getnframes()==seconds*audio.getframerate() and audio.getnchannels()==2, name+' audio')
    cues=json.loads((src/'cues.json').read_text(encoding='utf8'))
    words=(src/'lines.txt').read_text(encoding='utf8').split()
    require(' '.join(c[2] for c in cues).split()==words, name+' script')
    end=0
    for a,b,text,y in cues:
        require(end<=a<b<=seconds*30 and 0<y<1, name+' caption '+text)
        end=b
    cmd=[sys.executable,'director.py',name,'--width',str(width),'--check','--stills',*map(str,times),'--out',str(path)]
    env=dict(os.environ,PYTHONIOENCODING='utf-8')
    step(name+" render")
    p=sp.run(cmd,cwd=ROOT,env=env,stdout=sp.PIPE,stderr=sp.STDOUT,encoding='utf-8',errors='replace')
    (path/(name+'.txt')).write_text(p.stdout,encoding='utf-8')
    print(p.stdout,flush=True)
    for line in p.stdout.splitlines():
        if line.startswith('DEVICE '):
            progress['gpu']=json.loads(line[7:])
            record()
    p.check_returncode()
    step(name+' reference frames')
    hashes=[l.split()[-1] for l in p.stdout.splitlines() if l.startswith('repeat ')]
    require(len(set(hashes))==len(hashes)==len(times),name+' repeated or missing shot')
    with Image.open(path/(name+'.jpg')) as sheet:
        require(sheet.size==(width*4,(width*16//9)*2),name+' sheet size')
        with Image.open(ROOT/'reference'/(name+'.jpg')) as ref:
            def tiles(img):
                img=img.convert('RGB').resize((216,192),Image.Resampling.BOX)
                return np.asarray(img,dtype=np.float32).reshape(2,96,4,54,3)
            mae=np.abs(tiles(sheet)-tiles(ref)).mean(axis=(1,3,4)).flatten()
            print('Mean RGB error / 255 against delivered shots:',mae.round(2),flush=True)
            (path/(name+'-error.json')).write_text(json.dumps(dict(zip(times,mae.tolist())),indent=2))
            require(mae.max()<=24, name+' large difference from sample. Compare check-results and reference.')
    progress['stories'][name]={'repeat_frames':len(times),'max_mean_error_rgb_255':round(float(mae.max()),3),'captions':len(cues)}
    record()
    print('PASS',name,len(times),'shots,',len(cues),'captions',flush=True)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('story',nargs='?',choices=TESTS)
    parser.add_argument('--hd', action='store_true', help='Check stills at production resolution and sampling.')
    args=parser.parse_args()
    global report,progress
    directory=Path(os.environ.get('B6_CHECK_DIR',ROOT))/('check-hd' if args.hd else 'check-results')
    directory.mkdir(exist_ok=True)
    report=directory/'device-test.json'
    progress=dict(system=platform.system(),arch=platform.machine(),python=platform.python_version(),resolution='1080x1920' if args.hd else '270x480',stories={},mp4_codec=False,passed=False)
    step('find ffmpeg and check encoders')
    print(platform.platform(),platform.machine(),platform.python_version(),flush=True)
    require(shutil.which('ffmpeg'),'Install FFmpeg and add it to PATH.')
    flags=sp.check_output(['ffmpeg','-hide_banner','-encoders'],stderr=sp.STDOUT)
    require(b' libx264 ' in flags and b' aac ' in flags,'FFmpeg needs libx264 and AAC.')
    path=Path(os.environ.get('B6_CHECK_DIR',ROOT))/('check-hd' if args.hd else 'check-results')
    path.mkdir(exist_ok=True)
    for name in ([args.story] if args.story else TESTS):
        test(name,*TESTS[name],path,1080 if args.hd else 270)
    # Exercise the actual MP4 encoders and decoder before a long render.
    step('encode MP4')
    tmp=path/'codec-test.mp4'
    sp.check_call(['ffmpeg','-y','-v','error','-loop','1','-framerate','30','-i',str(path/((args.story or 'rock')+'.jpg')),'-i',str(ROOT/'sound'/(args.story or 'rock')/'mix.wav'),'-t','0.3','-vf','crop=1080:1920:0:0' if args.hd else 'null','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',str(tmp)])
    step('decode MP4')
    sp.check_call(['ffmpeg','-v','error','-xerror','-i',str(tmp),'-f','null','-'])
    tmp.unlink()
    progress.update(mp4_codec=True,passed=True)
    step('done')
    print('PASS MP4 video + audio',flush=True)
if __name__=='__main__':main()
