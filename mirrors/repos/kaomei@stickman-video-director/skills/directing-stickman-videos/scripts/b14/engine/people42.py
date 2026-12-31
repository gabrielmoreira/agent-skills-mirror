"""Blocking and acting. World targets keep a passed object at one wrist until release."""
from interiors42 import *
from line41 import person
import actor42
from film42 import glide
import depth41
import motion42 as mot
from motion42 import performance
from pen import pair
SECONDARY=('old','rose','driver','red','green','plum','j')
def world(q,x):return 240+q.d*(x-240)
def gain(q,f,late=0):
 return e(f,q.cue-8+late,q.cue+3+late)
def pose(q,f,t,x,y,z,d=None,role=None,act=None,late=0,u=None,hand=None,m=None,prop='',gaze=None,extra=0,tilt=0,**kw):
 b=f-q.cue-late;look,a,mm,down,blink=performance(q,f,1,late)
 d=q.d if d is None else d
 if d!=q.d:look=(-look[0],look[1])
 if role is None:role=q.role
 if act is None:act=q.act
 if u is None:u=glide(b,(-13,0),(-8,.02),(0,.94),(2,1.036),(6,.979),(11,1))
 if act in ('wave','wave2','thumb','shrug','cover','shh','throw'):
  u*=1-.81*e(b,15,27)
 rear,near,face=person(x,y,z,t+late,role,d,act,m or mm,u,gaze or look,a+tilt,down=down+extra,targets={1:hand}if hand else None,pose=(0,0,0,blink),**kw)
 if prop:held(prop,near,z*.92,t,.054*sin(.073*t),gain(q,f),q.label,d)
 return rear,near,face
def columns(q,t):
 c=SITES[q.place][3]
 x=-12 if q.d>0 else 441
 B(x,-52,51,338,c,K,2.2);B(x+4,-41,8,320,'8f866c',None)
 B(x-4,205,59,49,'594c40',K,1.44)
