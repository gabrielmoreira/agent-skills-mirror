"""Native landscape or portrait stage in logical units, drawn at the target resolution."""
from pathlib import Path
import os,functools,contextlib,math
from math import pi,sin,cos
import skia as sk
K='151315'; W='ffffff'; BLACK='080809'
cache=functools.lru_cache(maxsize=500)
def sat(x):return max(0,min(1,x))
def e(t,x,y):
 v=sat((t-x)/(y-x));return v*v*(3-2*v)
def mix(a,b,k):
 if type(a) in (list,tuple):return tuple(mix(x,y,k) for x,y in zip(a,b))
 return a+k*(b-a)
def keys(t,*p):
 for (i,a),(j,b) in zip(p,p[1:]):
  if t<=j:return mix(a,b,e(t,i,j))
 return p[-1][-1]
@cache
def tint(c,k=.76):return ''.join('%02x'%min(255,round(i*k)) for i in bytes.fromhex(c[:6]))
@cache
def color(c):return (int(c[6:] or 'ff',16)<<24)+int(c[:6],16)
@cache
def paint(c,w=0):
 p=sk.Paint(Color=color(c),AntiAlias=True)
 if w:p.setStyle(sk.Paint.kStroke_Style);p.setStrokeWidth(w);p.setStrokeCap(sk.Paint.kRound_Cap);p.setStrokeJoin(sk.Paint.kRound_Join)
 return p
def poly(*p):
 s=sk.Path().moveTo(*p[0])
 for v in p[1:]:
  if len(v)==2:s.lineTo(*v)
  elif len(v)==4:s.quadTo(*v)
  else:s.cubicTo(*v)
 return s
def oval(x,y,w,h):return sk.Path.Oval(sk.Rect.MakeXYWH(x-w,y-h,w*2,h*2))
# Use the original local lettering where available, then bundled open fonts.
_FAMILIES = ('Comic Sans MS', 'Bradley Hand', 'Arial', 'Marker Felt', 'Courier New')
_SHARED = ('ComicNeue-Regular', 'Caveat', 'Poppins-Bold', 'ComicNeue-Bold', 'NotoSans')
@cache
def face(n):
 custom = os.getenv('B15_FONT')
 if custom:
  tf=sk.Typeface.MakeFromFile(custom)
  if tf is None:raise ValueError('Invalid B15_FONT')
  return tf
 style = sk.FontStyle.Normal() if not n else sk.FontStyle.Bold()
 tf=sk.FontMgr.RefDefault().matchFamilyStyle(_FAMILIES[n],style)
 if tf is not None:return tf
 fn=Path(__file__).resolve().parents[2]/'assets'/'fonts'/(_SHARED[n]+'.ttf')
 if fn.is_file():
  tf=sk.Typeface.MakeFromFile(str(fn))
  if tf is not None:return tf
 raise ValueError('No lettering available. Set B15_FONT to a local font.')
@cache
def font(n,h,skew):
 f=sk.Font(face(n),h,1,skew)
 f.setSubpixel(True);f.setEdging(sk.Font.Edging.kAntiAlias)
 return f
class Art:
 def __init__(self,z=2,portrait=False):
  self.w,self.h = (540,960) if portrait else (960,540)
  self.portrait=portrait
  self.z=z;self.s=sk.Surface(round(self.w*z),round(self.h*z));self.c=self.s.getCanvas();self.c.scale(z,z);self.bg("f5eedf")
 def bg(self,c):self.c.clear(color(c))
 @contextlib.contextmanager
 def at(self,x=0,y=0,k=1,r=0,sy=None):
  self.c.save();self.c.translate(x,y);self.c.rotate(r);self.c.scale(k,k if sy is None else sy)
  try:yield
  finally:self.c.restore()
 @contextlib.contextmanager
 def clip(self,p):
  self.c.save();self.c.clipPath(p,True)
  try:yield
  finally:self.c.restore()
 def draw(self,p,c=None,w=1,ink=K):
  if c:p.close();self.c.drawPath(p,paint(c))
  if w:self.c.drawPath(p,paint(ink,w))
  return p
 def f(self,c,*p,w=1,ink=K):return self.draw(poly(*p),c,w,ink)
 def l(self,*p,w=1,c=K):return self.draw(poly(*p),None,w,c)
 def o(self,x,y,u,v,c,w=1,ink=K):return self.draw(oval(x,y,u,v),c,w,ink)
 def b(self,x,y,u,v,c,w=1,r=0,ink=K):
  p=sk.Path().addRoundRect(sk.Rect.MakeXYWH(x,y,u,v),r,r)
  return self.draw(p,c,w,ink)
 def txt(self,x,y,s,h,c=K,n=0,align=0,sl=-.14,maxw=None,stroke=0,outline=K):
  f=font(n,h,sl)
  if not all(f.textToGlyphs(s)):raise ValueError("Select a B15_FONT with glyphs for "+repr(s))
  w=f.measureText(s)
  if maxw and w>maxw:return self.txt(x,y,s,h*maxw/w,c,n,align,sl,None,stroke,outline)
  X=x-w*align
  if stroke:self.c.drawString(s,X,y,f,paint(outline,stroke))
  self.c.drawString(s,X,y,f,paint(c))
  return w
 def glow(self,x,y,u,v,c):
  with self.at(x,y,u,0,v):
   p=sk.Paint();p.setShader(sk.GradientShader.MakeRadial((0,0),1,[color(c),color(c[:6]+'00')],None))
   self.c.drawCircle(0,0,1,p)
 def snap(self):return self.s.makeImageSnapshot()
