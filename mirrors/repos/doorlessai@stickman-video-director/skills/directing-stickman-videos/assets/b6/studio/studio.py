"""B6 authoring runner. Project files are data. No project Python or shell hooks."""
import argparse, ctypes as ct, json, math, os, sys, wave, subprocess
from pathlib import Path

cwd = Path.cwd()
from director import Screen, Image, ImageFont, ImageDraw, target, library, w, ROOT

SETS = ['sky','garden','sea','street']
CAST = ['fay','kit','bruno','edd','ivy']
FACES = 'caught doubt dry flat gasp grin idea laugh proud sly smile strain teeth tip wink'.split()
SHAPES = 'box ball cylinder line house lighthouse curve stone triangle'.split()
MATERIALS = 'mat ink cel gold steel wood paper web glass leaf thread glow face'.split()
CAMS = dict(aim=[0,0,1],distance=6,azimuth=0,elevation=.1,span=3,blur=.014,light=1,roll=0,focus=0,shadow=12)
POSE = dict(at=[0,0,0],size=1,lean=0,bend=0,stride=0,left=[0,0,0],right=[0,0,0],tilt=0,phase=0,side=1,blink=0,look=0,gaze=0)
PROP = dict(at=[0,0,0],size=[.1,.1,.1],end=[0,0,0],yaw=0,tilt=0,via=[0,0,0])
def need(ok, why):
    if not ok: raise ValueError(why)

def value(x,t,tracks,seen=()):
    if isinstance(x,str) and x.startswith('@'):
        k=x[1:]
        need(k in tracks and k not in seen, 'Unknown or circular track '+k)
        return value(tracks[k],t,tracks,seen+(k,))
    if isinstance(x,list): return [value(y,t,tracks,seen) for y in x]
    if not isinstance(x,dict): return x
    if 'base' in x:
        need(set(x)=={'base','offset'},'Use base and offset')
        a,b=(value(x[k],t,tracks,seen) for k in ('base','offset'))
        need(len(a)==len(b)==3,'Offset needs a 3D vector')
        return [i+j for i,j in zip(a,b)]
    need(set(x)<={'keys','ease'} and x.get('keys'),'Expected keys')
    keys=x['keys']
    mode=x.get('ease','smooth')
    need(mode in ('smooth','linear','hold','in','out'),'Unknown easing')
    need(all(len(row)==2 and math.isfinite(row[0]) and (i==0 or keys[i-1][0]<row[0]) for i,row in enumerate(keys)),'Key times must increase')
    if t<=keys[0][0]: return keys[0][1]
    for (a,u),(b,v) in zip(keys,keys[1:]):
        if t>=b: continue
        if mode=='hold':return u
        r=(t-a)/(b-a)
        r={'linear':r,'smooth':r*r*(3-2*r),'in':r*r,'out':1-(1-r)**2}[mode]
        if isinstance(u,list):
            need(len(u)==len(v)==3,'Use XYZ triples')
            return [m+(n-m)*r for m,n in zip(u,v)]
        return u+(v-u)*r
    return keys[-1][1]

def fields(item,defaults,t,tracks,extra=()):
    bad=set(item)-set(defaults)-set(extra)
    need(not bad,'Unknown field '+str(bad))
    vals=[]
    for key,d in defaults.items():
        x=value(item.get(key,d),t,tracks)
        if isinstance(d,list): need(isinstance(x,list) and len(x)==3,key+' requires [x,y,z]')
        else: x=[x]
        need(all(type(n) in (int,float) and math.isfinite(n) and abs(n)<10000 for n in x),'Invalid '+key)
        vals.extend(x)
    return vals

def buf(v): return (ct.c_float*len(v))(*v)

