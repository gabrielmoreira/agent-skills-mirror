"""Pencil cast for the flat-pack story. A wrist is a prop anchor. Weight transfers
alternate between a stationary heel and a free foot, never a whole sprite slide."""
import pen as p
from cels39 import Cel,mouth,tween,joint
from pen import line as L,box as B,dot as D,poly as P,oval as O,text as T,cam,ease as e,sat,arc,pair as lerp,rot,shadow as sh
from math import sin,cos,pi,hypot,floor,sqrt,atan2
import numpy as np,cv2 as cv
K='281d1c';W='fff9e9';Y='f2b731';R='bc4633';G='315b52';U='376590';M='875534'
def txt(x,y,g,h,c=K,n=230,face=1):T(x,y,g,h,c,face,n)
def stroke(q,c=K,w=1):L(q,c,w)
def twok(a,b,c,width,col=K,arm=True):
 if not joint(a,b,c,width,1,col,True,arm):L([a,b,c],col,width)
def eyelet(q,x,y,rx,ry,c=K):q.eye(x,y,rx,ry,c)
def edge(q,pts,c,w=1.55,b=K):P([q(x,y)for x,y in pts],c,b,w*q.z)
def trail(q,pts,c=K,w=1.5):L([q(x,y)for x,y in pts],c,w*q.z)
def head(x,y,z,role,look,a,d,m,blink,phase):
 # four held silhouettes. The cap rim turns before the shoulder, with a flatter return cheek.
 q=Cel(x,y,z,a,d);f=q.path;g=look[0]*d;h=look[1];dead=type(role)==int
 june=role=='j';boy=role=='h'
 tone=(['adb097','b1b09f','9fa89a','a2a793','b8af96'][role%5]if dead else 'ffe9cc' if june else W)
 k=(-.5,.39,-.05,.17)[phase];hair='90442b' if june else '623e31'
 if june:
  q.eye(-12,-14,9.2,8.8,K);q.eye(-12,-14,7.5,7.1,hair);trail(q,[(-19,-14),(-14,-10),(-7,-9)],'c07544',.83)
 f([(-17,-3),(-16,-13),(-9,-18),(k,-17.45),(11,-17),(18,-10),(17.84,.06),(17.2,11.3),(9,17.58),(1+k,17.18),(-10,17.36+k),(-18,11),(-17,-3)],tone,1.95,seed=phase)
 if boy:
  f([(-17.7,-6),(-16.6,-15.3),(-10,-22),(-.6+k,-21.2),(9.8,-21.4),(14,-16.7),(16.8,-8.4),(8,-8.8),(-5,-8.7),(-17.7,-6)],'e5a334',1.94)
  f([(-18.2,-6.1),(-6,-8.8),(9,-8.1),(22.7+g,-9.3),(30+g,-9.7),(30+g,-5.2),(23.6,-5.2),(13,-5.5),(2,-7.7),(-18.2,-6.1)],'d0862d',1.45)
  f([(0,-20.5),(4,-18),(4,-13),(4,-9.6)],None,.64,'95632c')
  q.eye(-.43,-22.1,1.63,1.04)
  if phase==3:trail(q,[(-11,8),(-7,9)],'e0b18a',.89)
 elif june:
  f([(-17,4),(-24,-7),(-11,-21),(1,-19),(11,-18),(19,-12),(18,-1),(14,-4),(10,-7),(7,-11),(3,-6),(-6,-4),(-11,-4),(-13,1),(-14,5),(-17,4)],hair,1.54)
  q.eye(-14.8,6.3,1.27,1.4,Y)
 elif role=='driver' or (dead and role%4==1):
  edge(q,[(-18,-4),(-21,-15),(-14,-20),(12,-18),(18,-8),(25,-7),(23,-4),(3,-6)],'485770',1.45)
 elif role in ('red','rose','old','green'):
  c={'red':'59392f','rose':'5c3628','old':'dad4c1','green':'3b322e'}[role]
  if role=='rose':q.eye(-15,-5,9,13,c)
  if role=='old':
   for i in [-1,1]:O(*q(i*6+g,0),5*z,5*z,None,K,1*z)
  edge(q,[(-16,1),(-18,-11),(-8,-20),(8,-19),(18,-9),(13,-11),(7,-7),(3,-12),(-9,-6)],c,1.34)
 elif dead and role%4==2:
  f([(-17,2),(-23,-9),(-11,-21),(-4,-18),(6,-22),(19,-13),(17,-3),(12,-4),(8,-8),(6,-10),(-8,-3),(-12,-8),(-17,2)],'54443b',1.6)
 elif dead and role%4==3:
  q.eye(-9,-16,6.2,5.7,'4b3933');edge(q,[(-16,-4),(-16,-12),(-9,-18),(5,-18),(14,-11),(16,-4),(7,-8),(1,-4),(-8,-8)],'6b4f3e')
 elif dead:
  for i in [-9,-5,-1]:trail(q,[(i,-16),(i-1,-20)],K,.85)
 for j in [-1,1]:
  xx=j*5.75+g+.52;yy=h+j*.07
  if dead:
   q.eye(xx,yy,3.03,3.34,'605b50');q.eye(xx+.53,yy+.35,1.07,1.12,'cdc8a2')
  elif blink:trail(q,[(xx-1.7,yy),(xx+.3,yy+.54),(xx+1.9,yy-.22)],K,1.13)
  else:
   q.eye(xx,yy,1.48 if m=='oh' else 1.31,2.49 if m=='oh' else 2.23)
   if m in ('tense','sad'):trail(q,[(xx-2,yy-3.3+j*.73),(xx+2,yy-3.3-j*.73)],K,1.02)
  if june:
   for u in [0,1.86]:q.eye(xx+j*(2+u),yy+4-u*.22,.5,.48,'c7885d')
 if dead:
  q.eye(1+g,7,2.22,2.48,'4b3a32')
  if role%3==0:trail(q,[(-11,7),(-9,9),(-7,8)],'72614f',1)
 elif m=='sad':mouth(q,'tense',g,7)
 else:mouth(q,m,g+.2,6.65+h*.5)
 return q
