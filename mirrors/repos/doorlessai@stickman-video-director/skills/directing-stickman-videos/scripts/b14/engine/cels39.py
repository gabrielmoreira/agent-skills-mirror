import pen as p
from math import sin,cos,pi,hypot
from functools import lru_cache
from pen38 import write as joint
K='281c1b';face='fff8e9';blue='347798';purple='996699'
box,poly,line,dot,oval,text=p.box,p.poly,p.line,p.dot,p.oval,p.text
def tween(t,*poses):
    for a,b in zip(poses,poses[1:]):
        if t<=b[0]:
            f=max(0,(t-a[0])/(b[0]-a[0]))
            return tuple(x+(y-x)*f for x,y in zip(a[1:],b[1:]))
    return poses[-1][1:]
@lru_cache(1500)
def curved(path):
    assert (len(path)-1)%3==0,path
    a=[path[0]]
    for k in range(0,len(path)-1,3):
        (x,y),(u,v),(r,s),(h,j)=path[k:k+4]
        for n in range(1,10):
            b=n/9;c=1-b
            a.append((x*c**3+3*u*c*c*b+3*r*b*b*c+h*b**3,y*c**3+3*v*c*c*b+3*s*b*b*c+j*b**3))
    return tuple(a)
def ink(q,w,col=K,phase=0):
    left=[];right=[];n=len(q)-1
    for k,(x,y) in enumerate(q):
        a,b=q[max(0,k-1)];u,v=q[min(n,k+1)]
        m=hypot(u-a,v-b) or 1
        t=k/n
        w1=w*(.47+.062*sin(7.5*t+phase)-.054*cos(t*15.3+phase)+.044*sin(2.6*t))
        dx,dy=(v-b)*w1/m,(a-u)*w1/m
        left.append((x+dx,y+dy));right.append((x-dx,y-dy))
    poly(left+right[::-1],col,None)
    for pt in (q[0],q[-1]):dot(*pt,w*.412,col)
class Cel:
    def __init__(self,x,y,z,a=0,d=1):
        self.x=x;self.y=y;self.z=z;self.c=cos(a);self.s=sin(a);self.d=d
    def __call__(self,u,v):return self.x+self.z*self.d*(u*self.c-v*self.s),self.y+self.z*(u*self.s+v*self.c)
    def path(self,q,c=None,w=1.7,b=K,seed=0):
        pts=[self(u,v) for u,v in curved(tuple(q))]
        if c:poly(pts,c,None)
        if w:ink(pts,self.z*w*.894,b,seed)
    def eye(self,u,v,w,h,c=K):
        self.path([(u-w,v),(u-w*1.07,v-h*.49),(u-w*.66,v-1.06*h),(u+.13*w,v-h),(u+w*.87,v-h),(u+w*1.13,v-h*.35),(u+w,v+h*.11),(u+w*.81,v+.85*h),(u+.47*w,v+h*1.07),(u-.22*w,v+h),(u-.84*w,v+h*.88),(u-w,v+h*.53),(u-w,v)],c,0)
    def limb(self,elbow,end,back=False,root=(0,0),width=3.95):
        a,b,c=self(*root),self(*elbow),self(*end)
        col='372728' if back else '24191b'
        if not joint(a,b,c,self.z*width,self.d,col,not back,True):
            line([a,b,c],col,self.z*width)
        return c
def mouth(C,m,x=0,y=6):
    if m=='oh':C.eye(x,y+.6,1.57,1.94)
    elif m=='smile':C.path([(x-4.6,y-1.4),(x-2.9,y+3.7),(x+1.9,y+3.8),(x+4.54,y-2.11)],None,1.42)
    elif m=='soft':C.path([(x-3.1,y),(x-2,y+1.68),(x+1,y+1.8),(x+3.31,y-.54)],None,1.22)
    elif m=='tense':C.path([(x-2.7,y+1),(x-1.6,y-.7),(x+.01,y-.87),(x+2.55,y+.68)],None,1.1)
    elif m=='line':C.path([(x-2.22,y),(x-.16,y+.28),(x+.8,y-.03),(x+2.17,y)],None,1.17)
