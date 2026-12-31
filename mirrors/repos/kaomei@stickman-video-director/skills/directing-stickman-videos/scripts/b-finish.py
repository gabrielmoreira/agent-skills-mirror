"""Finish an authored story with timed speech, visible subtitles and procedural effects."""
import sys,subprocess as sp, json, hashlib, time, math
from pathlib import Path as P
import numpy as np
from scipy.signal import butter,sosfilt
root=P(__file__).resolve().parent
R=48000
def load(p,ch=2,speed=1):
 cmd=['ffmpeg','-nostdin','-v','error','-xerror','-i',str(p),'-vn','-sn']
 if speed!=1:cmd+=['-af','atempo=%.6f'%speed]
 return np.frombuffer(sp.check_output(cmd+['-ac',str(ch),'-ar',str(R),'-f','f32le','-']),'<f4').reshape(-1,ch)
def cut(p,speed=1):
 a=load(p,1,speed)[:,0]
 i=np.where(abs(a)>.002)[0]
 return a[max(0,i[0]-576):i[-1]+1440]
def foley(kind,rng):
 length={'rain':22,'splash':.47,'whoosh':.5,'horn':.85,'click':.075,'paper':.24,'step':.16,'thud':.27}.get(kind,.44)
 t=np.arange(round(length*R))/R;u=t/length
 def tone(f):return np.sin(2*np.pi*t*f)
 def noise(lo,hi):return sosfilt(butter(2,[lo,hi],fs=R, btype='bandpass',output='sos'),rng.standard_normal(len(t)))
 if kind=='rain':x=(noise(430,6200)+noise(1200,8400)*.42)*np.clip(6*np.minimum(u,1-u),0,1);gain=.029
 elif kind=='horn':x=(sum((1/n)*tone(275*n*(1+.023*np.sin(31*t)*np.exp(-16*t))) for n in range(1,9))+.48*tone(277))*np.interp(u,[0,.03,.14,.44,.6,1],[0,1,.69,.87,.18,0]);gain=.26
 elif kind=='whoosh':x=noise(170,1800)*np.sin(np.pi*u)**3;gain=.11
 elif kind=='paper':x=noise(1800,8500)*np.sin(np.pi*u)**.7*(.5+.36*np.sin(t*89));gain=.1
 elif kind=='splash':x=(noise(180,6300)+np.sin(2*np.pi*t*(330+950*t))*.18)*np.exp(-4*u);gain=.15
 elif kind in ('thud','step','click'):x=(tone((160 if kind!='click' else 1460)*np.exp(-.6*u))+.8*noise(120,2600))*np.exp(-7*u);gain=.19
 elif kind=='pop':x=tone(274+t*2200)*np.exp(-14*u);gain=.117
 elif kind in ('bell','coin','ding'):
  f={'bell':940,'coin':1732,'ding':1260}[kind];x=(tone(f)+.46*tone(f*2.43)+.16*tone(f*3.97))*np.exp(-5*u);gain=.108
 else:raise ValueError(kind)
 return x*gain/max(abs(x))*np.minimum(1,650*t)*np.minimum(1,90*(length-t))