def crowd(q,t,n=None,full=False,horizon=151):
 """Sort by planted ground. Look and shift in sequence from the source of a sound."""
 n=q.count if n is None else n
 f=t-q.start
 order=[]
 wave=q.seed%7
 for i in range(n):
  layer=i%3 if n>=6 else i%2
  rank=i//3 if n>=6 else i//2
  slots=math.ceil((n-layer)/(3 if n>=6 else 2))
  y=horizon+layer*(15 if full else 10)+4.1*sin(i*5.71+wave)
  x=(rank+.5)*396/slots+44
  if q.view=='queue':
   x=(205 if q.animal else 97)+(227 if q.animal else 304)*(i/max(1,n-1))**.91+6.15*sin(i*2.8);y=182-i*2.84+5*sin(i*1.34);layer=(y-139)*.036
  elif full:x+=(-25,16,-4)[layer]+13.4*sin(2.11*i+wave)
  else:
   x=30+420*((i*5.61803398875+.12)%1)
   if 174<x<307:x+=(-69 if x<240 else 81)
  if q.view=='rescue' and q.friend:
   # Leave clean sky behind the child and the receiving hands.
   x=(257+184*(i/max(1,n-1))+5.1*sin(1.317*i) if n<=7 else 233+((x-30)*.529)+4*sin(1.37*i))
  if n==1:x=371
  if n==2:x=389 if i else 254 if q.view=='rescue' and q.friend else 84
  scale=((.79+.21*layer) if full else (.54+.095*layer))*(.91+.16*sin(i*1.73+.61)**2)
  y+=11*full
  j=(i*11+q.seed)%19
  kind=j if q.people=='undead' or (q.people=='mixed' and i%3==0) else SECONDARY[(i*3+wave)%7]
  if isinstance(kind,str):
   pool=[r for r in SECONDARY if r not in (q.role,q.friend,'j')]
   kind=pool[(i+wave+(i//len(pool))*2)%len(pool)]
  dx=-q.d if q.view=='queue' or x>240 else q.d
  if q.people=='undead'and q.view in ('run','dash','sneak'):dx=q.d
  lag=(i*7+6)%17+int(.023*abs(x-240))-3
  if q.view=='queue':lag=i*3
  order.append((y,world(q,x),scale,kind,dx,i,lag))
 for y,x,z,r,d,i,lag in sorted(order):
  b=f-q.cue-lag;walk=e(b,-15,-1);dead=isinstance(r,int)
  if q.view=='door' and q.state=='closed' and q.act=='wave' and not dead:
   # Stage the departing line in depth. The last visitor pauses and turns.
   cross=(-1,1,1,-1,1)[i%5]*q.d
   stride=z*(1.22+.22*(i%4))
   terminus=max(10,q.cue+15)
   start=world(q,107+267*(i/max(1,n-1))) if n<=7 else x
   if n<=7:cross=(-1 if i<.5*n else 1)*q.d
   if i==n//2:
    person(start+(q.d*9),y-8,z,t+11*i,r,q.d,'wave','smile',e(f,1,8)*(1-e(f,15,28)),(1,-1),.09,shuffle=(start,q.d*9,e(f,2,16)))
   else:
    dist=terminus*stride
    person(start,y-8,z,t+11*i,r,cross,'idle','line',0,(2*cross,-.6),.03,travel=(start,cross*dist,min(1,(f+i%4)/terminus),0))
   continue
  delta=d*z*(6.1+3.44*(i%3))
  if q.view=='queue' and i%2==1:delta*=.58
  wobble=1.6*math.sin(.074*(t//2)+i*7)
  act=('idle','shh','point','reach','cover','wave','shrug','idle','idle','thumb')[(i*3+wave)%10]
  u=e(b,-4,4)*(1-.7*e(b,11,23))
  if dead:
   turn=e(b,1,26) if q.state=='turn' and i%3!=1 else None
   act='idle'
  else:turn=None
  gaze=d*(-1.12+3.7*e(b,-6,-3))
  mood=('oh','line','tense','wide','soft')[i%5] if b>2 else 'line'
  person(x,y,z,t+13*i,r,d,act,mood,u,(gaze,-.48+.76*sin(i)),.047*wobble-.065*u,
   shuffle=(x-delta,delta,walk) if i%4!=3 else None,turn=turn,down=1.5+1.13*cos(i*2.31)+.91*u,weight=wobble)
def partner(q,t,x,y,z=1.39):
 f=t-q.start
 pose(q,f,t,x,y,z,-q.d,q.friend,'point' if q.act=='idle' else 'idle',7,m='oh' if q.mood=='wide'else 'line',gaze=(-2.1*q.d,.7))
def cast_pet(q,t,x,y,z=1.5,moving=False,sign=-1):
 if not q.animal:return
 f=t-q.start;u=gain(q,f,4)
 d=q.d*sign
 if moving:
  x+=d*(e(f,0,q.n-3)-1)*z*36
  moving=1-e(f,.69*q.n,q.n-4)
 jaw=play_pet(q.animal,x,y,z,t,d,moving,1.1*u,f)
 in_mouth(jaw,q.pet_prop,t,z,d)
def motion_anchor(q):
 v=q.view
 if v in ('away','toward'):anchor=world(q,263 if v=='away' else 290)
 elif v=='dash':anchor=world(q,489)
 elif v in ('kneel','lunge'):anchor=world(q,202)
 elif v in ('run','sneak'):anchor=world(q,318 if not q.friend else 275)
 elif v=='brake':anchor=world(q,272 if not q.friend else 226)
 else:anchor=world(q,263 if not q.friend else 213)
 if q.x is not None:anchor=q.x
 return anchor
def priority(q,t):
 f=t-q.start;d=q.d;v=q.view
 if v in ('away','toward'):
  cx=world(q,257 if v=='away'else 213)
  depth41.tunnel(20 if is_dark(q)else 5,t,cx,102,exit=q.label or word(q,'EXIT >','出口 >'))
  if q.place=='aquarium':
   for side in (-1,1):
    for k in (.49,.87,1.32):
     x=cx+side*179*k
     P([(cx+side*179*a,102+y*a)for a,y in [(k*.81,-52),(k*1.12,-52),(k*1.12,61),(k*.81,61)]],'618f94','36595e',1.1)
     fish(Cel(x+sin(.048*t)*2,102+6*cos(t*.061+x),k*.95,.046,side),t,'f2ac56')
 else:
  stage_set(q,t)
  if q.count:crowd(q,t,horizon=165)
 anchor=motion_anchor(q)
 if q.friend:
  if v in ('brake','run','sneak','carry','walk')and q.friend in ('h','j'):
   a=mot.sample(v,q.friend,f,q.n,d,anchor+93*d,185,1.06,6)
   actor42.actor(a.k,t,q.friend,'oh'if v=='brake'else 'line',pose=a)
  else:partner(q,t,world(q,371),184,1.02)
 a=mot.sample(v,q.role,f,q.n,d,anchor)
 carried=bool(q.prop) and v not in ('kneel','lunge','away') and q.state!='floor'
 _,w,head=actor42.actor(a.k,t,q.role,q.mood,pose=a,carry=carried)
 if carried:held(q.prop,w,a.z*.91,t,.042*a.trail-.015*a.recoil,gain(q,f),q.label,q.d)
 elif q.prop and v not in ('away','toward'):
  xx=anchor+d*(79 if v in ('lunge','kneel')else 85)
  sh(xx,210,1)
  item(q.prop,xx,210-height(q.prop)*1.27,1.27,t,0,gain(q,f),q.label)
 if q.animal:
  if v=='away':cast_pet(q,t,world(q,295),149,.74)
  elif v in ('kneel','lunge','brake'):
   offset=139 if q.prop else 110 if q.pet_prop else 94
   cast_pet(q,t,anchor+offset*d,209,1.59,True)
  elif v=='toward':cast_pet(q,t,a.x+46*a.z,a.y,1.09*a.z,True)
  else:cast_pet(q,t,a.x-47*d*a.z,213,1.34,True,1)
 if v in ('away','toward'):columns(q,t)
def group(q,t):
 f=t-q.start;d=q.d;v=q.view
 stage_set(q,t)
 crowd(q,t,full=True,horizon=158)
 if v=='queue':
  B(world(q,37)-62,141,124,89,'965c44',K,1.49)
  B(world(q,37)-66,137,132,8,'be895e',K,1.18)
  item(q.prop or 'bell',world(q,46),119,1.48,t,state=gain(q,f))
  if q.animal:cast_pet(q,t,world(q,167),207,1.82,True)
  for j in [0,1,2,3]:
   x=world(q,119+j*118)
   B(x-3,163,6,53,'746d5c',K,1.04);D(x,162,5.7,Y,K,1);O(x,218,13,3,'63554b',K,.88)
   if j!=3 and (j>0 or not q.animal):L([(x,166),(x+61*d,177),(x+118*d,166)],'a34232',4.51)
 elif v=='rescue':
  pose(q,f,t,world(q,76),224,1.72,q.d,q.role,'wave' if not q.prop else 'reach',prop=q.prop)
  if q.friend:
   pose(q,f,t,world(q,186),231,1.72*q.friend_size,-q.d,q.friend,'wave2',late=7,m='smile',gaze=(-q.d*2.13,-1.24))
  if q.animal:cast_pet(q,t,world(q,281 if q.friend else 176),221,1.71)
 elif v=='crowd' and q.prop:
  B(136,164,213,124,'865c43',K,1.71);B(128,157,230,13,'b28157',K,1.72)
  item(q.prop,240,158-height(q.prop)*2.1,2.1,t,state=gain(q,f))
 elif q.animal:cast_pet(q,t,222,222,2.1,True)
def exchange(q,t):
 f=t-q.start;d=q.d;b=f-q.cue
 stage_set(q,t)
 if q.count:crowd(q,t,horizon=154)
 k=q.prop or 'key';v=q.view
 r=q.role;s=q.friend or ('h' if r=='j' else 'j')
 z=1.54 if v=='pair'else 1.69
 size=q.friend_size;small=1-size
 x1=world(q,143 if v=='pair' else 159+41*small);x2=world(q,336-56*small if v=='pair'else 320-109*small)
 if p.tall:x1,x2=world(q,200),world(q,280);z=1.38
 if v=='pair':
  pose(q,f,t,x2,209,z*.964*size,-d,s,('shrug' if q.act!='shrug'else 'point'),9,gaze=(-2.2*d,.31-4*small),m='line' if b<10 else 'oh')
  pose(q,f,t,x1,211,z,d,r,q.act if q.act!='idle' else 'point',prop=q.prop,gaze=(2.15*d,-.21+4*small))
 else:
  # Both hands track the shared handle through a three-frame overlap.
  x=world(q,glide(b,(-22,193),(-12,199),(0,238),(4,242),(15,267),(26,275)))
  y=glide(b,(-23,157),(-8,137),(1,125),(5,126),(16,140),(24,139))
  y+=small*glide(b,(-13,0),(0,53),(14,64),(27,52))
  w=(x,y);u=e(b,2,15);v=e(b,-13,-1)
  a=pair(w,(x1+d*23,170),u);c=pair((x2-25*d*size,164+38*small),w,v)
  pose(q,f,t,x1,220,z,d,r,'idle',hand=a,gaze=(d*2.4,.85+2.4*small),extra=small*28*e(b,-20,-1)*(1-e(b,6,21)))
  pose(q,f,t,x2,219,z*size,-d,s,'idle',7,hand=c,gaze=(-d*2.14,1.05-4.8*small),m='smile' if b>7 and small>.1 else 'oh' if b>4 else 'line')
  held(k,w,1.61,t,.105-.19*e(b,-8,8),gain(q,f),q.label,d)
 cast_pet(q,t,world(q,385),209,1.56)
def close_set(q,t,depth=1.45,level=103):
 # The environment lives behind the acting plane. Don't move the subtitle plane.
 x,y,h=p.X,p.Y,p.H
 try:
  z=h/p.S
  px=((135 if p.tall else 240)*p.S-x)/h-240
  py=((240 if p.tall else 135)*p.S-y)/h-135
  p.cam(240 if p.tall and q.zone=="outside" else 240+31*q.d+px*.58, level+py*.6,(1+(z-1)*.63)*depth)
  stage_set(q,t)
 finally:p.X,p.Y,p.H=x,y,h
def portrait(q,t):
 f=t-q.start;b=f-q.cue;d=q.d;v=q.view
 close_set(q,t,1.72 if v in ('look','shock','face') else 1.47)
 if q.count:crowd(q,t,horizon=162)
 if q.friend:partner(q,t,world(q,405 if q.animal else 365),243,1.99)
 scales={'face':3.19,'look':4.1,'turn':2.66,'shock':3.68,'reaction':2.72,'listen':3.06,'idea':2.65,'peek':2.35,'sleep':2.4,'rest':1.99,'glass':2.57}
 z=scales[v];x=world(q,(166 if (q.prop or q.animal or q.friend) else (196,223,261)[q.seed%3]))
 if q.x is not None:x=q.x
 y=93+z*93+32*(v in ("shock","look"));act=q.act
 if p.tall and v=='idea':x=world(q,204)
 if v=='idea' and act=='idle':act='point'
 if v=='sleep' and act=='idle':act='sleep'
 if v=='rest' and act=='idle':act='sleep' if b<7 else 'idle'
 if v=='peek':
  x=world(q,135+glide(b,(-22,-55),(-10,-48),(1,0),(10,-4),(24,-2)))
 if v=='turn':args=dict(turn=e(b,-9,9))
 else:args={}
 if q.prop and act in ('idle','shh') and v not in ('peek','rest','sleep'):
  g=gain(q,f);args['hand']=(x+d*z*(28+5*g),y-z*(53+22*g))
 if v in ('sleep','rest'):
  drift=glide(b,(-14,0),(-8,.02),(-2,.31),(2,.65),(7,.98),(11,.92),(18,.96))
  if v=='rest':drift=1-e(b,4,10)
  if q.state=='on':drift=1
  y-=14-29*drift
  x+=d*11*drift
  args.update(extra=2.45*drift,tilt=.32*drift,**({'u':drift}if act=='sleep'else{}))
  if q.animal and q.prop:x-=d*31
 if v=='glass':
  item('cone',world(q,396),167,1.42,t)
 _,_,face=pose(q,f,t,x,y,z,d,act=act,prop='' if v in ('sleep','rest','peek')else q.prop,**args)
 if q.animal:cast_pet(q,t,world(q,373),163 if v in ('sleep','rest') else 203,2.48)
 if v in ('sleep','rest'):
  B(-54,149,584,172,'9b7056',K,1.9)
  B(-63,144,602,12,'c49b6f',K,1.27)
  if q.prop=='hammer':item(q.prop,world(q,251 if q.animal else 351),129,2.1,t,1.36,d=d)
  elif q.prop:item(q.prop,world(q,264 if q.animal else 369),144-2.3*height(q.prop),2.3,t)
 elif v=='listen' and b>=0:
  p.waves(*face(-16,0),6*z,t/30,1.6,span=.38,n=2,sides=(math.pi if d>0 else 0,))
 elif v=='idea' and b>=0:
  item('bulb',world(q,294 if p.tall else 371),66,2.2,t,state=1)
 elif v=='shock' and -1<=b<14:flash(*face(31,-12),.91)
 elif v=='peek':
  x=world(q,34)-85
  B(x,-49,170,359,'724d36',K,2.7);B(x+(155 if d>0 else 4),-47,12,350,'ac7848',K,1.41)
  D(world(q,93),163,10.3,'d4a453',K,1.67)
 elif v=='glass':
  # Pressure cracks and hard highlights stay in front of the face.
  for i in range(2):
   x=world(q,300)+i*18
   L([(x,0),(x-26,53),(x-29,62)],'e4dfc3',3.61-i*1.97)
  if q.state=='crack':cracks(world(q,280),116,2.3,e(b,-3,16))
  B(-63,204,603,22,'4c686b',K,1.93)
def tableau(q,t):
 f=t-q.start;v=q.view;d=q.d;b=f-q.cue
 if v in ('mid','show','eat'):close_set(q,t,1.31,116)
 else:stage_set(q,t)
 if q.count:crowd(q,t,horizon=161)
 if v=='empty':
  if q.prop:item(q.prop,world(q,236),190-height(q.prop)*1.53,1.53,t,state=gain(q,f),tag=q.label)
  cast_pet(q,t,world(q,337),191,1.38,True);return
 if q.friend:partner(q,t,world(q,345),201,1.19)
 z={'wide':1.13,'mid':2.48,'show':2.46,'hide':1.52,'eat':2.63,'point':1.59,'wave':1.53,'rest':1.93,'stand':1.43,'light':1.59}.get(v,1.24)
 x=q.x if q.x is not None else world(q,172 if q.friend or q.animal or v in ('point','show','light') else (203,259,230)[q.seed%3])
 y=207 if z<=1.61 else z*93+83
 act=q.act if q.act!='idle' else {'show':'reach','hide':'shh','eat':'eat','point':'point','wave':'wave','light':'reach'}.get(v,'idle')
 opts={};pr=q.prop
 if v=='show' or v=='light':
  u=glide(b,(-16,0),(-11,-.035),(0,1.045),(4,.972),(11,1))
  opts['hand']=(x+z*d*(16+23*u),y-z*(45+33*u))
 if v=='point':
  if pr:
   B(world(q,352)-61,140,122,71,'8c7354',K,1.25);B(world(q,352)-65,132,130,10,'c3a168',K,1.05)
   item(pr,world(q,352),132-height(pr)*1.86,1.86,t,state=gain(q,f),tag=q.label);pr=''
 if v=='hide':opts['extra']=23*gain(q,f)
 if v=='eat':
  bite=glide(b,(-16,0),(-10,-.03),(-1,.98),(2,1),(7,.93),(16,.18),(22,.24))
  opts['hand']=(x+z*d*(24-16*bite),y-z*(50+32*bite))
  opts['m']='oh' if -4<b<5 else q.mood
  pr=''
 _,w,_=pose(q,f,t,x,y,z,act=act,prop=pr,**opts)
 if v=='eat':held(q.prop,w,z*(.632-.224*e(b,1,8)),t,-.13,.5,q.label,d)
 if v=='light' and b>=0:
  end=(w[0]+d*156,w[1]+26);p.glow(*end,77,'ffe89a',.49)
  for i in [-1,1]:L([(w[0]+18*d,w[1]+i*4),(end[0],end[1]+i*46)],'ecd794',.94)
 if v=='hide':
  B(x-89,101,179,114,'9c7149',K,1.85);B(x-93,96,187,12,'c69762',K)
  for i in [0,1]:B(x-83+i*150,108,15,108,'c49463',K)
  item('card',x,147,1.34,t)
 if q.animal:cast_pet(q,t,world(q,370 if not q.friend else 86),201,1.96,v in ('wave','wide','stand'))
