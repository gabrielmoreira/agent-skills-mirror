"""Rough contour cels on held poses, contact-space stride and arms."""
from set40 import *
from cels39 import curved,ink
import cast40
class Stage:
 def __init__(self):self.set('default',0,1)
 def set(self,key,f,n):
  self.key=key;self.f=f;self.u=f/max(1,n-1);self.n=n
  self.anchor=0
  self.draw=(f//2)
st=Stage()
def stroke2(a,b,c,w,col=K,bias=1,fold=False):
 # two slightly bowed, pressure-shaped pulls with one continuous elbow contour
 trace=[a]
 for j,((x,y),(h,k)) in enumerate([(a,b),(b,c)]):
  dx=h-x;dy=k-y
  bulge=(.034 if j else -.027)*bias
  for u in (.26,.61,.84,1):
   sag=4*u*(1-u)*bulge
   trace.append((x+u*dx-dy*sag,y+u*dy+dx*sag))
 if fold and (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])<0:
  ink(trace[:5],w,col,.83*bias);ink(trace[4:],w*.97,col,-.75*bias)
 else:ink(trace,w,col,.83*bias)
def cloth(q,dx,top,hip,wd,co,n,z):
 # a tucked waist, asymmetric hem and a seam at the far shoulder
 pts=[(dx-8.5,top+.6),(dx-3,top-.7),(dx+6,top-1),(dx+8.9,top+.3),
  (dx+9.1,top+12),(wd-.6,hip-7),(wd+.6,hip+1.2),(wd*.55,hip+1.5),(2,hip+2.35+.42*n),(-wd,hip+1.08),
  (-wd+.35,hip-5),(dx-8.5,top+8.1),(dx-8.5,top+.6)]
 path=[q(x,y)for x,y in curved(tuple(pts))]
 P(path,co,None);ink(path,z*1.61,K,n)
