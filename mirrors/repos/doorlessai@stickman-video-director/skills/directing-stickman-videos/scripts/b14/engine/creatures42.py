"""Support cast with distinct centres of gravity and action rhythms."""
from objects42 import *
ANIMALS='cat dog penguin octopus seal gull turtle'.split()
def bird(x,y,z,t,d=1):
 q=Cel(x,y,z,.07*sin(t*.07),d)
 v=sin(t*.22)
 for j in [-1,1]:
  q.path([(0,0),(4*j,-5+4*v),(10*j,-6+6*v),(14*j,-3+8*v)],None,1.28)
 q.eye(0,.3,1.8,1.05)
def shark(x,y,z,t,d=1,c='3d6771',b='32535b'):
 q=Cel(x,y,z,-.045*cos(t*.073),d);w=sin(.18*t)
 q.path([(-48,0),(-18,-6),(-10,-15),(18,-13),(42,-13),(62,-5),(55,0),(48,7),(25,12),(10,12),(-9,11),(-22,4),(-48,4),(-50,4),(-50,1),(-48,0)],c,1.12,b)
 edge(q,[(-48,-1),(-67,-19-w*3),(-58,2+w),(-64,14+w*2),(-46,4)],c,1,b)
 edge(q,[(-15,-9),(-9,-27),(8,-11)],c,1,b)
 edge(q,[(6,5),(-12,22+3*w),(21,6)],c,1,b)
 for j in range(3):trail(q,[(22+j*3,-4),(20+j*3,3)],b,.87)
 q.eye(39,-4,1.27,1.13,b)
 trail(q,[(37,3),(48,3),(51,2)],b,.78)
def jelly(x,y,z,t,c='dfb2ac'):
 q=Cel(x,y,z,.042*sin(t*.09))
 for j in range(-2,3):
  w=sin(t*.12+j*.6)*3.1
  q.path([(j*4,-2),(j*4+w,6),(j*6-w,11),(j*4+w,17+2.4*cos(j*5+t*.21))],None,.94,c)
 q.path([(-12,0),(-12,-16),(12,-16),(12,0),(9,-2),(5,-1),(2,1),(-1,-2),(-4,-1),(-7,1),(-8,0),(-10,-1),(-12,0)],c,.84,'9b7878')
 trail(q,[(-7,-5),(-5,-8),(-2,-9)],'fbe0cd',1.29)