class Plan:
    def __init__(self,project,short):
        self.dir=project
        def read(name):return json.loads((project/name).read_text(encoding='utf8'))
        p=read('project.json')
        need(p['renderer']=='b6-studio-62' and p['ratio'] in ['16:9','9:16'],'Wrong engine or format')
        self.wide=p['ratio']=='16:9'
        self.width,self.height=(short*16//9,short) if self.wide else (short,short*16//9)
        self.doc=read('shots.json')
        self.shots=self.doc['shots']
        self.tracks=self.doc.get('tracks',{})
        self.n=round(p['duration']*30)
        need(0<self.n<=30*3600 and abs(self.n/30-p['duration'])<.0001,'Use a whole number of frames at 30 fps')
        need(self.shots and self.shots[0]['start']==0,'First shot must start at zero')
        prev=-1
        for s in self.shots:
            need(set(s)=={'start','beat','set','camera','objects'} and s['beat'].strip() and s['set'] in SETS,'Each shot needs start, beat, set, camera, objects')
            need(prev<s['start']<p['duration'] and s['start']*30-prev*30>=.9999,'Invalid cut time')
            prev=s['start']
            need(s['camera'] and s['objects'] and len(s['objects'])<=600,'Use a camera and 1..600 objects')
        with wave.open(str(project/'mix.wav')) as a:
            need(a.getnchannels() in [1,2] and abs(a.getnframes()/a.getframerate()-p['duration'])<=1/30,'Mixed PCM track must cover picture')
        self.cues=read('captions.json')
        self.cues=self.cues if isinstance(self.cues,list) else self.cues.get('captions',self.cues.get('items'))
        self.labels={}
        font=ImageFont.truetype(os.environ.get('B6_FONT','src/ArchivoBlack.ttf'),round(short*(.084 if self.wide else .0685)*3))
        for c in self.cues:
            text=c['text']
            y=c.get('y',.838 if self.wide else .705)
            need(.12<=y<=.86 and len(text.splitlines())==1,'Use single semantic lines in the safe area')
            stroke=round(.092*font.size)
            l,top,r,b=font.getbbox(text,stroke_width=stroke)
            need(r-l<self.width*2.8,'Rephrase at a natural pause: '+text)
            tile=Image.new('RGBA',(r-l+12,b-top+12))
            ImageDraw.Draw(tile).text((6-l,6-top),text,font=font,fill='white',stroke_width=stroke,stroke_fill='#171319')
            tile=tile.resize((round(tile.width/3),round(tile.height/3)),Image.Resampling.LANCZOS)
            a,b=(round(c[k]*30) for k in ['start','end'])
            need(0<=a<b<=self.n,'Cue outside frames')
            for i in range(a,b):
                need(i not in self.labels,'Overlapping cues')
                self.labels[i]=(tile,((self.width-tile.width)//2,round(self.height*y-tile.height/2)))

    def frame(self,lib,t):
        s=next(q for q in reversed(self.shots) if q['start']<=t)
        tracks=self.tracks
        v=fields(s['camera'],CAMS,t,tracks)
        need(v[3]>.05 and abs(v[5])<1.54 and v[6]>.05 and v[11]>.1 and 0<=v[7]<=.2,'Invalid camera')
        if lib:lib.startShot(ct.c_float(t),SETS.index(s['set']),ct.c_float(self.width/self.height),buf(v))
        count=0
        for o in s['objects']:
            if t<o.get('from',0) or t>=o.get('until',math.inf):continue
            count+=1
            if 'actor' in o:
                role=CAST.index(o['actor'])
                face=value(o['face'],t,tracks)
                need(face in FACES,'Unsupported expression '+str(face))
                v=fields(o,POSE,t,tracks,('actor','face','from','until'))
                need(v[3]>.005 and abs(v[17])<=1 and abs(v[18])<=1 and 0<=v[16]<=1,'Invalid actor')
                if lib:lib.castShot(role,face.encode('ascii'),buf(v))
            else:
                shape=SHAPES.index(o['shape'])
                m=MATERIALS.index(o.get('material','cel'))
                col=o.get('color','#ff6035')
                need(len(col)==7 and col[0]=='#','Use #RRGGBB')
                color=int(col[1:],16)
                v=fields(o,PROP,t,tracks,('shape','color','material','from','until'))
                need(min(v[3:6])>0 and (shape not in (2,3,6,8) or math.dist(v[:3],v[6:9])>.00001),'Degenerate prop')
                if lib:lib.shapeShot(shape,color,m,buf(v))
        need(count,'Empty frame at '+str(t))
        if lib:return lib.finishShot()

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('cmd',choices=['doctor','preflight','preview','render','probe'])
    ap.add_argument('project',nargs='?')
    ap.add_argument('--out')
    ap.add_argument('--times')
    args=ap.parse_args()
    need(target().exists(),'Build native library first with build.py on a supported compiler')
    if args.cmd=='doctor':
        lib=library()
        for entry in ['castShot','shapeShot','startShot','finishShot']:getattr(lib,entry)
        dev=w.gpu.request_adapter_sync(power_preference='high-performance')
        print(json.dumps(dict(python=sys.version.split()[0],backend=dev.info['backend_type'],device=dev.info['device'],library=target().name)))
        return
    p=Plan(Path(args.project),1080 if args.cmd=='render' else 540)
    for i in range(p.n):p.frame(None,i/30)
    if args.cmd=='preflight':
        print(json.dumps(dict(frames=p.n,shots=len(p.shots),captions=len(p.cues))))
        return
    screen=Screen('rock',p.width,2 if args.cmd=='render' else 1,p)
    def frame(i):
        raw=screen.render(i/30)
        im=Image.frombuffer('RGBA',(p.width,p.height),raw,'raw','RGBA',0,1)
        if i in p.labels: im.alpha_composite(*p.labels[i])
        return im
    if args.cmd=='probe':
        for ts in args.times.split(','):
            i=round(float(ts)*30)
            need(0<=i<p.n,'Probe outside film')
            frame(i).save(Path(args.out)/f'frame-{i:05}.png')
        return
    dest=Path(args.out)
    tmp=dest.with_suffix('.part.mp4')
    cmd=[os.environ.get('FFMPEG','ffmpeg'),'-v','error','-nostdin','-n','-f','rawvideo','-pix_fmt','rgba','-s',f'{p.width}x{p.height}','-r','30','-i','pipe:0','-i',str(p.dir/'mix.wav'),'-vf','scale=out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-crf','15','-preset','fast','-c:a','aac','-b:a','224k','-movflags','+faststart',str(tmp)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for i in range(p.n): proc.stdin.write(frame(i).tobytes())
    need(proc.returncode==0,'FFmpeg failed')
    tmp.rename(dest)

if __name__=='__main__':main()
