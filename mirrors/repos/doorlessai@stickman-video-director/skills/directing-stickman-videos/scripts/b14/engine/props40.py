from cast40 import *
def sign(x,y,w,h,g,c=G):
 B(x,y,w,h,c,'473934',.96);txt(x+w/2,y+h*.51,g,h*.59,W,w-7)
def flash(x,y,a=1,c='fff0bb'):
 for j in [-.94,-.5,0,.5,.94]:
  L([(x+a*10*sin(j),y-a*10*cos(j)),(x+a*16*sin(j),y-a*17*cos(j))],c,1.35*a)
def bolt(x,y,r=1):
 D(x,y,r,'847b71',K,.51);L([(x-r*.6,y+.5*r),(x+r*.6,y-.5*r)],K,.37)
def clock(x,y,z=1,mins=540,t=0):
 q=Cel(x,y,z);D(x+1*z,y+1.8*z,20*z,'887967');D(x,y,20*z,'ac6443',K,z);D(x,y,17.5*z,'ffefcf',K,z*.8)
 for i in range(12):
  a=pi*i/6;trail(q,[(14*sin(a),-14*cos(a)),(16*sin(a),-16*cos(a))],K,1.2)
 for h,l,w,c in [(mins/60*pi/6,9.2,1.94,K),(mins*pi/30,13,1.33,K),(t*pi/30,14.5,.74,R)]:trail(q,[(-sin(h),cos(h)),(sin(h)*l,-cos(h)*l)],c,w)
 q.eye(0,0,1.65,1.65)
def pad(x,y,z,ang=0):O(x,y,z*3.4,z*1.8,'d8bf95',K,z*.59,ang)
def chair(x,y,z=1,a=0,fold=0,feet=True,d=1):
 q=Cel(x,y,z,a,d)
 for j in [1,0]:
  r=j*8;h=-j*3
  for side in [1,-1]:
   u=r+side*(15-fold*11)-4;v=r-side*(11-fold*8)-5
   trail(q,[(u,h),(v,-28+h)],K,3.22);trail(q,[(u,h),(v,-28+h)],'b6b5a3',1.77)
   if feet:pad(*q(u,h+.55),z)
  trail(q,[(r-12+6*fold,h-27),(r-17+6*fold,h-54)],K,3.5)
 edge(q,[(-22+fold*6,-54),(-1+fold*6,-59),(1+fold*6,-46),(-19+fold*6,-42)],'356fa3',1.21)
 trail(q,[(-19+fold*6,-52),(-4+fold*6,-55)],'70a6bb',.86)
 w=14-fold*10
 edge(q,[(-w,-28),(9-w,-32),(w+7,-31+fold*15),(w+6,-27+fold*16),(w-2,-23+fold*15),(-w,-24)],U,1.24)
 trail(q,[(-w+1,-28),(w-2,-27+fold*14),(w+6,-31+fold*15)],'8db5c7',.91)
 bolt(*q(-3,-12),1.39*z)
def tin(x,y,z=1,a=0,open=False):
 q=Cel(x,y,z,a);edge(q,[(-8,-10),(-8,10),(8,10),(8,-10)],'b0b6a6',.82)
 edge(q,[(-8,-7),(-8,6),(8,6),(8,-7)],'b44430',.56)
 q.eye(0,0,5,3,'f2ce7a');q.eye(0,-.5,2.6,1.44,'85432b')
 O(*q(0,-10),8*z,2.04*z,'674736' if open else 'c7c4b4',K,.89*z,a*57.3)
 trail(q,[(-6,8),(6,8)],'ece4d5',.65)
def opener(x,y,z,a=0):
 q=Cel(x,y,z,a)
 for d in [-1,1]:
  trail(q,[(0,-4),(4*d,12)],K,4.35);trail(q,[(0,-4),(4*d,12)],R,2.5)
 q.eye(0,-5,4,4);q.eye(0,-5,3,3,'a59f93');trail(q,[(1,-5),(8,-5),(8,-9),(8,-2)],K,1.79)
def roll(x,y,z,kind='bun',a=0):
 q=Cel(x,y,z,a)
 if kind=='apple':
  q.path([(0,-6),(7,-10),(10,-1),(7,5),(5,11),(1,7),(-2,8),(-7,10),(-10,-4),(-6,-7),(-4,-8),(-1,-7),(0,-6)],'d55839',1.14)
  trail(q,[(0,-6),(2,-12)],K,1.41);q.eye(-4,-9,3.7,1.71,G);q.eye(-4,-3,1.69,1.24,'f4ae71')
 elif kind=='candle':
  edge(q,[(-10,-12),(-9,11),(9,11),(10,-12)],'e3aa54',1.27)
  O(*q(0,-12),10*z,2.3*z,W,K,.93*z,a*57.3);trail(q,[(0,-11),(1,-16)],K,1.17)
  edge(q,[(-9,-7),(-8,6),(8,6),(9,-7)],W,.68);q.eye(0,0,6,3.5,'ad6332')
  for i in [-2,1]:trail(q,[(i,-3),(i+1,0)],W,1)
 else:
  q.path([(-14,4),(-16,-4),(-7,-7),(1,-7),(10,-8),(16,-2),(13,4),(9,8),(-5,7),(-14,4)],'d69648',1.28)
  for i in [-6,0,6]:trail(q,[(i-2,-5),(i+1,-1)],'ffe1a0',1.36)
  if kind=='half':edge(q,[(2,-6),(8,-4),(8,5),(4,7),(14,6),(16,-6)],'f6dfae',.85)
