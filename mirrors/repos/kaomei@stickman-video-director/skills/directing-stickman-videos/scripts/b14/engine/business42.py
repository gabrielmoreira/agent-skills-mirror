"""Shot-specific business, including contact/transfer poses and visual payoffs."""
from people42 import *
from pen import mix,pi
def wood(y=167,dark=False):
 B(-86,y,695,313,'8b6955'if dark else 'be9366','503b2c',1.21)
 for j in range(7):
  yy=y+12+j*39
  L([(-70,yy),(545,yy)],'835a3c',.84)
  for i in range(3):
   x=((i*91+j*81)%442)+19
   L([(x-22,yy+9),(x,yy+10),(x+24,yy+8),(x+62,yy+10)],'986c4d' if dark else 'aa7751',.71)
def insert(q,t):
 v=q.view;f=t-q.start;b=f-q.cue;d=q.d;k=q.prop
 if v in ('insert','clock','phone','radio'):
  if q.zone in ('control','pump'):p.sky('697671','9a9983')
  else:stage_set(q,t)
  wood(136,is_dark(q))
  x=240 if v!='radio' else world(q,203)
  z=min(4.63,78/(height(k)+1))
  if k=='radio':z=3.46
  if k in ('bag','crate','carrier','case','bucket'):z=3.98
  y=174-height(k)*z;vibe=gain(q,f)
  if q.state in ('off','empty'):vibe=0
  if q.state in ('on','open'):vibe=1
  if v=='clock' and k=='clock':
   time=q.minute+q.advance*e(f,6,q.n-5)
   clock(x,102,3.48,time,t/30)
  else:
   sh(x,174,z*.88)
   jolt=.048*math.sin(.77*b)*mot.pulse(b,-3,0,6,13) if k in ('bell','radio','alarm','phone')else 0
   item(k,x,y,z,t,jolt,vibe,'' if k in ('oxygen','cylinder')else q.label)
  if v=='radio' or (q.label and k not in ('paper','radio','ticket','phone','alarm','card')):
   if q.label and v!='radio':
    B(130,179,220,21,'f4ddaf','634d3b',.97);txt(240,189,q.label,13,K,207)
   if v=='radio'and b>=0:p.waves(x,y,49,t/30,1.39,span=.46)
  if q.other:
   sh(world(q,399),183,1.63)
   item(q.other,world(q,399),183-1.7*height(q.other),1.7,t,.1,0)
  if q.animal:cast_pet(q,t,world(q,379),161,2.27)
 elif v=='choice' and p.tall:
  p.sky('e6cca2');wood(-10,is_dark(q))
  for i,k in enumerate((q.prop,q.other)):
   y=76+i*113
   B(187,y-49,106,99,'e6cfa0',K,1.41)
   D(200,y-35,10,'3f6b63'if i==0 else 'a84932',K,1.06)
   txt(200,y-35,('A','B')[i],12,W,17,2)
   item(k,240,y+4,1.9,t,.043*sin(.04*t+i),int(b>0),q.label if i==0 else '')
  if q.state in ('a','b'):
   u=e(b,-8,0)
   L([(182,295),(184,275+12*u),(194,290+u*((76 if q.state=='a'else 189)-290))],K,7)
 elif v=='choice':
  p.sky('9f9a82' if not is_dark(q) else '647378','ebcca2');wood(31,is_dark(q))
  for i,k in enumerate([q.prop,q.other]):
   x=131+i*219
   P([(x-82,38),(x+80,34),(x+78,193),(x-85,198)],'e6cfa0',K,1.41)
   j=i
   D(x-61,57,13,'3f6b63'if j==0 else 'a84932',K,1.06)
   txt(x-61,57,('A','B')[j],16,W,19,2)
   sh(x,163,2.23)
   item(k,x,112,2.9,t,.043*sin(.04*t+i),int(b>0 and (k in ('battery','lamp','bulb'))),q.label if i==0 else '')
  # A little hesitation, no automatic selection on an unanswered question.
  if q.state in ('a','b'):
   c=131 if q.state=='a'else 350
   r=e(b,-8,0)
   L([(240,295),(240+(c-240)*.3,245),(240+(c-240)*r,221-63*r)],K,10)
  else:txt(240,106,'?',26,Y,32,2)
 elif v in ('map','note'):
  p.sky('ac875e');wood(-22,is_dark(q))
  P([(73,21),(402,28),(414,204),(64,193)],'846044',None)
  P([(66,17),(398,23),(409,196),(59,188)],'f9e6bb','584333',1.17)
  for x in [109,333]:P([(x,10),(x+37,14),(x+34,32),(x-2,30)],'ddc18e','9d7950',.56)
  if v=='note':
   item(q.prop or 'paper',121,99,2.27,t,-.16,0)
   for j in range(4):L([(171,110+j*17),(361-(j%2)*56,111+j*17)],'a68c68',.96)
   txt(240 if p.tall else 260,73,q.label or word(q,'CLOSED','暂停营业'),29,K,120 if p.tall else 199,2)
   u=gain(q,f)
   if q.state!='plain':L([(166,97),(166+188*u,95-3*u)],'af3925',3.12)
   if q.state=='stamp' and b>=0:
    r=1+.23*math.exp(-b*.21)*cos(b*.32)
    O(312,138,r*52,r*24,None,R,3,ang=-12)
    txt(312,138,word(q,'OK','通过'),23,R,76,2)
  elif p.tall:
   for j in range(6):
    x=183+66*(j%2);y=37+52*(j//2)
    B(x,y,45,27,('799c8c','d3aa76','9fb0a2')[j%3],'886748',1)
   path=[(194,154),(227,154),(227,102),(262,102),(262,51),(286,51)]
   u=e(f,4,max(6,q.n-7))*5
   for j in range(5):
    if u>j:L([path[j],pair(path[j],path[j+1],sat(u-j))],'b84c30',3.87)
   D(*path[0],5.9,Y,K,1.2)
   if u>4.89:D(*path[-1],7.4,R,K,1.4)
   if q.label:txt(240,178,q.label,14,K,118)
  else:
   for x in [174,286]:L([(x,26),(x-4,187)],'d9bd92',1.09)
   for j in range(6):
    x=98+94*(j%3);y=49+65*(j//3)
    B(x,y,71,40,('799c8c','d3aa76','9fb0a2')[j%3],'886748',.92)
    for k in range(2):L([(x+13,y+13+9*k),(x+47+8*k,y+13+9*k)],'f4d6a6',1.14)
   path=[(114,137),(179,137),(179,103),(276,103),(276,61),(344,61)]
   v=e(f,4,max(6,q.n-7))*5
   for j in range(5):
    u=sat(v-j)
    if u>0:L([path[j],pair(path[j],path[j+1],u)],'b84c30',3.87)
   D(114,137,5.9,Y,K,1.2)
   if v>4.89:D(344,61,7.4,R,K,1.4);D(344,61,3.1,W)
   if q.label:txt(239,170,q.label,14,K,278)
   item('pencil',416,145,2.21,t,.46)
 elif v in ('screen','sign'):
  stage_set(q,t)
  if v=='screen':
   B(56,12,369,195,'505957',K,2.23);B(68,23,344,164,'243e40',K,1.54)
   for j in range(22):L([(71,29+j*7.2),(409,29+j*7.2)],'304944',.67)
   for i in range(4):D(363+i*13,197,3.13,'e19650' if i==3 and b%21<11 else 'a1b894',K,.68)
   if q.prop:item(q.prop,239,78,2.33,t,state=gain(q,f))
   if q.animal:cast_pet(q,t,240,129,2.4)
   if b>=-6 or not q.label:
    txt(240,148 if q.prop or q.animal else 100,q.label or word(q,'OFFLINE','离线'),26,'ffcd77'if q.state!='on'else 'ccedbb',120 if p.tall else 311,2)
  else:
   for x in [92,381]:L([(x,-41),(x,85)],'493934',5.5)
   B(48,46,384,112,'435c52',K,2.7)
   B(54,52,372,100,None,'d8cba3',1.15)
   txt(240,99,q.label or name(q),40,W,120 if p.tall else 348,2)
   if b>0 and q.state=='closed':
    L([(82,71),(394,129)],R,5);L([(82,129),(394,71)],R,5)
def close_action(q,t):
 f=t-q.start;b=f-q.cue;d=q.d;k=q.prop;v=q.view
 if v in ('hand','switch','pull'):
  p.sky('82836e'if not is_dark(q)else '535e60','b19a78'if not is_dark(q) else '848372')
  B(52,-37,374,346,'9d9a84' if not is_dark(q)else '656b68','41352b',2.15)
  for x in (71,408):
   for y in (22,194):D(x,y,5.53,'baa778',K,1.1);L([(x-2.5,y-2),(x+2.5,y+2)],K,1.16)
  if v=='switch' or v=='pull':
   B(97,17,285,174,'637576','332b28',1.33)
   B(117,29,245,37,'273d3c',K)
   # Complete the throw of the lever before the relay changes.
   u=e(b,-1,4)
   engaged=b>=(16 if k=='wheel'else 7 if v=='pull'else 3)
   on=engaged!=(q.state in ('closed','off'))
   c='c8e1a8' if on else 'fbc27e'
   txt(239,47,q.label or (word(q,'ON','开启') if on else word(q,'OFF','关闭')),20,c,208,2)
   if k=='wheel':
    ang=.47+d*glide(b,(-6,0),(0,0),(8,.21),(17,1.71),(21,1.58),(24,1.61))
    x0=242;y0=128;r=43.2
    item('wheel',x0,y0,3.54,t,ang)
    target=(x0-d*r*cos(ang),y0-d*r*sin(ang))
   elif v=='pull':
    a=d*glide(b,(-6,-.74),(0,-.81),(7,.84),(10,.7),(13,.75))
    D(240,164,19,'473b36',K,1.68)
    target=(240+83*sin(a),164-83*cos(a))
    L([(240,164),target],K,9.41);L([(240,164),target],'bcb392',5.13)
    D(*target,13.23,'ba4733',K,1.4)
   else:
    item('button',241,124,3.82,t,state=u)
    target=(241,115+22.92*u)
   for i in range(3):D(349,95+i*22,6.63,'de7045'if not on and i==0 else 'a2d374'if on and i==2 else '334641',K,.86)
   reach=e(b,-13,-1)*(1-e(b,13 if k!='wheel'else 23,24 if k!='wheel'else 34))
   w=pair((world(q,22),192),target,reach)
   L([(world(q,-59),256),(world(q,62),185-56*reach),w],K,11.64)
   D(*w,6,K)
  else:
   floor=q.state=='floor'
   if floor:
    p.sky('a6937e');tiles(42,is_dark(q),closeup=True)
    L([(-16,62),(549,63)],'725f4d',1.21)
   else:wood(157,is_dark(q))
   z=min(2.92 if floor else 3.31,48/height(k));y=(173 if floor else 159)-z*height(k);x=world(q,278 if floor else 270)
   if floor:sh(x,173,2.48-1.4*e(b,1,13))
   dx,dy=grip(k)
   grip0=(x+d*dx*z,y+dy*z)
   a=e(b,1,13);release=q.state=='put'
   if release:a=1-e(b,-13,-1)
   w=(grip0[0]-d*(106*a),grip0[1]-39*a-7*sin(math.pi*a))
   if release:reach=1-e(b,1,12)
   else:reach=e(b,-13,0)
   wrist=pair((world(q,-22),55),w,reach)
   if not release:
    gap=sin(math.pi*reach)
    wrist=(wrist[0]+d*3.4*gap,wrist[1]-14*gap)
   L([(world(q,-92),6),(world(q,-42+77*reach),34+14*reach),wrist],K,11.63)
   if reach>.995:held(k,w,z,t,-.14*a,0,q.label,d)
   else:item(k,x,y,z,t,0,0,q.label,d)
   D(*wrist,5.82,K)
 elif v in ('drop','floor'):
  p.sky('a6937e');tiles(42,is_dark(q),closeup=True)
  L([(-16,62),(549,63)],'725f4d',1.21)
  if v=='floor':
   # Match a visible sole to its contact point before revealing the object.
   x=world(q,137)
   y=155-glide(b,(-18,26),(-9,31),(0,0),(3,1),(9,0))
   x+=d*glide(b,(-18,-61),(-11,-41),(0,0),(5,0))
   L([(x-23*d,-15),(x-31*d,64),(x,y),(x+46*d,y+1)],K,15.74)
   x0=world(q,305);z=2.94
   sh(x0,168,z*.81);item(k,x0,168-height(k)*z,z,t,0,gain(q,f),q.label)
  else:
   age=b
   if q.state=='arrive':age=max(1,age+6)
   y=173
   z=2.92;dy=height(k)*z
   x=world(q,225+glide(age,(-25,-49),(-6,-23),(0,0),(9,31),(17,46),(29,53)))
   h=221*(1-sat((age+17)/17)**2)
   if age>=0:h=18*math.sin(math.pi*sat(age/10))+5.4*math.sin(math.pi*sat((age-10)/6))
   sh(x,y,2.48-.005*h)
   item(k,x,y-dy-h,z,t,.24*sin(b*.16)*max(0,1-sat((b-3)/21)),gain(q,f),q.label,d)
   if 0<=age<=8:flash(x+dy*d,y-7,.75)
   if k in ('coin','ball','bell','can'):p.waves(x,y-3,41,t/30,.91,span=.31,n=2) if 0<=b<18 else None
def animal_shot(q,t):
 v=q.view;f=t-q.start;b=f-q.cue;d=q.d
 close_set(q,t,1.46 if v=='pet'else 1.2,137)
 if q.count:crowd(q,t,horizon=161)
 z=(2.35 if p.tall else 3.44) if v=='pet'else 2.35
 x=world(q,(267 if p.tall else 299) if v=='feed'else 240 if not q.prop else 311)
 y=190;u=gain(q,f)
 if v in ('feed','fetch'):
  k=q.prop
  if v=='fetch':
   x=world(q,387-119*e(b,-23,-5)-88*e(b,5,27))
   moving=1-e(b,-12,-5)+e(b,6,17)
   dip=e(b,-8,-1)*(1-e(b,2,11))
   jaw=play_pet(q.animal,x,y,z,t,-d,moving,-u,f,dip)
   destx,desty,size,angle=mouth_point(jaw,k,t,z,-d)
   grab=e(b,-3,1)
   # At contact the prop leaves its support. It cannot travel with the animal early.
   xx,yy=pair((world(q,206),y-height(k)*size),(destx,desty),grab)
   sh(world(q,206),y,1.02*(1-e(b,-1,8))+.07)
   item(k,xx,yy,size,t,angle*grab,0,q.label,-d)
  else:
   jaw=play_pet(q.animal,x,y,z,t,-d,False,-u,f)
   if q.pet_prop:
    # Release the first object before taking payment, with a small bounce.
    x1,y1,size,a=mouth_point(jaw,q.pet_prop,t,z,-d)
    fall=sat((b+11)/8)
    y0=206-height(q.pet_prop)*size
    y1=mix(y1,y0,fall*fall)-5.61*sin(pi*sat((b+3)/6))
    x1=mix(x1,world(q,208),e(b,-11,3))
    sh(x1,207,.94);item(q.pet_prop,x1,y1,size,t,a*(1-fall),0,'',-d)
   dest=jaw[0]-d*12,jaw[1]+.36
   v1=e(b,-10,0)*(1-e(b,5,16))
   w=pair((world(q,210 if p.tall else 172),y-46),(dest[0]-11*d,dest[1]),v1)
   pose(q,f,t,world(q,183 if p.tall else 147),221,1.69,act='reach',hand=w,gaze=(d*1.67,1.16))
   at=pair((w[0]+d*11,w[1]),jaw,e(b,0,7))
   size=1.28*(1-e(b,5,11))
   if size>.04:item(k,*at,size,t,.17,0,q.label,d)
 else:
  cast_pet(q,t,x,y,z)
  if q.prop:
   k=q.prop;z=2.41;xx=world(q,146+22*e(b,-4,4))
   sh(xx,189,1.43);item(k,xx,189-height(k)*z,z,t,.03*sin(t*.17),u,q.label)
  if b>0 and q.state=='call':p.waves(x,y-22*z,36,t/30,1.14,n=2)
def obstacle(q,t):
 v=q.view;f=t-q.start;b=f-q.cue;d=q.d;u=gain(q,f)
 stage_set(q,t)
 if q.count:crowd(q,t,full=True,horizon=162)
 if q.animal:cast_pet(q,t,world(q,293),187,2.06,True)
 if q.friend:partner(q,t,world(q,302),205,1.49)
 if v=='reveal' or v=='door':
  if q.prop:item(q.prop,world(q,240),182-height(q.prop)*2.04,2.04,t,state=gain(q,f),tag=q.label)
  gap=glide(b,(-14,0),(-6,13),(5,64),(17,162),(24,166))
  if q.state=='closed':gap=166-gap
  for i in [-1,1]:
   x=240+gap*i-(352 if i<0 else 0)
   B(x,-49,352,362,'657a78' if is_dark(q) else 'a9835b',K,2.1)
   for j in range(7):L([(x+47*j,-29),(x+47*j,305)],'725f4c',.96)
   h=x+32 if i>0 else x+320
   B(h-5,97,10,48,'dbc29a',K,1.7)
  B(-65,197,628,15,'615347',K,1.2)
  B(-69,-24,631,48,'513d32',K,1.4)
 elif v=='shadow':
  pose(q,f,t,world(q,211),219,1.48,act='shh',gaze=(d*-2.25,-.6))
  i=e(b,-11,7);x=world(q,490-172*i)
  P([(x-d*37,275),(x-d*18,165),(x-d*12,128),(x+d*22,89),(x+d*49,106),(x+d*95,265)],'35423e',None)
  O(x+22*d,93,44,41,'35423e')
  L([(x,152),(x-24*d,129),(x-46*d,141)],'35423e',18.6)
 elif v=='flood':
  pose(q,f,t,world(q,172),206,1.56,act='wave2',gaze=(2*d,1.01),prop=q.prop)
  waterline(q,t,225-73*e(b,-15,18))
