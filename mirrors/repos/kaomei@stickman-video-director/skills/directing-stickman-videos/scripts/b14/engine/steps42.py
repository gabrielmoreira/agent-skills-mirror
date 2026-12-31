"""Footprints scheduled in world coordinates, in frames at 30 Hz.
Separate centre, ankles, compression and wrist exposures. The camera is downstream.
"""
from math import pi,sin,cos,hypot,sqrt
from bisect import bisect_right
from functools import lru_cache
from types import SimpleNamespace
def sat(x):return max(0,min(1,x))
def ease(x,a,b):
 v=sat((x-a)/(b-a));return v*v*(3-2*v)
def pulse(x,a,b,c,d):return ease(x,a,b)*(1-ease(x,c,d))
def key(t,*pairs):
 if t<=pairs[0][0]:return pairs[0][1]
 for (a,x),(b,y) in zip(pairs,pairs[1:]):
  if t<=b:return x+(y-x)*(t-a)/(b-a)
 return pairs[-1][1]
# Every list ends in two planted feet, except runs through the cut. Approach
# and take-off frames outside the edit supply the continuing stride.
charts={
 'front':((-17,-2,13,29,47,60),((-17,-22),(0,0),(13,16),(29,35),(47,57),(54,64),(61,67)),0),
 'back':((-15,-2,10,22,38,48),((-15,-24),(0,0),(12,19),(23,37),(38,58),(45,65),(49,67)),0),
 'rules':((-22,-10,7,16,27,36),((0,0),(7,4),(16,36),(27,73),(32,80),(37,82)),1),
 'land':((-17,-7,2,11,20,30,42,53),((-17,-68),(0,0),(11,46),(20,86),(30,124),(42,154),(49,162),(55,164)),1),
 'followcat':((-21,-10,1,12,21),((-16,-49),(0,0),(6,26),(12,49),(18,58)),0),
 'walkout':((-19,-8,3,13,23,33,42,52,60),((-19,-48),(0,0),(14,41),(34,103),(42,130),(52,164),(60,172)),0),
 'wait2h':((-15,-6,4,13,22),((-15,-77),(0,0),(4,22),(10,49),(13,59),(17,65),(22,67)),1),
 'wait2j':((-13,-5,3,10,17),((-13,-86),(0,0),(3,20),(7,43),(10,53),(14,58),(17,59)),1),
 'ramph':((-16,-7,3,14,22,28,34,40,46,52,58,64),None,1),
 'rampj':((-14,-6,2,12,21,29,35,41,46,51,56,61,66,71),None,1),
 'gorighth':((-13,-4,4,11,19,27,34,42,50,58,65,73),None,1),
 'gorightj':((-16,-8,0,7,14,21,28,35,42,49,56,63,70),None,1),
 'run2h':((-13,-6,1,7,13,19,25,31,37,43,49,55),None,1),
 'run2j':((-11,-5,0,5,11,16,21,27,32,37,43,48,54),None,1),
 'redcross':((-18,-8,0,10,20,30,39,49,58,68),None,1),
 'round':((-16,-8,0,7,14,22,30,38,46,54,62,70,78,86),None,1),
 'sprint':((-13,-6,1,9,17,25,32,39,46,53,60),None,1)
}
def name(k,r):
 if k in ('run3','truckin'):return 'ramp'+r
 if k in ('wait2','goright','run2'):return k+r
 return k
def pattern(k,r):
 m=name(k,r);return charts[m]
