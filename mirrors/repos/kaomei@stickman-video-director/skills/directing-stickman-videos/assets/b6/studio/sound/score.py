import sys, subprocess as sp, json
from pathlib import Path
name=sys.argv[1]
if name not in ('rock','beam'):raise SystemExit('Choose rock or beam')
p=Path('sound')/name
rock=name=='rock';duration=22 if rock else 21
import numpy as np
from numpy import sin,cos,pi,exp,sqrt
from scipy import signal as sig,ndimage
from scipy.io.wavfile import read,write
from pathlib import Path
S=48000; D=duration; N=S*D
R=np.random.default_rng(60603);rand=R.uniform
bed=np.zeros((N,2));fx=bed.copy();room=bed.copy()
def T(length):return np.arange(round(length*S))/S
def f0(note):return 440*2**((note-69)/12)
def loc(x,k=.0006):return (1-exp(-x/k))
def noise(t,lo,hi):
 x=sig.sosfilt(sig.butter(2,(lo,hi),fs=S,btype='band',output='sos'),R.normal(size=len(t)))
 return x/(1.e-6+x.std())
def add(bus,t,y,g,pan=0,bias=.006):
 y=np.asarray(y,dtype=float)
 i=int(t*S);n=min(len(y),N-i);m=min(int(S*bias),n)
 if n<=0:return
 a=y[:n].copy()
 if m:a[-m:]*=np.linspace(1,0,m)
 if i<0:a=a[-i:];i=0
 bus[i:i+len(a)]+=g*a[:,None]*np.sqrt([1-pan,1+pan])[None,:]
def resonator(v,f,q):return sig.lfilter(*sig.iirpeak(f,q,fs=S),v)
def string(tm,note,g=.04,pan=0,bass=False,dec=.153):
 hz=f0(note)*rand(.997,1.003)
 t=T(dec*5+.06)
 x=hz*t+.023*(1-exp(-t/.015))
 y=0
 for i in range(1,round(min(25,12000/hz))):
  harmonic=sin(i*pi*.236)/i**1.16
  if bass and i>1:harmonic*=1.8
  y+=harmonic*exp(-t*(1+i*.276)/dec)*sin(2*pi*x*i*sqrt(1+i*i*.000059)+rand(-.32,.32))
 y*=loc(t,.0025)
 bow=noise(t,600,3800)*exp(-t/.01)*.048*loc(t)
 y+=bow+.10*noise(t,120,420)*exp(-t/.038)*loc(t)
 add(bed,tm,y,g,pan)
def reed(tm,note,g=.015,pan=.24,length=.212):
 hz=f0(note); t=T(length+.18)
 x=(t*hz+.065*exp(-t/.026)+.026*sin(2*pi*5.7*t)*loc(t,.16))*2*pi
 y=(sin(x)+.063*sin(2*x)+.36*sin(3*x+.118)+.11*sin(5*x)+.06*sin(7*x)+.026*noise(t,740,3700))
 env=loc(t,.018)*(.65+.5*exp(-t/.06))*exp(-np.maximum(0,t-length)/.04)
 add(bed,tm,env*y,g,pan)
def bar(tm,note,g=.018,pan=0,celeste=False):
 t=T(1.6); f=f0(note)
 y=sum(v*exp(-t/d)*sin(2*pi*f*r*t) for r,d,v in [(1,.34 if celeste else .155,1),(2.03,.079,.19),(3.97,.094,.30),(5.16,.068,.066),(9.21,.028,.105)])
 add(bed,tm,(y+.082*noise(t,500,3100)*exp(-t/.009))*loc(t,.0016),g,pan)
def hit(tm,g,hi=False):
 t=T(.24)
 if hi:
  y=(.41*sin(2*pi*t*188)*exp(-t/.035)+.27*noise(t,880,4440)*exp(-t/.038)+.25*sin(2*pi*t*459)*exp(-t/.012))
 else:
  y=sin(2*pi*(58*t+1.61*loc(t,.017)))*exp(-t/.065)+noise(t,260,850)*.17*exp(-t/.021)
 add(bed,tm,y*loc(t),g,-.10 if hi else 0)
def brush(tm,g):
 t=T(.11);a=noise(t,5900,12400)*exp(-t/.018)*loc(t,.003)
 add(bed,tm,a,g,.35)