def mark(t):
 t=round(t*1000);return '%02d:%02d:%02d,%03d'%(t//3600000,t//60000%60,t//1000%60,t%1000)
from PIL import Image, ImageDraw, ImageFont
import tempfile,argparse

def finish(p):
 start=time.monotonic()
 read=lambda name:json.loads((p/(name+'.json')).read_text())
 req=read('request');cues=read('cues');fx=read('effects');b=req['style'];tall=req['ratio']=='9:16'
 n=round(req['seconds']*R)
 if (p/'final.mp4').exists():raise FileExistsError('Keep the current final. Choose a new output folder.')
 if ' '.join(' '.join(c['text'] for c in cues).split())!=' '.join(req['story'].split()):raise ValueError('Transcript differs from approved script.')
 w,h=(1080,1920) if tall else (1920,1080)
 name,size,col,stroke,sw={'B11':('Poppins-Bold',57,'#fff5df','#1b1116',5),'B13':('ArchivoBlack',53,'#fff8e2','#1a1721',5),'B14':('ComicNeue-Bold',68,'#221a27','#fff3f3',6),'B15':('ComicNeue-Bold',68,'#fffae9','#382315',5)}[b]
 fontpath=root.parent/'assets'/'fonts'/(name+'.ttf')
 mix=np.zeros((n,2));rng=np.random.default_rng(82)
 for sec,kind,pan,gain in fx:
  if not (0<=sec<n/R and -1<=pan<=1 and 0<=gain<=2):raise ValueError('Check effect timing and gain')
  x=foley(kind,rng);a=round(sec*R);z=min(n,a+len(x))
  mix[a:z]+=x[:z-a,None]*np.sqrt([1-pan,1+pan])*gain*.76
 voice=req.get('voice','Daniel' if b in ['B13','B14'] else 'Samantha')
 srt=[];review=[];filters=[];inputs=[]
 with tempfile.TemporaryDirectory(dir=p) as tmp:
  for i,c in enumerate(cues):
   text=c['text'];ts=c['start'];end=c['end'];rate=str(c.get('rate',176))
   assert 0<=ts<end<=req['seconds'] and (not i or ts>=cues[i-1]['end'])
   key=hashlib.sha256((text+voice+rate).encode()).hexdigest()[:10]
   src=p/'voice'/('%02d.wav'%i)
   if not src.exists():src=p/'voice'/('%02d-'%i+key+'.aiff')
   x=cut(src);speed=max(1.,len(x)/((end-ts)*R))
   if speed>1.16:raise ValueError('Revise narration timing near '+text)
   if speed>1:x=cut(src,speed*1.015)
   x=sosfilt(butter(2,76,btype='highpass',fs=R,output='sos'),x)
   x*=.128/np.sqrt(np.mean(x*x));x[:380]*=np.linspace(0,1,380);x[-440:]*=np.linspace(1,0,440)
   a=round(ts*R);z=a+len(x)
   if z>n or z/R>end+.03 or (i and a<review[-1]['stop_sample']):raise ValueError('Recording overrun near '+text)
   mix[a:z]+=(.92*np.tanh(x/.92))[:,None]
   st=min(end,max(ts+1,z/R+.16))
   lines=c.get('lines',[text]) if tall else c.get('wideLines',[text])
   if len(lines)>2 or ' '.join(lines)!=text:raise ValueError('Check phrase breaks '+text)
   sub='\n'.join(lines)
   srt.append(f'{i+1}\n{mark(ts)} --> {mark(st)}\n{sub}\n\n')
   sz=size+(3 if tall else 0)
   while True:
    font=ImageFont.truetype(str(fontpath),sz)
    if max(font.getlength(l) for l in lines)<=w*(.83 if tall else .9)-sw*2:break
    sz-=1
    if sz<44:raise ValueError('Choose a semantic line break for '+text)
   height=(sz+19)*len(lines)+14
   im=Image.new('RGBA',(w,height));dr=ImageDraw.Draw(im)
   for j,l in enumerate(lines):
    dr.text((w/2,7+(sz+19)*(j+.5)),l,font=font,anchor='mm',fill=col,stroke_width=sw,stroke_fill=stroke)
   dest=P(tmp)/('%02d.png'%i);im.save(dest)
   inputs+=['-i',str(dest)]
   bottom=round(h*(.139 if tall else .063))
   filters.append("[%s][%d:v]overlay=0:H-h-%d:enable='gte(t,%.5f)*lt(t,%.5f)'[c%d]"%('0:v' if i==0 else 'c%d'%(i-1),i+2,bottom,ts,st,i))
   review.append(dict(text=text,start=ts,voice=src.name,stop_sample=z,stop=z/R,caption_end=st,lines=lines,fontSize=sz,speed=speed))
  (p/'final.srt').write_text(''.join(srt));(p/'speech.json').write_text(json.dumps(review,indent=2))
  mix[-720:]*=np.linspace(1,0,720)[:,None]
  audio=mix.astype('<f4').tobytes()
  raw=['-f','f32le','-ar','48000','-ac','2','-i','pipe:0']
  proc=sp.run(['ffmpeg','-nostdin','-hide_banner']+raw+['-af','loudnorm=I=-16:TP=-2:LRA=9:print_format=json','-f','null','-'],input=audio,stderr=sp.PIPE,check=True)
  s=proc.stderr.decode();info=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
  norm='loudnorm=I=-16:TP=-2:LRA=9:measured_I={input_i}:measured_TP={input_tp}:measured_LRA={input_lra}:measured_thresh={input_thresh}:offset={target_offset}:linear=true,aresample=48000'.format(**info)
  cmd=['ffmpeg','-nostdin','-v','error','-xerror','-n','-filter_complex_threads','2','-i',str(p/'picture.mp4')]+raw+inputs+['-filter_complex',';'.join(filters),'-map','[c%d]'%(len(cues)-1),'-map','1:a','-af',norm,'-c:v','libx264','-preset','veryfast','-threads','4','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-t',str(req['seconds']),'-movflags','+faststart',str(P(tmp)/'final.mp4')]
  sp.run(cmd,input=audio,check=True)
  (P(tmp)/'final.mp4').rename(p/'final.mp4')
 (p/'finish-time.json').write_text(json.dumps(dict(seconds=time.monotonic()-start,source=info),indent=2))
 print(b,p.name,len(review),'subtitles',len(fx),'effects',round(time.monotonic()-start,2),flush=True)
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--project',type=P,required=True)
 finish(ap.parse_args().project.resolve())
