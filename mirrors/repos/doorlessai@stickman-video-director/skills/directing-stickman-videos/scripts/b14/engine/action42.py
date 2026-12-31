"""Non-looping two-person transfers, stair contacts and wheeled loads."""
from business42 import *
from motion42 import pulse
def pitch(q,t):
 f=t-q.start;b=f-q.cue;d=q.d;v=q.view
 stage_set(q,t)
 if q.count:crowd(q,t,horizon=151)
 # The target and the pitch use the same world-space grip. No duplicate prop.
 into=v=='toss';open_water=into and q.state=='open'
 release=0;end=21 if into else 16
 u=sat((b-release)/end);a=glide(b,(-17,.12),(-10,0),(-6,-.16),(0,.91),(4,1),(9,.84),(16,.51),(22,.27))
 ax=glide(b,(-19,120),(-11,104),(-6,68),(-3,112),(-1,146),(0,157),(3,164),(10,150),(21,114))
 ay=glide(b,(-19,144),(-11,148),(-6,129),(-3,122),(-1,100),(0,91),(4,122),(10,145),(21,160))
 arm=(world(q,ax),ay)
 hand=(world(q,glide(b,(-17,341),(3,352),(13,320),(16,318),(20,337),(26,352),(33,346))),
       glide(b,(0,151),(8,123),(16,107),(19,112),(24,145),(30,135)))
 # The catch follows the receiver's shoulders, then its elbow gives way.
 if not into:
  pose(q,f,t,world(q,373),213,1.49,-d,q.friend or ('j' if q.role!='j'else 'h'),'idle',8,hand=hand,
   gaze=(-2.17*d,-.38-1.32*sin(pi*u)),m='oh' if 15<b<23 else 'line',extra=5.76*pulse(b,16,20,21,29),weight=-3.93*pulse(b,15,19,20,31))
 elif not open_water:
  x=world(q,358);sh(x,213,1.86);item(q.other or 'bucket',x,168,3.37,t,state=1)
 if q.animal:cast_pet(q,t,world(q,235),208,1.35)
 pose(q,f,t,world(q,101),213,1.49,d,q.role,'idle',hand=arm,extra=4.7*pulse(b,-15,-7,-6,-1)+3.32*pulse(b,1,5,7,15),weight=-5.64*pulse(b,-13,-7,-5,-2)+7.41*pulse(b,-6,0,4,15),tilt=-.086*a,gaze=(2.15*d,-.44-1.52*sin(pi*u)))
 target=(358,164 if open_water else 156) if into else (318,107)
 if b<0:w=arm
 elif b>=end and not into:w=hand
 else:w=(world(q,mix(157,target[0],u)),mix(91,target[1],u)-(57 if into else 54)*4*u*(1-u))
 if b<end or not into:
  angle=-.19*(1-e(b,-6,0))+sin(pi*u)*.32+(2*pi*u if q.prop in ('coin','ball','key','apple','fish','ring')else 0)
  if b<0 or (b>=end and not into):held(q.prop,w,1.4,t,angle,0,q.label,d)
  else:
   dx,dy=rot(*grip(q.prop),angle)
   item(q.prop,w[0]-dx*1.4*d,w[1]-dy*1.4,1.4,t,angle,0,q.label,d)
 if into:
  if open_water:
   if b>=end and q.prop in ('boat','duck','raft','ring','cork','bottle'):
    item(q.prop,world(q,358+(b-end)*1.16),164+1.1*sin(t*.19),1.4,t,.099*sin(t*.12),0,'',d)
   waves(world(q,202) if d==1 else -69,170,347,181,t,is_dark(q))
   B(world(q,194)-7,161,14,166,'9d815a',K,1.17)
   for j in range(4):
    x=world(q,210+j*72)
    L([(x,170),(x+d*21,171+2*sin(t*.1+j)),(x+d*53,170),(x+d*73,170)],'b5d9cd',1.55)
  if b>=end-2:
   x=world(q,358)
   for i in (-1,0,1):
    age=sat((b-end+2)/13)
    if 0<age<1:D(x+i*28*age,(164 if open_water else 132)-46*sin(pi*age)+4*i,3*(1-age)+.6,'98c4c9',K,.7)
   if end-2<=b<end+6:flash(x,163 if open_water else 123,.53)
 elif end<=b<end+5:flash(w[0]-d*18,w[1]-11,.51)
def step_age(n):
 return min(13.1,(n-3)/7)