def walkfeet(v,pace,span):
 # v in half steps, heel remains fixed while the hip passes it
 out=[]
 for i in (0,1):
  g=(v-i)%2
  if g<1:x=(.5-g)*span;y=0
  else:
   a=g-1;x=span*(-.5-a+2*e(a));y=-(9+pace*3)*sin(pi*a)**1.38
  out.append((x,y))
 return out
def person(x,y,z,t,role='h',d=1,act='idle',m='line',u=0,look=(1,0),tilt=0,travel=None,targets=None,down=0,shade=True,turn=None):
 dead=type(role)==int;june=role=='j';q=lambda a,b:(x+d*z*a,y+z*b)
 step=0;bob=0;running=0;v=0;slip=0
 seed=role if dead else 2 if june else 0
 if travel:
  start,dist,prog,pace=travel[:4]
  span=travel[4] if len(travel)>4 else 36 if pace else 25
  count=max(1,round(abs(dist)/(z*span)))
  sign=1 if dist>=0 else -1
  v=count*prog;d=sign;x=start+dist*prog
  amp=min(1,(1-prog)*count*2);running=pace*amp
  feet=walkfeet(v,pace,abs(dist)/z/count)
  bob=(2.8+pace*2.1)*sin(pi*v)**2
  step=sin(pi*(v-.5))*amp
  slip=amp*(5+pace*8)+2.7*step
 else:feet=[(-8.7,0),(10,0)]
 hold=t-t%2;breath=.7*sin(.09*hold+seed*3)
 if shade:sh(x,y,.94*z)
 hip=-44+bob+down;top=hip-35+breath+down*.41
 lean=slip+(4.5+1.8*sin(.1*hold+seed)if dead else 0)+down*.54
 if turn is not None:
  # A new sound. Keep both soles planted while the eyes lead the spine.
  assert dead and not travel
  gaze=e(turn,.01,.31)
  look=(d*(2-5.3*gaze),-.89*sin(pi*gaze))
  lean*=1-1.87*e(turn,.22,.89)
  top+=2.4*sin(pi*e(turn,.14,.91))
 col=('979478','666f8c','985c44','78617d','3e7778','906638','606445','716a5b','926674')[role%9] if dead else 'ddaa32' if june else '465373' if role=='driver' else '347b7b'
 col={'red':'ab5837','old':'8e7150','green':'447a5d','rose':'a65e79','plum':'795575'}.get(role,col)
 leg=3.65 if not dead else 3.28
 for j,(fx,fy)in enumerate(feet):
  a=q((j*2-1)*4,hip-1);c=q(fx,fy-1)
  knee=3.7 if not travel else 4.5+3.7*sin(pi*v)**2
  b=q((fx+(j*2-1)*4)/2+knee-fy*.75+down*.55,(hip+fy)*.5-1.6)
  twok(a,b,c,z*leg,'45332a'if j==0 else K,False)
  L([c,q(fx+8.8,fy-1.4+min(1,-fy*.1)*1.6)],K,z*(4.8 if june else leg))
  if june:L([q(fx,fy-1.65),q(fx+8,fy-1.8)],Y,z*2.9)
 shoulder=(lean,top+4)
 def arm(j):
  s=1 if j else -1
  start=q(lean+s*7,top+4)
  w=(lean+s*12+step*s*(22+running*7),top+35-abs(step)*(6+running*10))
  b=(lean+s*11+s*step*(12+running*6)-running*8,top+20-running*3)
  if dead:
   lift=sin(.107*hold+seed*2+j)+step
   b=(lean+14-10*s,top+8+lift*3+s*5)
   w=(lean+32-8*s,top+7+lift*6+s*8+4*(seed%3))
   if turn is not None:
    side=1-2*e(turn,.31+.13*j,.84+.16*j)
    arc=1-side*side
    b=(lean+(14-10*s)*side+10*s*arc,top+8+lift*3+s*5+(10-4*s)*arc)
    w=(lean+(32-8*s)*side+9*s*arc,top+7+lift*6+s*8+4*(seed%3)+(24-7*s)*arc)
  elif act in ('shrug','wave','wave2','point','reach','cover','throw','thumb','press','eat','sleep','run','shh')and(j or act in ('shrug','wave2','cover','thumb','sleep')):
   h=sin(hold*.32)
   c0,b0={'shrug':((29*s,2),(19*s,18)),'wave':((30+7*h,-28),(28,-3)),'wave2':((24*s+7*h,-22),(20*s,-5)),
    'point':((44,-6),(24,1)),'reach':((39,15),(22,19)),'cover':((13*s,-14),(20*s,8)),
    'thumb':((19*s,-6),(20*s,16)),'throw':((36,20),(22,17)),'press':((29,30),(18,13)),
    'eat':((9,-10),(22,13)),'sleep':((14*s,-6),(18*s,13)),'shh':((4,-9),(18,14)),'run':((30,6),(14,20))}[act]
   w=lerp(w,(lean+c0[0],top+c0[1]),u);b=lerp(b,(lean+b0[0],top+b0[1]),u)
  dest=q(*w)
  if targets and j in targets:
   dest=targets[j]
   a1,b1=start;a2,b2=dest;v1=a2-a1;v2=b2-b1;dist=max(.01,hypot(v1,v2))
   extra=min(14*z,sqrt(max(0,(20*z)**2-dist**2/4)))
   el=((a1+a2)/2-d*v2/dist*extra,(b1+b2)/2+d*v1/dist*extra)
  else:el=q(*b)
  twok(start,el,dest,3.97*z if not dead else 3.49*z,K if j else '392927')
  if act=='thumb' and u>.68:L([dest,(dest[0]+s*1.5*z,dest[1]-4.1*z)],K,z*2.58)
  return dest
 a0=arm(0);wd=(11.8+2.1*(seed%3)if dead else 11.45)
 P([q(lean-9.8,top-1),q(lean+9,top-.4),q(wd,hip+1.3),q(-wd,hip+.1)],col,K,1.87*z)
 if dead and role==0:
  L([q(lean-8,top),q(3,top+13),q(lean+6,top)],'cbc195',2*z);L([q(-10,hip-8),q(10,hip-9),q(3,hip-8),q(7,hip)],'ede1bb',1.9*z)
 if role=='h':
  L([q(-7,hip-11),q(5,hip-11),q(7,hip-3),q(-6.5,hip-3),q(-7,hip-11)],'255453',1.22*z)
  L([q(lean-5,top+1),q(lean+2,top+9),q(lean+6,top+1)],'b1d9c8',z)
 if june or role=='driver':
  L([q(lean-7,top),q(-5,hip-15),q(lean+7,top)],U,2.5*z)
  P([q(-5,hip-19),q(5,hip-19),q(5,hip-13),q(-5,hip-13)],W,K,.61*z)
 a1=arm(1)
 b=tilt+(.1*step-.045*running if travel else .017*sin(.11*hold+seed))
 if dead:b+=(-.18,.19,-.07,.29,-.22)[role%5]
 if turn is not None:b+=.32*sin(pi*e(turn,.07,.67))-.09*e(turn,.65,.94)
 bl=act=='sleep' or (not dead and (t+seed*8)%85 in (27,28,29))
 face=head(*q(lean+1,top-15.4),z,role,look,b,d,m,bl,(floor((hold+seed*9)/22)%4))
 return a0,a1,face