def face41(x,y,z,role,look,a,d,m,blink,phase):
 dead=type(role)==int;j=role=='j';t=st.u
 # Four held head revisions, with a jaw line more pronounced on the turning cheek.
 q=Cel(x,y,z*.967,a,d);f=q.path
 g=d*look[0];h=look[1];s=[-.47,.55,-.19,.12][phase%4]
 if dead:
  c=('a8ab94','999c8c','9eaba3','aaa795','abaa92')[role%5]
 elif j:c='ffedd8'
 else:c='fffaf0'
 if j:q.eye(-12,-16,8.2,8.1,K);q.eye(-12,-16,7.1,6.8,'a05433')
 f([(-17.3,-2),(-16.8,-11.5),(-10,-17.9),(-.6,-17.62+s),(10.6,-17.4),(17.52,-11.2+s),(17.73,0),(17.7,10.5),(10.4,17.8),(.3,17.24),(-10,17.6+s),(-17.97,10.7),(-17.3,-2)],c,1.84,seed=phase)
 if role=='h' and st.key=='round':
  f([(-17,1),(-18,-12),(-11,-21),(-1,-22),(11,-21),(17,-13),(18,1),(11,2),(8,1),(7,-6),(-7,-6),(-8,1),(-17,1)],'e5a333',1.75)
  trail(q,[(0,-21),(0,-7)],'9c6333',.89);trail(q,[(-10,0),(8,0)],'674739',1.35);q.eye(0,-22,1.61,1.15)
  return q
 if role=='h':
  tilt=(1.35 if m=='tense' else -.26)*.29
  f([(-17.62,-5.8),(-16.9,-15),(-10.3,-21.8),(-.22,-22.06),(9.2,-22.5),(15.1,-16.15),(16.77,-8.04),(8.9,-9.52),(-7.51,-9.68),(-17.62,-5.8)],'e9aa39',1.88)
  f([(-17.1,-5.91),(-6.81,-9.86),(4.3,-8.92),(16.5,-8.52),(22,-8.41),(32+g,-7.15),(28.7+g,-4.93+tilt),(22.1,-3.23),(11.3,-7.73),(6.12,-7.07),(-3,-7.8),(-12.6,-6.63),(-17.1,-5.91)],'cc7e2e',1.57)
  f([(-.12,-21.22),(4,-18),(5,-11),(4.05,-9.05)],None,.65,'997037');q.eye(0,-22,1.7,1.07)
 elif j:
  f([(-16.5,4),(-22.72,-11),(-11,-21),(-.25,-19.52),(11,-19),(19,-12),(17.56,-1),(14,-4),(10,-6.07),(7.28,-11.38),(1.78,-5.7),(-6,-3.4),(-12,-3.93),(-14.3,-.84),(-14.45,3.1),(-16.5,4)],'9f502e',1.67)
  q.eye(-14,6,1.36,1.47,Y)
 elif role=='driver' or (dead and role%4==1):
  edge(q,[(-17.2,-3),(-19,-14),(-9,-20),(11,-19),(17,-7),(25,-6),(24,-4),(10,-6),(-5,-5)],'566d83',1.48)
 elif role=='old':
  for i in [-1,1]:q.eye(5.75*i+g,h,5.42,5.47,K);q.eye(5.75*i+g,h,4.67,4.79,c)
  edge(q,[(-17,1),(-17,-13),(-8,-19),(11,-16),(16,-9),(12,-10),(5,-13),(0,-8),(-12,-7)],'e0d4bd',1.42)
 elif role in ['red','green','rose','plum'] or (dead and role%4 in (2,3)):
  hair={'green':'41352b','plum':'47312b','rose':'6d392f','red':'894636'}.get(role,'564134')
  if role=='rose' or dead and role%4==3:q.eye(-14,-13,7,8,hair)
  f([(-16,2),(-24,-12),(-12,-22),(-2,-18),(7,-21),(19,-17),(17,-2),(12,-5),(7,-9),(5,-11),(-3,-7),(-8,-10),(-11,-8),(-13,-5),(-15,-1),(-16,2)],hair,1.55)
 elif dead:
  for l in [-7,-3,1]:trail(q,[(l,-17),(l-1.4,-20.8)],K,.94)
 for i in [-1,1]:
  xx=g+5.56*i;yy=h+i*.12
  if blink:trail(q,[(xx-1.8,yy-.23),(xx,yy+.2),(xx+1.91,yy-.4)],K,1.14)
  elif dead:
   q.eye(xx,yy,2.4,2.73,'4b4941');q.eye(xx+.32*g,yy+.28,.89,.967,'d3cea9')
  else:
   q.eye(xx,yy,1.44,2.76 if m in ('oh','wide')else 1.37 if m=='squint'else 2.28)
   if m in ('tense','squint','sad'):trail(q,[(xx-2.12,yy-3.48+i*.8),(xx+2,yy-3.7-i*.71)],K,.89)
  if j:
   for v in (0,1.7):q.eye(xx+i*(2.1+v),yy+4-v*.3,.43,.42,'c57548')
 if dead:
  q.eye(g,6.61,1.6,1.94,'44332e')
  if role%3==0:trail(q,[(-11,7),(-10,9.25),(-7.96,8)],'756657',.85)
 elif m=='wide':q.eye(g,6.7,2.2,2.83)
 elif m=='squint':mouth(q,'line',g-1,7.03)
 else:mouth(q,'tense'if m=='sad' else m,g,6.68+h*.45)
 return q
def stepfeet(v,span,pace,lean):
 # The stance heel stays at the same world coordinate during the support interval.
 out=[]
 for j in range(2):
  x=(v-j)%2;plant=.9 if pace else 1.095
  if x<plant:
   out.append(((plant*.5-x)*span,0,0))
  else:
   a=(x-plant)/(2-plant);arc=sin(pi*a)
   out.append(((plant*.5-x+2*e(a,.04,.995))*span,-(8.68+6.7*pace)*arc**1.3*(1+.24*cos(pi*a)),arc*(-.68+1.13*a)))
 return out
def pulse(u,at=0,b=.19,c=.51,end=.9):
 return e(u,at,b)*(1-e(u,c,end))
