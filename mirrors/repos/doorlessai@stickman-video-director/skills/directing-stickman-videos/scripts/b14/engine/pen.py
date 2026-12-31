import sys,math,functools
from pathlib import Path
import cv2 as cv, numpy as np
from math import sin,cos,pi,sqrt,hypot,floor
import ink as I
from type42 import load_font
from PIL import ImageFont,ImageDraw,Image
cv.setNumThreads(1)
K='201712';P='fff8ee';W='fffdf6';B='477da9';T='3d658e';R='c3452a';G='244837'
def sat(x):return max(0,min(1,x))
def ease(x,a=0,b=1):
 u=sat((x-a)/(b-a));return u*u*(3-2*u)
def mix(a,b,x):return a+(b-a)*x
def pair(a,b,x):return tuple(mix(k,l,x) for k,l in zip(a,b))
def rot(x,y,a):return x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)
def arc(x,y,a,b,start=0,end=2*pi,n=19):
 return [(x+a*cos(start+(end-start)*i/n),y+b*sin(start+(end-start)*i/n))for i in range(n+1)]
col=I.col
tall=False
def init(scale,ver):
 global V,A,S,mask
 V=ver;S=scale;I.init(S//2,9,tall);A=I.A
 h,w=A.shape[:2];a,b=np.ogrid[-1:1:h*1j,-1:1:w*1j]
 rng=np.random.default_rng(87)
 m=(1.007-.126*(a*a+b*b)**1.24+rng.normal(0,.009,(h,w))+cv.resize(rng.normal(0,.004,(76,132)),(w,h)))
 mask=cv.merge([np.uint8(m*235)]*3)
def start(t):
 global grain
 grain=2
 cam()
def cam(x=240,y=135,z=1):
 global X,Y,H
 H=S*z;X=(135 if tall else 240)*S-x*H;Y=(240 if tall else 135)*S-y*H
def at(x,y):return round(x*H+X),round(y*H+Y)
def sky(top,base=None):
 if not base:A[:]=col(top)
 else:I.bg(top,base)
def path(a,cl=0,w=1):
 out=[]
 for j,(x,y) in enumerate(a):
  if j or cl:
   u,v=a[j-1];d=hypot(x-u,y-v)
   for m in range(1,min(23,int(d/11)+1)):
    f=m/min(23,int(d/11)+1)
    g=(j*5+m*13+grain*9)*.78+.0097*(u+x)+.0026*(v+y)
    amt=min(.4,d*.009)*min(1,w*.7+.48)
    out.append(at(mix(u,x,f)+amt*sin(g),mix(v,y,f)+amt*sin(g*2.3)))
  out.append(at(x,y))
 return np.array(out,np.int32)
def line(a,c=K,w=1,closed=False):
 cv.polylines(A,[path(a,closed,w)],closed,col(c),max(1,round(w*H-.32)),cv.LINE_AA)
def poly(a,c,k=K,w=1):
 q=path(a,1,w)
 if c:cv.fillPoly(A,[q],col(c),cv.LINE_AA)
 if k and w:cv.polylines(A,[q],True,col(k),max(1,round(w*H-.3)),cv.LINE_AA)
def box(x,y,u,v,c,k=K,w=1):
 poly([(x,y),(x+u,y),(x+u,y+v),(x,y+v)],c,k,w)
def oval(x,y,a,b,c,k=None,w=1,ang=0):
 p=at(x,y);ab=max(1,round(a*H)),max(1,round(b*H))
 if c:cv.ellipse(A,p,ab,ang,0,360,col(c),-1,cv.LINE_AA)
 if k:cv.ellipse(A,p,ab,ang,0,360,col(k),max(1,round(w*H-.4)),cv.LINE_AA)
def dot(x,y,r,c=K,k=None,w=1):oval(x,y,r,r,c,k,w)
def shadow(x,y,s=1):
 # Local, translucent contact shadows follow the ground tone.
 u,v=at(x,y+s);a=max(2,round(26*s*H));b=max(2,round(4.9*s*H))
 l=max(0,u-a);r=min(A.shape[1],u+a);m=max(v-b,0);n=min(v+b,A.shape[0])
 if l>=r or m>=n:return
 yy,xx=np.ogrid[m:n,l:r];z=1-.32*np.exp(-(((xx-u)/a)**2+((yy-v)/b)**2)*3)
 A[m:n,l:r]=np.uint8(A[m:n,l:r]*z[:,:,None])
def glow(x,y,r,c='ffd98a',pow=.5):
 I.S=H;I.X=X;I.H=Y;I.glow(x,y,r,c,pow)
@functools.lru_cache(450)
def letters(text,height,face):
 f=['Arial Bold.ttf','Arial Narrow Bold.ttf','Arial Black.ttf','ChalkboardSE.ttc'][face]
 font=load_font(text,face,max(1,height*2))
 b=font.getbbox(text);im=Image.new('L',(b[2]-b[0]+6,b[3]-b[1]+6))
 ImageDraw.Draw(im).text((3-b[0],3-b[1]),text,font=font,fill=255)
 return np.array(im)
def text(x,y,s,h,c=K,face=0,bound=600):
 a=letters(s,max(1,round(h*H)),face);ht=max(1,round(h*H));wd=max(1,min(round(ht*a.shape[1]/a.shape[0]),round(bound*H)))
 a=cv.resize(a,(wd,ht),interpolation=cv.INTER_AREA)
 u,v=at(x,y);u-=wd//2;v-=ht//2
 l=max(u,0);r=min(u+wd,A.shape[1]);p=max(v,0);b=min(v+ht,A.shape[0])
 if r<=l or b<=p:return
 roi=A[p:b,l:r];m=a[p-v:b-v,l-u:r-u,None].astype(np.float32)/255
 roi[:]=np.uint8(roi*(1-m)+np.float32(col(c))*m)
def waves(x,y,r,t,s=1,phase=0,span=.63,opacity='fff9ed',n=3,sides=(0,pi)):
 for side in sides:
  for j in range(n):
   f=(t*1.47+phase+j/n)%1
   rr=r+f*26*s
   line(arc(x,y,rr,rr,side-span,side+span,11),opacity,max(.18,s*(1.16-.89*f)))
def joint(a,b,l,w,side=1):
 dx,dy=b[0]-a[0],b[1]-a[1];d=max(.01,hypot(dx,dy));h=side*sqrt(max(0,l*l-d*d/4))/d
 p=(a[0]+dx*.5-dy*h,a[1]+dy*.5+dx*h)
 line([a,p,b],K,w);return p
def finish(j,t,y,cap,fade):
 cam()
 cv.multiply(A,mask,dst=A,scale=fade/235)
 if cap:
  I.camera();handtype(cap,y*2)
 return A
def handtype(text,y,fit=False):
 # Parametric monoline letters with round counters and unmechanical spacing.
 def curve(x,y,w,h,a,b,n=14):
  return [(x+w*cos(a+(b-a)*i/n),y+h*sin(a+(b-a)*i/n)) for i in range(n+1)]
 paths={
 'O':[curve(2,3,2.04,3,0,pi*2,22)],
 'A':[[(0,6),(1.88,.1),(2.12,0),(4,6)],[(.57,4.05),(3.32,3.88)]],
 'B':[[(0,0),(0,6)],[(0,.08)]+curve(1.36,1.54,2.41,1.54,-pi/2,pi/2)+[(.15,3.08)],[(0,3.08)]+curve(1.66,4.51,2.35,1.5,-pi/2,pi/2)+[(0,6)]],
 'C':[curve(2.25,3,2.22,3,-.78,-5.56)],
 'D':[[(0,.02),(0,6)]+curve(.52,3,3.41,3,pi/2,-pi/2)+[(0,.02)]],
 'I':[[(.46,0),(.56,6)]],
 'L':[[(0,0),(0,5.94),(3.57,6)]],
 'R':[[(0,6),(0,0)]+curve(1.22,1.64,2.8,1.64,-pi/2,pi/2)+[(0,3.28)],[(1.15,3.27),(4,6)]],
 'P':[[(0,6),(0,0)]+curve(1.26,1.75,2.69,1.76,-pi/2,pi/2)+[(.13,3.48)]],
 'S':[curve(2,1.5,1.91,1.52,-.64,-4.735)+curve(2,4.48,1.97,1.51,-1.53,2.5)],
 'U':[[(0,0)]+curve(2,4.04,2,1.96,pi,0)+[(4,.04)]],
 'G':[curve(2.22,3,2.22,3,-.75,-6.13)+[(2.18,3.45)]],
 'Y':[[(0,0),(2.03,3.11),(4,0)],[(2.03,3.11),(2.16,6)]],
 'W':[[(0,0),(.87,5.95),(2.5,2.9),(4.1,6),(5.13,0)]],
 'M':[[(0,6),(.26,0),(2.63,3.43),(4.81,.03),(5.05,6)]]}
 adv=[{'I':2.42,' ':2.3,'L':5.02,'M':6.58,'W':6.65}.get(ch,5.54) for ch in text]
 k=min(6.10,875/sum(adv)) if fit else 6.10;cx=480-(sum(adv)-1.55)*k/2
 strokes=[]
 for n,(ch,width) in enumerate(zip(text,adv)):
  if ch!=' ':
   segs=paths.get(ch) or [[(int(u),int(v)) for u,v in zip(seg[::2],seg[1::2])] for seg in I.font[ch]]
   for seg in segs:
    strokes.append([(cx+k*(u+.034*sin(n*7+v*2.2+u)+.06*(3-v)*sin(n+2)),y+k*(v-3+.075*cos(u*1.7+n)+.149*sin(n*11))) for u,v in seg])
  cx+=width*k
 r=I.R;l=int(480-(sum(adv)*k/2)-36)
 roi=I.A[(y-54)*r:(y+54)*r,l*r:(960-l)*r]
 alpha=np.zeros(roi.shape[:2],np.uint8)
 for pts in strokes:cv.polylines(alpha,[np.rint((np.array(pts)-[l,y-54])*r).astype('i')],False,255,round(k*r),cv.LINE_AA)
 bloom=cv.GaussianBlur(cv.resize(alpha,None,fx=.5,fy=.5),(0,0),4.5*r)
 m=cv.resize(bloom,alpha.shape[::-1]).astype('f')*.0087
 m=np.minimum(.91,m)[:,:,None]
 roi[:]=np.uint8(roi*(1-m)+np.array([224,215,255])*m)
 for pts in strokes:I.line(pts,'22151b',5.28 if k==6.10 else 5.28*(k/6.1)**.75)