def fly(tm,dur,lev,pan=0,bright=1):
 t=T(dur);u=t/dur
 a=sin(pi*u)**2
 y=loc(t)*a**1.5*(noise(t,66*bright,255*bright)*.76+noise(t,290*bright,1020*bright)*.34*(1-u)+noise(t,1150*bright,3610*bright)*.142*u)
 y+=sin(2*pi*(166*bright*t-65*bright*u*t))*a*.34
 add(fx,tm-dur/2,y,lev,pan)
def ping(tm,f,g,pan=0,d=.38):
 t=T(1.46)
 a=sum(amp*sin(2*pi*(t*f*rat))*exp(-t/(d*k)) for rat,k,amp in [(1,1,1),(1.004,.7,.412),(2.36,.36,.35),(3.31,.166,.135)])
 add(fx,tm,a*loc(t,.001),g,pan)
def snap(tm,f,g,pan=0,metal=True):
 t=T(.168)
 y=sin(2*pi*(t*f+.1*loc(t,.002)))*exp(-t/.012)+.82*sin(2*pi*f*t*1.47)*exp(-t/.019)
 y+=noise(t,1200,9950 if metal else 3600)*exp(-t/.0057)*1.11
 if metal:y+=sin(2*pi*f*3.46*t)*exp(-t/.026)*.43
 else:y+=.91*sin(t*2*pi*.48*f)*exp(-t/.022)
 add(fx,tm,y*loc(t,.00025),g,pan)
def clop(t,g=.07,p=.28):
 for d,f,a in [(0,479,1),(.022,341,.92),(.058,610,.42)]:snap(t+d,f*rand(.96,1.05),g*a,p,False)
def rub(tm,dur,lev,pan=0,paper=False):
 t=T(dur);u=t/dur
 r=noise(t,1170,8400 if paper else 4100)*.23+noise(t,310,1420)*.32+noise(t,90,475)*.4
 r*=sin(pi*u)**.75*(.4+.6*abs(noise(t,10,84 if paper else 25)))
 add(fx,tm,r,lev,pan)
clock=json.loads((p/'Andrew.json').read_text(encoding='utf-8'))
script=(p/'lines.txt').read_text(encoding='utf-8').split()
assert len(script)==len(clock)
for (word,a,b),w in zip(clock,script):assert word.lower()==w.lower().strip('.,')
starts=([0, 3, 5, 8, 10, 13, 15, 18, 22, 25, 29, 33, 36, 38, 41, 45, 47, 50, 53, 55, 60, 65] if rock else [0, 3, 6, 10, 14, 19, 21, 24, 26, 29, 33, 36, 40, 43, 47, 49, 52, 56, 58, 60])
caps=[];srt=''
def fmt(i):
 ms=round(i*1000/30)
 return f'00:00:{ms//1000:02d},{ms%1000:03d}'
for j,k in enumerate(starts):
 m=starts[j+1] if j+1<len(starts) else len(clock)
 a=round(clock[k][1]*30);b=min(round((clock[m-1][2]+.136)*30),round(clock[m][1]*30) if m<len(clock) else D*30)
 text=' '.join(script[k:m])
 y=.703125
 caps.append([a,b,text,y]);srt+=f'{j+1}\n{fmt(a)} --> {fmt(b)}\n{text}\n\n'
(p/'cues.json').write_text(json.dumps(caps,indent=1))
(p/'english.srt').write_text(srt,encoding='utf-8')
v=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(p/'Andrew.mp3'),'-af','apad','-ar','48000','-t',str(D),'-ac','1','-f','f32le','-']),np.float32)
assert len(v)==N
if rock:
 for i,root in enumerate([38,43,38,45,43,38,40,45,43,38,43,45,38]):
  a=i*1.56+.04
  third=3 if root==40 else 4
  for j,n in enumerate([0,12,7,19,7,12,third,19]):
   ts=a+.195*j
   if 2.41<ts<3.02 or 9.94<ts<10.84 or ts>18.54:continue
   if j%2==0:
    string(ts,root+n,.093 if j%4==0 else .053,-.15,True,.207)
    hit(ts,.047)
   else:
    brush(ts,.008)
    for k in [0,third,7]:string(ts+.008*k,root+12+k,.026,rand(-.6,.6))
   if j in [0,5,6] and i%2==0:reed(ts,root+24+[7,third,0][[0,5,6].index(j)],.013,.3,length=.136)
   if j in [0,2,5]:bar(ts,root+24+n,.018,-.27)
 for ts in [1.85,4.26,6.24,11.52,14.32,16.59,19.96,21.02]:fly(ts,.723,.039)
 rub(.53,1.32,.043)
 for ts in [1.03,1.29,1.48,2.36]:snap(ts,229,.038,-.3,False)
 rub(5.7,1.04,.04);snap(6.61,320,.082,-.45,False);snap(8.48,297,.089,0,False)
 for ts in [9.84,10.04,13.05]:snap(ts,380,.068,0,False)
 for ts in [11.25,11.47,11.65,11.81,12,12.25,12.54]:clop(ts,.045,-.36+.56*(ts-11.25))
 rub(14.1,2.05,.069,-.24);rub(16.24,1.4,.034)
 for ts,nt in [(17.08,72),(17.35,74),(17.6,78),(18.58,91),(18.72,94),(19.55,76),(19.68,72),(19.81,69),(19.94,66),(20.08,62)]:
  bar(ts,nt,.033,-.23,True)
 for j,n in enumerate([38,54,57,62,69]):string(20.77+j*.045,n,.068,-.28+j*.101,True,.289)
 reed(20.68,50,.034,.12,.37)