def circle_note(a,x,y,rx,ry,p,weight=4.6):
 if p<=0:return
 pts=[]
 for j in range(87):
  u=min(p,j/86)
  th=-1.3-6.7*u
  pts.append((x+rx*(cos(th)*(1+.018*sin(13*u))-.05*sin(th)),y+ry*(sin(th)-.072*cos(th)-.116*u**7)))
  if u>=p:break
 a.l(*pts,c='b22034',w=weight)
def limb(a,start,tip,bend=(0,20),w=4.6):
 x,y=mix(start,tip,.5);a.l(start,(x+bend[0],y+bend[1],*tip),w=w,c=BLACK)
def tr(x,y,r,u,v):
 c=cos(r*pi/180);s=sin(r*pi/180)
 return (x+u*c-v*s,y+u*s+v*c)
def sp(f,*pts):
 # Cubic Hermite, zero velocity at a hold. No stop between two moving poses.
 for j,((lo,x),(hi,y)) in enumerate(zip(pts,pts[1:])):
  if f<=lo:return x
  if f>=hi:continue
  h=hi-lo;r=(f-lo)/h
  t,a=pts[max(0,j-1)];u,b=pts[min(len(pts)-1,j+2)]
  def tangent(p,q,s):
   if p*q<=0:return 0
   return math.copysign(min(abs(p*s),abs(2*q),abs(2*p)),p)
  g=(y-x)/h
  vl=tangent(g,(x-a)/max(1,lo-t),1)
  vr=tangent(g,(b-y)/max(1,u-hi),1)
  return mix(x,y,r*r*(3-2*r))+h*r*(1-r)*((1-r)*vl-r*vr)
 return pts[-1][1]
def val(t,*keys):return tuple(sp(t,*[(p[0],p[j]) for p in keys]) for j in range(1,len(keys[0])))
def blink(f,*hits):
 # The first opening exposure shows the bottom of the pupil.
 return max([0]+[(.04,.20,.50,1,.60,.22,.03)[f-g+3] for g in hits if -3<=f-g<=3])
def world(a,x=None,y=None,z=1):
 if x is None:x=a.w/2
 if y is None:y=a.h/2
 a.c.translate(a.w/2,a.h/2);a.c.scale(z,z);a.c.translate(-x,-y)
cream='f5eedf';ink='231e23';red='a44640';green='45715b';gold='e5b658'
def let(a,x,y,s,h=42,c=ink,mw=600,n=1,al=.5):
 a.txt(x,y,s,h,c,n,al,-.12,mw,max(.5,h*.026),c)
def pop(t,l=.05,h=.3):
 return sp(t,(l,.001),(l+(h-l)*.74,1.135),(h,1))
def field(a,c='868883',pool='faf1de25',x=480,y=230):
 a.b(-300,-300,a.w+600,a.h+600,c,0)
 a.o(x,y,568,398,pool,0);a.o(x+5,y+10,416,308,pool,0)
def flash(a,x,y,q,k=1,c='f8df9d'):
 with a.at(x,y,k*(.01+sin(pi*min(1,max(0,q)))),q*48):
  a.f(c,(-30,0),(-5,-5),(0,-34),(6,-6),(32,0),(6,5),(0,34),(-6,5),w=0)
def lines(a,x,y,k,angle=0,col=ink):
 with a.at(x,y,k,angle):
  for d in [-1,0,1]:a.l((d*11,-14),(d*21,-34-7*(d==0)),w=3,c=col)
def tag(a,x,y,num,k=1,r=0,color=ink):
 with a.at(x,y,k,r):
  a.b(-70,-32,149,76,'18101338',0,4)
  a.f('f4e4c5',(-76,-39),(72,-39),(76,38),(-76,39),w=1.8)
  let(a,0,20,'$'+str(num),58,color,134,2)
def writing(a,s,i,x,y,w,h,tx=0,ty=0):
 if i<1:return
 bubble=tx!=0
 if bubble:
  r=min(h*.34,25);u=x+w*(.72 if tx>x+w*.5 else .15)
  a.f('fffefd',(x+r,y),(x+w-r,y),(x+w,y,x+w,y+r),(x+w,y+h-r),(x+w,y+h,x+w-r,y+h),(u+min(w*.145,44),y+h),(tx,ty),(u,y+h),(x+r,y+h),(x,y+h,x,y+h-r),(x,y+r),(x,y,x+r,y),w=1.66,ink='171316')
 # Bradley Hand has real different lowercase shapes and an irregular baseline.
 size=h*.71;sl=-.18
 wide=font(1,size,sl).measureText(s)
 size=min(size,size*(w-44)/wide)
 adv=font(1,size,sl).measureText(s)
 xx=x+(w-adv)*.5;yy=y+h*.742
 if not bubble:
  a.txt(xx,yy,s[:i],size,'251c23',1,0,sl,None,5.4,'291e23')
 a.txt(xx,yy,s[:i],size,'171518' if bubble else 'fffdf9',1,0,sl,None,.85 if bubble else .7,'171518' if bubble else 'fffdf9')