def cat(x,y,z,t,d=1,sit=False,blink=False):
 q=Cel(x,y,z,0,d);h='827d75';b='57504a';v=t*.30
 q.path([(-11,-10),(-29,-9),(-26,-24+7*sin(v*.3)),(-21,-25+7*sin(v*.3))],None,3.2,b)
 for j in range(4):
  a=j%2*2-1;r=(j//2)*2-1
  trail(q,[(a*8,-8),(a*9+(0 if sit else 4*r*sin(v)*a),-1 if sit else -1-3*max(0,a*r*cos(v)))],K,2.65)
 O(*q(0,-10.4),14*z,7.6*z,h,K,z*1.22)
 for a in [-8,-4,0]:trail(q,[(a,-17),(a+1,-13)],b,1.7)
 off=.77*sin(v*.46);c=Cel(*q(11,-19+off),z,.06*sin(v*.19),d)
 edge(c,[(-8,-1),(-9,-10),(-4,-6),(4,-6),(8,-10),(8,1),(4,6),(-3,6)],h,1.12)
 for j in [-1,1]:
  c.eye(3*j,-.3,1.23,1.76 if not blink else .36,Y);c.eye(3*j,-.3,.47,1.26 if not blink else .29)
  trail(c,[(4*j,2),(10*j,1)],K,.45)
 trail(c,[(-5,6),(5,6)],R,1.36);c.eye(2,7.6,1.34,1.29,Y)