def bell(x,y,z,dep=0):
 q=Cel(x,y,z)
 O(*q(0,.6),26*z,3*z,'594035',K,1*z);O(*q(0,-2),25*z,3*z,'855334',K,z)
 trail(q,[(0,-19),(0,-28+dep*4)],K,3.5)
 O(*q(0,-27+dep*4),5.6*z,1.8*z,'dca549',K,z)
 P([q(x,y)for x,y in arc(0,-4,21,18,pi,2*pi)],'db9838',K,1.15*z)
 L([q(x,y)for x,y in arc(0,-4,16,14,3.4,4.48)],'ffe9a5',2*z)
 trail(q,[(-20,-6),(21,-6)],'f3bc5e',1.04)
def carrier(x,y,z,t):
 q=Cel(x,y,z)
 edge(q,[(-7,-25),(-6,-32),(7,-32),(7,-24)],'a78a67',1.89)
 edge(q,[(-20,-23),(-16,-27),(17,-27),(20,-20),(18,0),(-18,0)],'d98c4a',1.55)
 edge(q,[(-14,-20),(15,-20),(14,-4),(-14,-4)],'4a3c35',1)
 r=Cel(*q(0,-11),z,.09*sin(t*.15))
 edge(r,[(-9,1),(-9,-10),(-4,-6),(5,-6),(9,-10),(8,4),(2,6),(-7,4)],'90877e',1.05)
 for b in [-1,1]:
  r.eye(4*b,-.3,1.78,1.93 if t%81>3 else .41,Y);r.eye(4*b,-.5,.6,1.39)
 for j in [-11,-7,0,7,11]:trail(q,[(j,-20),(j,-4)],'bfb59c',.81)
 for u in [-14,15]:pad(*q(u,1),.88*z)
def lamp(x,y,z=1,lit=True):
 L([(x,y),(x,y-118*z)],K,z*2);O(x,y,14*z,2*z,M,K,z)
 if lit:D(x,y-91*z,7*z,'fff5b5',M,.8)
 P([(x-z*14,y-124*z),(x+14*z,y-124*z),(x+24*z,y-91*z),(x-z*24,y-91*z)],'f3d78a'if lit else 'ab9075',K,z*1.45)
 L([(x+14*z,y-91*z),(x+14*z,y-80*z)],K,z*.84);D(x+14*z,y-80*z,z*1.84,M,K,.72*z)
def sack(x,y,z,blue=False):
 q=Cel(x,y,z)
 edge(q,[(-13,-26),(-10,-32),(9,-32),(11,-26)],'364767'if blue else 'd5a869',1.4)
 edge(q,[(-19,-26),(-16,0),(16,0),(19,-26)],'336898' if blue else 'c58c53',1.41)
 trail(q,[(-12,-22),(-7,-3),(10,-3),(8,-21)],Y if blue else 'f4d298',2.2)
def binred(x,y,z=1):
 q=Cel(x,y,z);edge(q,[(-14,-39),(-11,0),(12,0),(15,-39)],'aa4437')
 edge(q,[(-17,-40),(-17,-35),(17,-35),(17,-40)],'dc7752')
 trail(q,[(-10,-32),(-8,-9)],'e9956c',1.47);q.eye(2,-21,6,6,W);q.eye(2,-21,4,4,R)
def cart(x,y,z,t,cans=False,bad=True,pillow=False):
 q=Cel(x,y,z)
 trail(q,[(-42,-13),(28,-13),(43,-64),(53,-64)],K,3.85)
 trail(q,[(-42,-13),(28,-13),(43,-64),(53,-64)],'a5b3b0',1.8)
 trail(q,[(42,-64),(54,-64)],R,4.55)
 if pillow:edge(q,[(-38,-48),(-30,-65),(18,-54),(19,-34),(-19,-35)],W)
 edge(q,[(-48,-56),(37,-56),(29,-27),(-41,-30)],'a1aeb0',1.53)
 for j in range(11):trail(q,[(-43+j*7.5,-55),(-37+j*6.34,-30)],'505558',.75)
 for j in range(3):trail(q,[(-44,-50+j*7),(33,-50+j*7)],'505558',.72)
 for j in [-33,23]:
  m=sin(t*.65)if j<0 and bad else 0
  trail(q,[(j,-13),(j+m*4,-6)],K,2)
  O(*q(j+m*4,-6),z*(6-abs(m)*3),6*z,'585050',K,1.35*z)
  q.eye(j+m*4,-6,2,2,'b7b2a4')
 if cans:
  for j in [0,1]:
   a=.39*cos(t*.39+j*3);r=48+19*j
   trail(q,[(31,-31),(r,-9-abs(a)*15)],M,1.3)
   tin(*q(r,-8.5-abs(a)*13),z*.68,a+1.38)
def haul(x,y,z,t,r,d=1,travel=None,down=0,act='reach'):
 if travel:x=travel[0]+travel[1]*travel[2]
 if r=='j':chair(x-19*d*z,y-(44-down)*z,z*1.03,-.47,1,False,d)
 a,b,f=person(x,y,z,t,r,d,act,'tense',.88,(d*2,0),travel=travel,down=down,targets={1:(x+d*22*z,y-(47-down)*z)} if r=='h'else {0:(x-13*d*z,y-76*z)})
 if r=='h':carrier(b[0],b[1]+32*z,z,t)