def shape(k,r,f):
 m=name(k,r);t=f
 if m=='front':return (363-key(t,*charts[m][1]),211,1.05)
 if m=='back':return (363-key(t,*charts[m][1]),211,1.05)
 if m=='land':return (454-key(t,*charts[m][1]),197,1.1)
 if m=='rules':return (265+key(t,*charts[m][1]),182,1.08)
 if m=='walkout':return (143+key(t,*charts[m][1]),203,1.04)
 if m=='followcat':return (48+key(t,*charts[m][1]),187,1.87)
 if m=='wait2h':return(70+key(t,*charts[m][1]),223,1.43)
 if m=='wait2j':return(7+key(t,*charts[m][1]),209,1.17)
 if m=='ramph' or m=='rampj':
  j=r=='j';x=(66 if j else 137)+(242/62 if j else 171/53)*t
  s=ease(x,175 if not j else 180,256)
  return x,(210 if j else 219)*(1-s)+171*s,(1.25 if j else 1.35)*(1-s)+.578*s
 if m=='round':
  a=t/72;z=1.48*(1/3.54)**max(-.09,a)
  return 202+z*(-90+139*a),101+79*z,z
 if m=='sprint':
  a=t/43;z=1.92*3.8**(min(1.14,a)-1)
  return 257+z*(34-76*a),101+79*z,z
 x,delta,n,y,z={'redcross':(-56,360,47,184,2.2),'gorighth':(52,485,53,210,1.4),'gorightj':(-42,436,53,187,1.14),'run2h':(59,500,41,221,1.37),'run2j':(-64,484,41,199,1.19)}[m]
 return x+t*delta/n,y,z
@lru_cache(None)
def marks(k,r):
 times,points,run=pattern(k,r)
 direction=-1 if k in ('front','back','land','sprint') else 1
 depth=k in ('round','sprint')
 ans=[]
 for i,t in enumerate(times):
  dt=times[min(len(times)-1,i+1)]-t
  catch=points and i>=len(times)-2
  dur=10000 if catch else dt*(.62 if depth or k in ("run3","truckin") else .665 if run else 1.049)
  # The support point lies beneath the passing hip, independent of the
  # current pose, camera transform and final deceleration.
  if catch:
   x,y,z=shape(k,r,points[-1][0]);x+=direction*z*((9 if k!='followcat' else 12) if i==len(times)-2 else (-8 if k!='followcat' else -13))
  else:
   x,y,z=shape(k,r,t+dt*(.14 if k=="sprint" else .48 if k=="round" else .324 if run else .51))
   if depth:x+=direction*z*(1 if i%2 else -1)*6.35
   if k=='rules' and i<=2:x+=(-6 if i%2 else 5)*z
  ans.append((t,t+dur,x,y))
 return ans
def shoe(k,r,f,j):
 cells=marks(k,r);i=max(j,bisect_right([v[0]for v in cells],f)-1)
 if i%2!=j:i-=1
 a,off,x,y=cells[i];run=pattern(k,r)[2]
 if f<=off or i+2>=len(cells):return x,y,0,0,True
 b,_,tx,ty=cells[i+2];v=(f-off)/(b-off)
 # The heel peels first, toe collects beneath the knee, then reaches.
 z=shape(k,r,f)[2]
 scale=min(1,.36+hypot(tx-x,ty-y)/z/68)
 if k in ('round','sprint'):scale=.67
 u=key(v,(0,0),(.14,.035),(.32,.18),(.52,.48),(.75,.79),(.91,.951),(1,1))
 arc=key(v,(0,0),(.13,.59),(.31,.94),(.41,1),(.62,.72),(.8,.37),(.94,.09),(1,0))
 ang=key(v,(0,0),(.12,.42),(.34,.64),(.59,.18),(.78,-.21),(.9,-.18),(1,0))
 if k in ('round','sprint'):ang*=.36
 rise=arc*(13.1 if run else 7.3)*scale
 if k in ('run3','truckin'):rise*=.82
 return x+(tx-x)*u,y+(ty-y)*u-z*rise,ang*scale,arc,False
def rhythm(k,r,f):
 ts,_,_=pattern(k,r);i=min(len(ts)-2,max(0,bisect_right(ts,f)-1))
 return i+sat((f-ts[i])/(ts[i+1]-ts[i]))
