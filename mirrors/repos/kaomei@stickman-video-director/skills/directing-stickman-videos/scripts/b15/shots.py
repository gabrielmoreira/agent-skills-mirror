"""Reusable shots for the orientation-aware Art canvas. Local phase q is 0..1.
Callbacks draw in local coordinates, with no external files or global timeline.
"""
from math import pi, sin
import skia
def ease(x,l=0,h=1):
 t=min(1,max(0,(x-l)/(h-l)));return t*t*(3-2*t)
def rect(a,x,y,w,h):
 return a.clip(skia.Path().addRect(skia.Rect.MakeXYWH(x,y,w,h)))
def brand_actor(a,q,x,y,k,logo,side=1,hand=None,jacket='424952',mood=.8):
 """A logo becomes a negotiating character. Optional hand in world coordinates."""
 with a.at(x,y,side*k,0,k):
  g=ease(q,.16,.44)-.72*ease(q,.70,.92)
  a.o(0,318,89,11,'20181e47',0)
  for s in [-1,1]:a.l((s*17,187),(s*36,265,s*30,318),w=5)
  a.l((-46,92),(-102,158,-62,209),w=5)
  if hand is not None:
   hx=(hand[0]-x)*side/k;hy=(hand[1]-y)/k
  else:hx,hy=67+86*g,202-127*g
  a.l((47,96),((hx+60)*.5,(hy+110)*.5+51,hx,hy),w=5)
  a.f(jacket,(-58,208),(-84,54,3,52,26,65),(72,84,69,191,57,208),(24,223,-30,222,-58,208),w=1.7)
  a.f('fbf5ed',(-33,65),(8,167),(44,67))
  a.f('903f45',(2,78),(25,79),(17,90),(20,134),(8,160),(-2,133),(9,90))
  a.l((-33,75),(-47,105),(-24,109),(-36,122),(8,169),(43,118),(32,106),(51,100),(42,76),w=1.5)
  a.l((9,166),(9,216),w=1.4)
  for u in [176,195]:a.o(1,u,2,2,'c3b38f',1)
  with a.at(4*g,3*g,1,6*g):
   a.o(0,0,81,79,'edece5',1.6);a.f('3834392c',(-77,-19),(-72,-49,-48,-64,-35,-69),(-92,30,-6,93,53,58),(-2,109,-94,61,-77,-19),w=0)
   logo(a,-27,-8,.85)
   for d in [-1,1]:
    u=32+d*15
    a.o(u,-2,3.9,6.5*(.1 if .51<q<.55 else 1),'19151a',0)
    a.l((u-9,-21-3*d),(u,-24,u+9,-21+3*d),w=1.6)
   a.l((14,22),(29,22+20*mood,48,20),w=2.3)
def metaphor(a,q,before,after,centre=None,switch=.5,span=.28):
 """A match cut on the same anchor, compressing then expanding one silhouette."""
 u=max(-1,min(1,(q-switch)/span));k=.07+.93*sin(abs(u)*pi/2)
 if centre is None:centre=(a.w/2,a.h/2)
 with a.at(*centre,k,9*u*(1-abs(u)),1+.11*(1-abs(u))):
  (before if u<0 else after)(a,abs(u))
def layers(a,q,back,front,delay=.25,drift=20):
 """Keep foreground legible while a delayed event unfolds farther back."""
 bg=ease(q,delay,1)
 with a.at(-drift*q*.28,0):back(a,bg)
 with a.at(drift*(.5-q),0):front(a,q)
def bars(a,q,rows,limit,origin=(265,188),width=480,dy=112,unit='$',fmt=str):
 """Rows are label, previous value, next value, fill. Both rows share the scale."""
 x,y=origin;assert limit>0
 for i,(name,lo,hi,color) in enumerate(rows):
  assert 0<=min(lo,hi)<=max(lo,hi)<=limit
  v=lo+(hi-lo)*ease(q,.05+i*.1/len(rows),.85+i*.1/len(rows));w=width*v/limit
  t=y+i*dy
  a.txt(x-22,t+14,name,41,'282029',1,1,-.09,190,1,'282029')
  a.b(x,t-23,width,46,'3a29321c',0,5)
  if w>1:
   a.b(x,t-23,w,46,color,1.6,4)
   a.b(x+1,t+11,max(.1,w-2),11,'21151b29',0,3)
  a.txt(x+w+11,t+15,unit+fmt(round(v)),42,'251d23',2,0,-.11,135,1,'251d23')
 a.l((x,y-43),(x,y+dy*(len(rows)-1)+44),w=2.3)
def pile(a,q,targets,prop,fall=.22,height=580):
 """Targets are landing positions in order of arrival. Return items already landed."""
 assert 0<fall<=1
 landed=0
 for j,(x,y) in enumerate(targets):
  f=(q-(1-fall)*j/max(1,len(targets)-1))/fall
  if f<0:continue
  d=min(1,f/.80);bounce=sin(pi*ease(f,.8,1))
  if f>=.8:landed+=1
  with a.at(x+(-1)**j*43*(1-d),y-height*(1-d*d),1+.06*bounce,(-1)**j*14*(1-d),1-.11*bounce):
   prop(a,j)
 return landed
def split(a,q,left,right,end=.5,vertical=True,ink='211b20'):
 """Second view sweeps in. Painters receive phase and use full canvas coordinates."""
 assert 0<end<1
 f=1-(1-end)*ease(q);x,y=(a.w*f,a.h) if vertical else (a.w,a.h*f)
 with rect(a,0,0,x,y):left(a,q)
 if f>=1:return
 X,Y=(x,0) if vertical else (0,y)
 with rect(a,X,Y,a.w-X,a.h-Y):right(a,q)
 a.l((X,Y),(x,y),w=3.5,c=ink)
def reveal(a,q,prop,clue,payoff,at=.65):
 """Draw prop behind, then clue and payload, finally its front as an occluder."""
 prop(a,False)
 clue(a,ease(q,.08,at))
 if q>at:payoff(a,ease(q,at,min(1,at+.18)))
 prop(a,True)
def zoom_in(a,q,exterior,interior,window,reverse=False):
 """Zoom through a real aperture window=(centre x, centre y, width, height)."""
 x,y,w,h=window
 z=ease(1-q if reverse else q,.08,.96);k=(max(a.w/w,a.h/h)*1.02)**z
 with a.at(a.w/2-(a.w/2+(x-a.w/2)*z)*k,a.h/2-(a.h/2+(y-a.h/2)*z)*k,k):
  exterior(a,q)
  with rect(a,x-w/2,y-h/2,w,h):
   m=max(w/a.w,h/a.h)
   with a.at(x-a.w/2*m,y-a.h/2*m,m):interior(a,q)