def approach_steps(v,track,x,y,z,d,amp,pace,style):
 # Sample projected floor marks only at touchdown, hold through support.
 leg=[]
 for i in (0,1):
  phase=(v-i)%2; support=.86 if pace else 1.08
  planted=v-phase+.46*support
  u=sat((phase-support)/(2-support));s=2*i-1
  x1,y1,z1=track(planted);x2,y2,z2=track(planted+2)
  w=5.4+.42*(style%5)
  xf=x1+s*d*w*z1;xt=x2+s*d*w*z2
  yf=y1+.97*i*z1;yt=y2+.97*i*z2
  arc=sin(pi*u);lat=e(u,.02,.97);lon=e(u,.06,.975)
  a=d*(xf+(xt-xf)*lat-x)/z+s*arc*(2.74+style%3)
  b=(yf+(yt-yf)*lon-y)/z
  a=max(-18,min(a,18))
  b=max(-14,min(b,12))-(12+2*(style%4))*arc**1.18
  leg.append((a*amp+s*7.1*(1-amp),b*amp,-arc*.78*amp))
 return leg
def person(x,y,z,t,role='h',d=1,act='idle',m='line',u=0,look=(1,0),tilt=0,travel=None,targets=None,down=0,shade=True,turn=None,gait=None,depth=0,weight=0,pose=None,track=None,shuffle=None,seated=False):
 dead=type(role)==int;june=role=='j'
 seed=role if dead else 1 if june else sum(map(ord,role))%9
 k=st.key;tm=st.u;hold=(t//2)*2;v=0;run=0;step=0;lift=0;slip=0
 if travel:
  start,dist,prog,pace=travel[:4]
  span=travel[4] if len(travel)>4 else (48+seed%4*2 if pace else 26+seed%4)
  count=max(1,round(abs(dist)/z/span))
  x=start+dist*prog;d=1 if dist>=0 else -1
  v=count*prog
  gait=(v,abs(dist)/z/count,pace,min(1,max(0,(1-prog)*count*1.46)))
 if gait:
  v,span,pace,amp=gait;run=pace*amp
  feet=stepfeet(v,span,pace,0)
  lift=(2.62+pace*5.04)*cos(pi*(v-.09))**2*amp
  step=-cos(pi*(v-.01))*amp
  if amp<1:feet=[(fx*amp+(1-amp)*(-7+15*i),fy*amp,toe*amp)for i,(fx,fy,toe)in enumerate(feet)]
  slip=(3.03+pace*(7.5+seed*.37))*amp+step*1.76
 else:feet=[(-7.1-seed%4,0,0),(8.2+seed%3,0,0)]
 if track and gait:
  feet=approach_steps(v,track,x,y,z,d,amp,pace,seed)
  slip=(6.25+step*(2.32+seed%3*.43))*amp
  lift*=.75 if not dead else .57
 if shuffle:
  start,delta,u=shuffle;x=start+delta*u
  # Slide a shoe only while it's lifted. The other one remains planted.
  for index in (0,1):
   a=(index if delta*d<0 else 1-index)
   p0=sat((u-a*.42)/.58);air=sin(p0*pi)
   fx,_,_=feet[index];feet[index]=(fx+(e(p0)-u)*d*delta/z,-6*air,-.32*air)
  down+=1.45*(sin(2*pi*u)**2)
  weight+=2*d*(1 if delta>0 else -1)*sin(2*pi*u)
 if seated:feet=[(15,0,0),(26,0,0)]
 if pose:weight+=pose[0];down+=pose[1];tilt+=pose[2]
 q=lambda a,b:(x+d*z*a,y+z*b)
 if shade:sh(x,y,.8*z)
 for j,(fx,fy,_) in enumerate(feet):
  if (fy==0 or (track and abs(_)<.00001)) and z>.67:O(*q(fx+(1 if track else 4),fy+.6),6.2*z,.63*z,'72604c')
 top0=(-28 if seated else -44)-lift+down
 hip=top0
 top=hip-34+down*.34+.54*sin(.093*hold+seed*3)
 lean=slip+((3.68+seed%4)+.8*sin(.073*hold+seed) if dead else -.42)+down*.39+weight
 if turn is not None:
  lead=e(turn,0,.31);look=(d*((-1.19-2.82*lead) if k=='after' else (2-5.24*lead)),-.81*sin(pi*lead));lean*=1-1.94*e(turn,.17,.96);top+=2.28*sin(pi*e(turn,.12,.9))
  tilt+=.27*sin(pi*e(turn,.03,.72))-.075*e(turn,.62,.95)
 if act=='shrug':top-=3.33*u
 if k in ('again','hear','swallow') and dead:lean-=5.35
 if k in ('night','pillow','extra','endface','answer2','final','thin','together','meet','reason') and not gait and down>=1:
  blend=sat(down/18)
  feet=[(fx*(1-blend)+blend*(13+11*i),fy,fl)for i,(fx,fy,fl)in enumerate(feet)]
 co=('979671','64728b','a86a4e','836276','467e83','956e44','64734e','797368','9c687f')[seed%9] if dead else {'red':'b4563a','old':'857866','green':'478076','rose':'ad6378','plum':'836584','driver':'547392','j':'e2ac36'}.get(role,'328989')
 for j,(fx,fy,toe) in enumerate(feet):
  knee=3.5+2.6*run+max(0,-fy)*.75+down*.52+(1 if j else -1)*1.26
  if gait:knee+=amp*(2 if j else -2)*sin(pi*v)
  if depth:knee*=1-.62*depth
  a=q((j*2-1)*3.51,hip-1);c=q(fx,fy-1.51)
  b=q((fx+(j*2-1)*3.2)/2+knee,(hip+fy)*.51-2.2-1.95*abs(toe))
  if track:
   s=j*2-1
   b=q(fx*.36+s*(4.9-1.3*step+abs(toe)*4.1)+1.66*step,(hip+fy)*.54-2.9*abs(toe))
  if seated:
   b=q(16+7*j,hip+1.6*j);c=q(fx,-1.51)
  stroke2(a,b,c,z*(3.19 if dead else 3.48),'42322e'if j==0 else K,1-2*j)
  toeend=q(fx+(8.4-.9*depth)*cos(toe),min(-1.65,fy-1.65+8.53*sin(toe)))
  if track:toeend=q(fx+(.91+s*4.3)*cos(toe),fy-1.57+5.7*toe+(.92 if k!='round' else -.67))
  L([c,toeend],K,z*(4.43 if june else 3.57))
  if june:L([q(fx,fy-2.05),(toeend[0],toeend[1]-z*.6)],Y,z*2.67)
 def arm(j):
  s=2*j-1;origin=q(lean+s*6.49,top+4)
  swing=-s*step
  hand=(lean+s*10+swing*(18+10*run),top+35-abs(step)*(5+run*15)-run*6)
  elbow=(lean+s*11+swing*12-10*run,top+20-abs(step)*5)
  if dead:
   arc=sin(.097*hold+seed*1.3+j);ht=seed*7%15+(3 if j else -2)
   side=1 if turn is None else 1-2*e(turn,.29+.11*j,.81+.17*j)
   reach=1-(1-side*side)*.34
   hang=(1-side*side)
   elbow=(lean+(11-7*s)*side+9*hang*s+step*6*s,top+8+ht*.47+s*4+arc*2.4+11*hang)
   hand=(lean+(27-7*s)*side*reach+10*hang*s+step*10*s,top+5+ht+4.9*s+arc*3.11+step*s*4+19*hang)
   if seed%3==2 and j==1:elbow=(lean+10,top+16);hand=(lean+11+side*(7+step*16),top+30-6*abs(step))
   if seed==0 and k in ('again','hear','swallow','after'):
    elbow=(lean+(4-6*s)*side,top+13+4*s+6*hang)
    hand=(lean+(18-9*s)*side+4*s,top+14+12*s+7*hang+2*arc)
  elif act!='idle' and (j or act in ('shrug','wave2','cover','thumb','sleep')):
   h=sin(.31*hold)
   poses={'shrug':((33*s,2),(20*s,17)),'wave':((26+7*h,-27),(27,-6)),'wave2':((25*s+6*h,-21),(21*s,-4)),
    'point':((43,-6),(22,-1)),'reach':((38,13),(23,18)),'cover':((13*s,-14),(19*s,8)),
    'thumb':((18*s,-5),(23*s,13)),'throw':((37,17),(23,17)),'press':((27,27),(15,19)),
    'eat':((8,-10),(21,11)),'sleep':((12*s,-6),(16*s,13)),'shh':((4,-9),(14,15)),'run':((31,6),(11,20))}
   if act in poses:
    w,b=poses[act];r=u
    if j==0 and act in ('cover','thumb','shrug'):r=e(u,.15,1)
    hand=lerp(hand,(lean+w[0],top+w[1]),r);elbow=lerp(elbow,(lean+b[0],top+b[1]),min(1,r*1.21))
  if track:
   thrust=.5+.5*s*cos(pi*(v-.11)+.08*(seed%5))*run
   if dead:
    ht=(seed*7)%16+2
    elbow=(lean+s*(11+ht*.39+2*thrust),top+15+ht*.49-8*thrust)
    hand=(lean+s*(8+ht*.44+4*thrust)-3*d,top+10+ht+6*s-15*thrust)
    if (seed+s)%4==0:hand=(lean+s*(21-11*thrust),top+32-5*thrust)
   else:
    elbow=(lean+s*(12+5*thrust+seed%4),top+21-7*thrust)
    hand=(lean+s*(18-16*thrust)+2.5*step,top+31-25*thrust+2*sin(seed+v))
  dest=q(*hand);bend=q(*elbow)
  if targets and j in targets:
   dest=targets[j];a,b=origin;xx,yy=dest;dx=xx-a;dy=yy-b;dist=max(.07,hypot(dx,dy));extra=min(15*z,sqrt(max(0,(21*z)**2-dist**2/4)))
   bend=((a+xx)*.5-s*d*dy*extra/dist,(b+yy)*.5+s*d*dx*extra/dist)
  stroke2(origin,bend,dest,(3.32 if dead else 3.65)*z,K if j else '3d2b29',-s,track is not None)
  if act=='thumb'and u>.66:
   xx,yy=dest;L([(xx+4.86*s*d*z,yy+.52*z),dest,(xx-.52*s*d*z,yy-5.23*z)],K,3.02*z)
  return dest
 rear=arm(0);wd=10.52 if not dead else 10.07+1.38*(seed%4)
 cloth(q,lean,top,hip,wd,co,(hold//21+seed)%3-1,z)
 if dead and seed==0:
  L([q(lean-7,top),q(3,top+13),q(lean+6,top)],'dbcb9e',2*z);L([q(-10,hip-8),q(10,hip-9),q(3,hip-8),q(7,hip)],'efe2bb',1.83*z)
 if role=='h' and k=='round':
  L([q(lean-7,top+1),q(6,hip-11),q(-8,hip-11),q(lean+7,top+1)],'c1dfc7',2*z)
 elif role=='h':
  L([q(-6,hip-10),q(4,hip-10),q(4,hip-3),q(-6,hip-3),q(-6,hip-10)],'2f6264',.97*z)
  L([q(lean-6,top+1),q(lean+2,top+9),q(lean+6,top+1)],'bde2cc',z)
 if june or role=='driver':
  L([q(lean-7,top),q(-5,hip-15),q(lean+7,top)],U,2.27*z)
  P([q(-5,hip-19),q(5,hip-19),q(5,hip-13),q(-5,hip-13)],W,K,.65*z)
 near=arm(1)
 b=tilt+(.089*step-.065*run if gait else .013*sin(.113*hold+seed))
 if dead:b+=(-.22,.16,-.09,.25,-.13)[seed%5]
 blink=act=='sleep' or (not dead and (t+seed*8)%97 in (27,28,29))
 if pose and len(pose)>3:blink=pose[3]
 face=face41(*q(lean+.77,top-15.49),z,role,look,b,d,m,blink,(hold//21+seed)%4)
 return rear,near,face