def staircase(q,t):
 f=t-q.start;d=q.d;up=q.view=='stairs'
 stage_set(q,t)
 rate=step_age(q.n)
 progress=min(7,max(0,(f-1)/rate));s=int(progress);r=progress-s
 drop=-11.2 if up else 11.2
 def floor(i):return (219 if up else 146)+max(0,min(6,i))*drop
 def wx(i):return world(q,119+34*i)
 for i in range(-5,14):
  x=wx(i);y=floor(i)
  B(x-17,y,34.8,232,'606759'if is_dark(q)else '94856a',K,1.11)
  B(x-18,y,36,4.25,'d9b875'if is_dark(q)else 'edca82',K,1.07)
  L([(x-12,y+2),(x+4,y+2)],'ffe6ac',.94)
 # Place the handrail on the far stringer, never across the pet's eyes.
 for j in (0,3,6):
  x=wx(j)-16*d;L([(x,floor(j)),(x,floor(j)-48)],'484e47',3.75)
 rail=[(wx(-5),floor(0)-48),(wx(0)-16*d,floor(0)-48),(wx(6)-16*d,floor(6)-48),(wx(13),floor(6)-48)]
 L(rail,K,5.07);L(rail,'9a6543',3.16)
 def mark(i):
  if i<0:return wx(0)-d*15,floor(0)
  if i>6:return wx(6)+d*15,floor(6)
  return wx(i),floor(i)
 # Each arc owns a single moving foot, the other stays glued to its tread.
 def foot(j):
  if s>=7:return *mark(6+j),0.,0.,True
  if s%2==j:return *mark(s),0.,0.,True
  ax,ay=mark(s-1);bx,by=mark(s+1)
  u=glide(r,(0,0),(.14,.005),(.51,.55),(.82,.965),(1,1))
  y=glide(r,(0,ay),(.12,ay-6),(.31 if up else .21,min(ay,by)-9),(.73,by-7 if up else ay-8),(.97,by),(1,by))
  return mix(ax,bx,u),y,.34*sin(2*pi*r),sin(pi*r),r<.02 or r>.98
 start=mark(s-1);next0=mark(s);last=mark(s+1)
 hip=pair(pair(start,next0,.59),pair(next0,last,.59),r-.045*sin(2*pi*r))
 x,y=hip;z=1.10
 a=mot.steps.sample('front',q.role,31)
 a.x=x;a.y=y;a.d=d;a.z=z;a.feet=[foot(0),foot(1)]
 a.bend=4.25+2.15*sin(pi*r)**2+1.4*(not up)
 a.h=-1.04*cos(2*pi*r);a.v=progress
 a.power=e(progress,-.12,.5)*(1-e(progress,5.87,7))
 a.lean=(4.52 if up else 1.71)*a.power;a.tilt=(-.047 if up else .093)+.021*sin(progress*pi+.62)
 a.arm=.78*cos((progress-.09)*pi)*a.power;a.trail=.78*cos((progress-.21)*pi)*a.power
 a.gaze=(d*2.08,-.96 if up else 1.61)
 _,hand,_=actor42.actor(a.k,t,q.role,q.mood,pose=a,carry=bool(q.prop))
 if q.prop:held(q.prop,hand,1.09,t,a.trail*.08,0,q.label,d)
 if q.animal:
  v=progress-2.15
  k=math.floor(v)
  h=v-k
  cast_pet(q,t,mix(wx(k),wx(k+1),e(h,.13,.96)),mix(floor(k),floor(k+1),h)-14*sin(h*pi),1.07,False,1)
def hauler(q,t):
 f=t-q.start;b=f-q.cue;d=q.d;v=q.view
 stage_set(q,t)
 if q.count:crowd(q,t,horizon=150)
 lead=world(q,240 if v=='push' else 346)
 a=mot.sample('walk',q.role,f,q.n,d,lead,209,1.35)
 a.lean+=3.46*a.power if v=='push'else 1.2*a.power
 a.bend+=2.1*a.power
 a.gaze=(2.24*d,.91)
 if v=='tow':
  # Link object lags a taut rope, then rolls on as the actor settles.
  near=actor42.actor(a.k,t,q.role,q.mood,pose=a,carry=True)[1]
  bodyx=a.x-d*((74 if p.tall else 132)-9*e(f,q.n-17,q.n-4));y=190
  L([near,(a.x-23*d,near[1]+12),(bodyx+29*d,y-16)],K,2.9)
  L([near,(a.x-23*d,near[1]+12),(bodyx+29*d,y-16)],'e1bb73',1.38)
 else:
  # The hand tracks the handle. Only the chassis and wheels absorb the bump.
  grip0=(a.x+(32 if p.tall else 41)*d,128)
  actor42.actor(a.k,t,q.role,q.mood,pose=a,wrist=grip0)
  bodyx=a.x+(72 if p.tall else 102)*d;y=190
  L([grip0,(bodyx-(37 if p.tall else 49)*d,128),(bodyx-(28 if p.tall else 39)*d,y+2)],K,5.1)
  L([grip0,(bodyx-(37 if p.tall else 49)*d,128),(bodyx-(28 if p.tall else 39)*d,y+2)],'7b8880',2.93)
  D(*grip0,3.21,K)
 span=0.64 if p.tall else 1.0
 bounce=3.7*pulse(b,-4,0,1,6);y-=bounce
 sh(bodyx,y+18,2.03)
 for i in (-1,1):
  x=bodyx+i*32*span;D(x,y+12,8.27,'4e5856',K,1.08)
  ang=bodyx/8.26
  L([(x+j*5.6*cos(ang),y+12+j*5.6*sin(ang))for j in (-1,1)],'cecca9',1.91)
  D(x,y+12,2,Y,K,.81)
 B(bodyx-51*span,y,102*span,6,'627773',K,1.43)
 if q.animal:cast_pet(q,t,bodyx+(18*d if q.prop else 0),y-1,1.61)
 if q.prop:
  z=1.51 if q.animal else 2.12
  item(q.prop,bodyx-(23*d if q.animal else 0),y-z*height(q.prop),z,t,.013*bounce,0,q.label,d)
 B(bodyx-46*span,y-10,92*span,12,'bc6039',K,1.41)
 for i in (-1,1):
  B(bodyx+i*46*span-2,y-33,4,35,'728683',K,1.16)
