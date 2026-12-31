"""A motion lives in world space. Anchor any contact chart in either direction.
Feet, hips, gaze, hands and camera are sampled at independent times."""
import math
from types import SimpleNamespace
import steps42 as steps
from steps42 import key,pulse,ease,sat
from film42 import glide

# chart, time of arrival, default size at arrival, world-space ground
MOTIONS={
 'outside':('front',61,1.03,206),'walk':('front',61,1.29,203),'carry':('back',49,1.24,201),
 'sneak':('walkout',60,1.20,206),'run':('land',55,1.24,207),
 'brake':('wait2',22,1.39,205),'dash':('run2',42,1.31,205),
 'away':('round',72,.46,138),'toward':('sprint',43,1.51,220),
 'kneel':('followcat',23,1.52,213),'lunge':('rules',37,1.29,202)}
def chart(view,role):
 return MOTIONS[view][0]
def stopframe(view,role):
 return 17 if view=='brake' and role=='j' else MOTIONS[view][1]
def clock(view,r,n,offset=0):
 # Let the leading and trailing drawings retain real timing when a line runs long.
 if view in ('away','toward','dash'):
  duration=stopframe(view,r)
  return min(1.2,duration/max(1,n-1)),0
 scale=min(1.18,(stopframe(view,r)+7)/max(12,min(n,stopframe(view,r)+22)))
 return max(.84,scale),offset
def sample(view,r,f,n,d,x,y=None,z=None,offset=0):
 k,_,nominal,ground=MOTIONS[view];end=stopframe(view,r)
 speed,delay=clock(view,r,n,offset)
 at=max(0,(f-delay)*speed)
 # During a held look, keep a small breath in the shoulders, no foot drifts.
 a=steps.sample(k,r,at)
 # The original 'land' take set down a bag and glanced back at its owner.
 # Recue the settle separately for ordinary running arrivals.
 if view=='run' and at>51:
  settle=ease(at,51,59);recover=ease(at,60,71)
  a.bend=5.6*pulse(at,38,44,45,52)+2.8*pulse(at,51,55,56,65)
  a.lean=7.6*a.power+.4*a.bend-.94*settle+1.25*recover
  a.tilt=.026*a.trail+.07*a.power+.043*settle-.059*recover
  a.gaze=(-2.34+.33*recover,1.25-1.67*ease(at,54,62))
 xx,yy,zz=steps.shape(k,r,end)
 z0=nominal if z is None else z
 y0=ground if y is None else y
 scale=z0/zz;sign=d*a.d
 a.x=x+(a.x-xx)*sign*scale;a.y=y0+(a.y-yy)*scale
 a.feet=[(x+(fx-xx)*sign*scale,y0+(fy-yy)*scale,ang,air,planted)for fx,fy,ang,air,planted in a.feet]
 a.z*=scale;a.d=d
 a.gaze=(a.gaze[0]*sign,a.gaze[1])
 if at>end+10 and view not in ('away','toward','dash'):
  rest=ease(at,end+10,end+24)
  a.h+=.57*rest*math.sin((f//2)*.13)
  a.tilt+=.017*rest*math.sin(f*.079)
 return a
def landing_times(view,r,n,offset=0):
 speed,delay=clock(view,r,n,offset)
 k=chart(view,r)
 times=steps.pattern(k,r)[0]
 return [round(t/speed+delay)for t in times if 0<=round(t/speed+delay)<n and t>=0]
def camera(q,f):
 """Return world-space transform; HUD is inked after this transform is removed."""
 u=f/max(1,q.n-1);v=q.view;d=q.d
 x=y=0.;z=1.
 style=q.camera
 if style=='auto':
  if v in MOTIONS or v in ('stairs','down','push','tow'):style='follow'
  elif v in ('face','listen','choice','insert','note','screen','peek','reveal','crowd','pet','clock','map','switch','glass','light','phone','door','wide'):style='push'
  elif v in ('pair','hand','queue','shadow','rescue','sleep'):style='pull'
  else:style='hold'
 t=max(0,min(f,q.n-1))
 if style=='push':
  s=ease(u,.035,.84);z+=.066*s
  x+=(q.focus-240)*.067*s;y-=1.9*s
 elif style=='pull':
  z+=.082*(1-ease(u,.09,.90));y+=2.2*(1-ease(u,.04,.9))
 elif style in ('left','right'):
  s=glide(u,(0,-14),(.13,-13),(.72,12),(.89,14.5),(1,14))
  x+=(1 if style=='right'else -1)*s;z+=.079
 elif style=='follow':
  delta={'push':19,'tow':18,'stairs':21,'down':21,'brake':7,'outside':6,'walk':8,'carry':9,'run':25,'dash':37,'toward':12,'away':8,'sneak':19,'kneel':12,'lunge':10}.get(v,10)
  duration=stopframe(v,q.role)/clock(v,q.role,q.n)[0] if v in MOTIONS else .7*q.n
  p=t/max(1,duration)
  x=d*delta*(glide(p,(0,0),(.10,0),(.66,.66),(.98,1),(1.16,1.09),(1.5,1))-.42)
  z=1+delta*.0028+(.042*ease(p,.01,.96) if v in ('toward','away','dash')else 0.)
  if v in ('kneel','run','sneak'):y+=3.6*ease(p,.17,.93)
  if v=='brake':y+=glide(p,(0,0),(.42,0),(.84,1.59),(1.06,-.45),(1.42,0))
 dx=dy=0
 for at,amp in q.impacts:
  j=f-at
  if 0<=j<12:
   dx+=amp*(-.95,.83,-.61,.56,-.41,.28,-.24,.16,-.1,.07,-.04,0)[j]
   dy+=amp*(.75,-.27,-.35,.41,-.24,.12,.08,-.13,.06,.01,-.04,0)[j]
 return (240+x-dx/z,135+y-dy/z,z*q.zoom)
def look(f,beat,d=1,h=0):
 lead=ease(f,beat-7,beat-4)
 return d*(-.89+3.38*lead),.37*(1-lead)+h*lead
def performance(shot,f,scale=1,late=0):
 """Sound -> eyes -> chin -> chest -> expression. Bound to a chosen phrase."""
 b=shot.cue+late;v=shot.view;d=shot.d
 u=f-b
 g=look(f,b,d,-.92 if v in ('listen','light','look','shock','glass','rescue')else 1.13 if v in ('kneel','floor','insert','pet','drop','hand')else .09)
 pose=glide(u,(-13,0),(-5,0),(2,-.131),(8,-.071),(18,-.085))
 m=shot.mood
 if v in ('face','listen','reaction','look','turn','peek','glass','shock','idea'):
  if u<4:m='line'
  elif 4<=u<8 and m in ('oh','wide','smile','soft'):m='wide' if v=='shock'else 'oh'
  if v in ('turn','look','listen','peek'):g=(-g[0],g[1])
  if v=='idea':pose+=.13*ease(u,1,7)
 else:pose*=.46
 if v=='reaction':
  pose+=.15*pulse(u,0,3,4,9)-.09*pulse(u,7,10,12,15)
 down=(1.4*pulse(u,-3,1,3,10)+.32*math.sin(.132*(f//2)+late))*scale
 if v in ('shock','switch','pull'):down+=3.22*pulse(u,-4,0,2,6)
 tilt=pose*scale+.006*math.sin(.25*(f//3))
 blink=u in (-3,-2) or (f>=62 and (f+17*shot.seed)%93 in (75,76))
 if v=='sleep':blink=u>=-1 or shot.state=='on' or blink
 elif v=='rest':blink=u<5 or blink
 return g,tilt,m,down,blink