else:
 for i,root in enumerate([38,34,41,36,38,34,41,36,38,33,38]):
  for j,n in enumerate([0,7,12,15 if root==38 else 16,19,24]):
   a=.075+1.9*i+.315*j
   if 3.42<a<4.21 or 17.75<a<18.98:continue
   string(a,root+n,.063 if j==0 else .034,-.39+.15*j,j==0,.377)
   if j in [1,3,5]:bar(a,root+n+12,.022,-.54+.214*j,True)
   if j==0:hit(a,.046)
 t=T(D)
 add(fx,0,noise(t,90,900)*(.58+.39*sin(2*pi*t/3.8))*.015+.002*noise(t,500,4400),1)
 for tm in [1.89,2.55,6.86,8.92,10.23,12.39,13.11,15.94,17.36]:fly(tm,.59,.048,0,1.55)
 for tm in [2.0,2.64,12.20,12.84,14.24,14.88]:
  ping(tm,880,.025,-.3);ping(tm+.032,1320,.022,.37)
 for tm in [3.43,3.81]:snap(tm,860,.055,.12,False)
 for tm in np.arange(6.83,8.64,.113):snap(tm,360,.023,rand(-.25,.25))
 for tm in [18.21,19.42]:
  t=T(.87);add(fx,tm,(sin(2*pi*(105*t+7*t*t+.32*sin(132*t)))+.42*noise(t,110,430))*sin(pi*t/.87)**2,.044,.14)
 bar(19.82,74,.032,0,True)
def reverb(stereo,d,wet):
 y=stereo.copy()
 for k in range(2):
  t=T(d)
  ir=R.normal(size=len(t))*exp(-t*7./d)*loc(t,.026)
  ir[t<.025]=0
  ir=sig.sosfilt(sig.butter(2,(180,4800),fs=S,btype='band',output='sos'),ir)
  ir/=np.linalg.norm(ir)
  for dt,g in [(.027,.33),(.063,.28),(.077,.195)]:ir[int(S*(dt+.003*k))]+=g
  y[:,k]+=sig.fftconvolve(.66*stereo[:,k]+.34*stereo[:,1-k],ir)[:N]*wet
 return y
v=sig.sosfilt(sig.butter(2,68,fs=S,btype='highpass',output='sos'),v.astype(float))
v+=.23*sig.sosfilt(sig.butter(2,2700,fs=S,btype='highpass',output='sos'),v)
env=np.sqrt(np.maximum(1e-10,ndimage.uniform_filter1d(v*v,3600)))
v*=np.minimum(1.55,1.13*(.136/np.maximum(.001,env))**.41)
v=np.tanh(v*1.36)/1.22
vo=reverb(np.stack([v,v],axis=-1),.336,.037)
duck=ndimage.uniform_filter1d(np.minimum(1,env/.043),9700).reshape(-1,1)
music=reverb(bed,.92,.247)*(1-.242*duck)
foley=reverb(fx,.456,.15)*(1-.115*duck)
x=vo*1.32+music*1.135+foley*1.1
x[-12711:]*=np.linspace(1,0,12711)[:,None]
x=.872*np.tanh(x/.954)
write(str(p/"mix.wav"),S,(x*32767).astype(np.int16))