def sample(k,r,f):
 ts,points,run=pattern(k,r);d=-1 if k in ('front','back','land','sprint') else 1
 x,y,z=shape(k,r,f);depth=k in ('round','sprint');ramp=k in ('run3','truckin')
 feet=[shoe(k,r,f,i) for i in (0,1)]
 v=rhythm(k,r,f);u=v%1
 power=1-ease(f,ts[-2]-2,ts[-1]+3) if points else 1
 if k=='rules':power*=ease(f,2,10)
 if ramp:power*=ease(f,-1,6)
 # Compression on contact, push on the passing drawing, slight float.
 h=key(u,(0,-1.1),(.18,-3.4),(.34,-2.8),(.61,.41),(.84,1.3),(1,-1.1)) if run else key(u,(0,-.6),(.18,-1.65),(.46,.76),(.6,1.17),(.86,-.03),(1,-.6))
 h*=power*(.66 if depth or ramp else 1)
 if run and not depth:h-=1.65*power
 if k=='sprint':h-=1.3
 lean=(2.7 if not run else 7.6 if not depth else 5.3)*power
 bend=0;nod=0;recoil=0;gaze=(d*2.2,.28)
 if k in ('front','back'):
  gaze=(d*(2.45-.9*ease(f,ts[-1]-3,ts[-1]+2)),.3-2*ease(f,ts[-1]-13,ts[-1]-8))
  nod=-.105*ease(f,ts[-1]-9,ts[-1]-2)+.045*(1-ease(f,12,19))
  gaze=(gaze[0],gaze[1]+.85*(1-ease(f,8,14)))
  bend=1.9*pulse(f,ts[-2],ts[-2]+4,ts[-2]+5,ts[-1]+2)
 if k=='walkout':
  bend=10*pulse(f,5,21,30,43);lean+=.52*bend
 if k=='rules':
  lean+=-3*pulse(f,0,5,6,11)+3.6*pulse(f,26,31,34,42)
  bend=4.2*pulse(f,23,29,30,39);gaze=(2.45,1.7);nod=.14*ease(f,29,38)
 if k=='followcat':
  bend=24.5*ease(f,8,23)+2.4*pulse(f,17,22,23,29);lean=1.7+.39*bend;nod=.105*ease(f,5,18);gaze=(2.6,1.3)
 if k=='land':
  bend=5.6*pulse(f,38,44,45,52)+14.4*pulse(f,51,66,71,89)
  lean+=.4*bend-3.2*pulse(f,38,42,43,50)
  gaze=(-2.34+4.86*ease(f,60,64),1.25-1.69*ease(f,58,65))
  nod=.075*pulse(f,52,60,62,70)-.11*ease(f,64,71)
 if k=='wait2':
  c=ts[-2]
  bend=7.2*pulse(f,c-3,c+2,c+3,c+10)+1.7*pulse(f,c+7,c+10,c+12,c+17)
  lean+=key(f-c,(-4,0),(-1,-9),(1,-8),(5,3.2),(8,5.9),(14,-1.1),(19,0))
  nod=key(f-c,(-1,0),(2,-.1),(6,.12),(11,-.04),(18,0))
  recoil=key(f-c,(-1,0),(1,4),(5,8),(9,1),(14,-2),(21,0))
  gaze=(2.5,-.75) if r=='j' else (2.35-4.9*pulse(f,17,20,26,30),.18-.76*ease(f,29,32))
 if ramp:lean+=3.1*pulse(x,160,198,233,277);bend+=2.5*pulse(x,167,189,226,269)
 # Near side wrist follows the opposite knee, the brim settles after the chest.
 def swing(at):
  b=rhythm(k,r,at)
  return (-1)**int(b)*key(b%1,(0,1),(.17,.96),(.48,.12),(.73,-.68),(.91,-.98),(1,-1))
 arm=swing(f-1.25)*power;trail=swing(f-2.45)*power
 tilt=nod+(.026 if run else .018)*trail+(.07 if run else .01)*power
 if k=='round':tilt*=.26
 if k=='land':lean+=1.53*pulse(f,60,64,70,76)
 if k=='wait2' and r=='j':gaze=(2.4,-.78+1.09*pulse(f,20,24,30,33))
 return SimpleNamespace(**locals())