def animal(name,x,y,z,t,d=1,moving=False,gaze=0,f=None,dip=0):
 if name not in ANIMALS:raise ValueError('Unknown animal '+name)
 f=t if f is None else f;w=.30*f
 sh(x,y,.63*z)
 blink=t%73 in (18,19,20)
 if name=='cat':cat(x,y,z,t,d,not moving,blink);return
 bounce=1.64*abs(sin(w)) if moving else .41*sin(.11*f)
 q=Cel(x,y-bounce*z,z,0,d)
 def eye(q,u,v,r=1.12):q.eye(u,v,r,.34 if blink else r*1.26)
 if name=='penguin':
  for i in [-1,1]:
   dx=i*(5+3.4*sin(w)*moving)
   O(x+d*z*dx,y-z*(1+2.5*moving*max(0,-i*cos(w))),4.5*z,1.37*z,Y,K,z*.79)
  q=Cel(x,y-z*(2+bounce),z,.115*sin(w)*moving+.036*sin(.06*f)+dip*.87,d)
  q.path([(-9,-3),(-17,-22),(-7,-36),(3,-34),(14,-32),(11,-23),(10,-16),(13,-7),(10,5),(-9,-3)],'33444b',1.24)
  q.eye(2,-13,7.66,11.7,'f9f0dc');q.eye(5,-24,5.6,6.7,'f9f0dc')
  edge(q,[(9,-25),(17,-23),(9,-21)],Y,.89);eye(q,5+gaze,-25)
  q.path([(-7,-19),(-16,-15),(-16,-4+4*sin(w)),(-11,-7),(-8,-9),(-6,-14),(-7,-19)],'425960',.87)
  trail(q,[(-8,-18),(1,-17),(9,-18)],R,1.52)
  q.eye(4,-16,1.54,1.52,Y)
  return q(15,-23)
 elif name=='dog':
  for j in range(4):
   s=1 if j%2 else -1
   r=1 if j//2 else -1
   trail(q,[(8*s,-10),(8*s+r*moving*sin(w)*5.5,-1-2.6*moving*max(0,-r*cos(w)))],K,2.3)
  trail(q,[(-11,-10),(-19,-14),(-21+3*sin(.31*f),-20)],'563f33',3.42)
  O(*q(0,-11),14*z,7.8*z,'bd8550',K,z*1.17)
  q.eye(-5,-12,5.1,5.8,'794738')
  head=Cel(*q(11+dip*4,-22+dip*11),z,.063*sin(.16*f)+dip*.39,d)
  head.eye(0,0,11.4,10.8);head.eye(0,0,10.24,9.65,'c8935c')
  head.eye(-9,-1,4.41,7.41,'76412f');head.eye(5,4,6.47,4.8,'f6d8a8')
  head.eye(9,1.7,2.02,1.62)
  for j in (-1,1):eye(head,2+j*3.5+gaze,-1.1)
  trail(head,[(-7,8),(5,9)],R,1.8)
  if f%97>51 and not dip:head.eye(5,6.62,1.82,2.21,'be5443')
  return head(7.27,5.4)
 elif name=='octopus':
  for j in range(7):
   off=(j-3)*4;v=sin(f*.16+j*1.85)
   dest=(off*1.62,-3.5-v*3)
   pts=[(off*.54,-15),(off*.72,-4),(off*1.31,2),dest]
   q.path(pts,None,5.8);q.path(pts,None,3.84,'c96d56')
   q.eye(off*1.21,-3.21,.74,.78,'f3c290')
  q.eye(0,-21,14.6,15.2);q.eye(0,-21,13.41,13.97,'d67c60')
  for i in (-1,1):
   q.eye(i*5.1,-18,3.2,3.7,'ffefd0');eye(q,i*5.1+gaze,-18)
  q.eye(0,-12,1,1.26);q.eye(-6,-29,3.51,1.61,'f0a785')
 elif name=='seal':
  q.path([(-19,-6),(-5,-8),(-7,-28),(8,-26),(20,-25),(20,-14),(12,-6),(6,2),(-8,0),(-19,-6)],'858f92',1.19)
  for j in [-1,1]:edge(q,[(-16,-6),(-25,-5+j*5),(-21,-3),(-12,-4)],'627374',.8)
  q.eye(12,-14,5.95,4.13,'eee4cc');q.eye(13,-16,1.61,1.04)
  for j in [-1,1]:
   eye(q,9+3.3*j+gaze,-19)
   for k in [0,2]:trail(q,[(12,-14+k),(12+9*j,-13+1.7*k)],K,.5)
  q.eye(0,-6,5.7,2.33,'5d7579')
 elif name=='turtle':
  for i in [-1,1]:trail(q,[(i*8,-6),(i*10+sin(w)*2,-1)],G,3.17)
  q.eye(13,-8,5.66,4.31,'91a966');eye(q,14,-10)
  q.path([(-14,-4),(-11,-23),(7,-20),(11,-6),(11,-2),(-9,-1),(-14,-4)],'6d8654',1.16)
  edge(q,[(-7,-11),(-2,-14),(4,-11),(1,-6),(-5,-6)],'506c47',.73)
 elif name=='gull':
  for j in [-1,1]:trail(q,[(4*j,-8),(3*j,-1),(3*j+2,-1)],M,1.61)
  q.path([(-17,-12),(-3,-8),(3,-25),(10,-22),(18,-18),(13,-2),(0,-5),(-8,-5),(-10,-9),(-17,-12)],W,1.12)
  edge(q,[(13,-19),(21,-17),(13,-15)],Y,.84)
  edge(q,[(-13,-11),(2,-14),(7,-12),(-5,-8)],'657e82',.81);eye(q,9,-18)

def play_pet(name,x,y,z,t,d,moving,gaze,f,dip=0):
 """Paint the animal, then return its jaw attachment in the same world frame."""
 tip=animal(name,x,y,z,t,d,moving,gaze,f,dip)
 if tip is not None:return tip
 if name=='cat':
  return Cel(x+11*z*d,y+(-19+.77*sin(t*.138))*z,z,.06*sin(t*.057),d)(4.75,2.4)
 return Cel(x,y-z*(1.64*abs(sin(.3*f)) if moving else .41*sin(.11*f)),z,0,d)(
  *dict(octopus=(7.8,-12.5),gull=(19,-16.6),turtle=(17.5,-7),seal=(15.3,-13))[name])
def mouth_point(jaw,k,t,z,d):
 width=13.5 if k in ('ticket','card','paper','book','map') else 8.7
 a=.099+.092*sin(.113*t)
 size=.565*z
 dx,dy=rot(width,1.47,a)
 return jaw[0]+d*dx*size,jaw[1]+dy*size,size,a
def in_mouth(jaw,k,t,z,d):
 if not k:return
 x,y,size,a=mouth_point(jaw,k,t,z,d)
 item(k,x,y,size,t,a,0,'',d)
