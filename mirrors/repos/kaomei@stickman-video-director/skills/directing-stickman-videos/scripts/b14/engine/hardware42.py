"""Close lenses for quantities, deadlines and contact actions."""
from action42 import *
def sheetmetal(q,t):
 dark=is_dark(q)
 p.sky('445c60' if dark else '9b9881','6f7669' if dark else 'bab48c')
 for j in range(9):
  x=-41+72*j
  L([(x,-15),(x,322)],'464739'if dark else'776856',1.07)
  L([(x+2,-12),(x+2,322)],'827964'if dark else'd9c394',1.24)
  for y in (33,166,245):D(x+9,y,2.51,'94836d',K,.63)
def dial(q,t):
 f=t-q.start;b=f-q.cue;v=q.view
 sheetmetal(q,t)
 a=q.level;z=q.target
 u=glide(b,(-16,0),(-6,.006),(6,.87),(11,1),(15,.988),(22,1))
 value=mix(a,z,u)
 if v=='dial':
  x=240;y=108
  for off in (-1,1):
   L([(x+73*off,y),(x+145*off,y),(x+167*off,y-28),(x+167*off,-15)],'342d23',21)
   L([(x+73*off,y),(x+145*off,y),(x+167*off,y-28),(x+167*off,-15)],'97754d',17.5)
   B(x+off*167-13,46,26,11,'866542',K,1.15)
   for j in (-1,1):D(x+167*off+j*9,51,1.43,Y,K,.33)
  D(x+2,y+5,86,'4a4b3d',K,2.16)
  D(x,y,87,'89664b',K,1.56);D(x,y,81,'ddd2ac',K,1.42);D(x,y,76,'f8edcc',K,1.31)
  def vec(n,r):
   h=(1.21*n/100+.893)*pi
   return x+cos(h)*r,y+sin(h)*r
  for i,c in [(0,'c5543f'),(1,'e1a547'),(2,'71a176')]:
   L([vec(k*5,69)for k in range((0,4,10)[i],(5,11,21)[i])],c,5.73)
  for j in range(21):L([vec(j*5,67),vec(j*5,56+6*(j%2))],K,1.16 if j%2 else 1.9)
  txt(x,75,q.label or word(q,'LEVEL','余量'),13,K,89,2)
  txt(x,146,str(round(value))+'%',17,'ac4a35' if value<23 else'374e46',83,2)
  current=value+.68*sin(t*.37)+.51*sin(t*.53)
  L([vec(current,-12),vec(current,59)],K,4.47);L([vec(current,-13),vec(current,59)],'b84831',2.41)
  D(x,y,6.17,'886840',K,1.13)
  L([(185,70),(180,80),(178,93)],'fffef3',2.72)
  if q.prop:item(q.prop,99,143,2.17,t,state=1)
 else:
  # Physical wall clock. Keep the readout changing even on silent pauses.
  B(49,43,382,137,'594b3b',K,2.61);B(58,52,364,115,'223835',K,1.88)
  for j in range(18):L([(60,53+j*6.51),(420,53+j*6.51)],'31463d',.6)
  txt(240,75,q.label or word(q,'TIME LEFT','倒计时'),16,'f6cb8d',120 if p.tall else 285,2)
  seconds=max(0,q.minute*60+q.advance)
  n=max(0,seconds-int((t-q.start)/30))
  if hasattr(q,'remaining'):
   frames=max(0,q.remaining-t+q.start)
   n=(frames+29)//30;value=100*frames/q.countdown
  digits=f'{n//60:02d}:{n%60:02d}'
  col='ea7550' if n<60 else 'd6e4ac'
  if p.tall:txt(240,123,digits,36,col,119,2)
  else:txt(189,123,digits.split(':')[0],46,col,89,2);txt(291,123,digits[-2:],46,col,84,2)
  if b%30<24 and not p.tall:D(240,114,4.4,col);D(240,133,4.4,col)
  for j in range(10):
   B(76+33*j,187,30,7,'b7583b'if j*100<10*value else'575249',K,1.11)
def cabinet(q,t):
 f=t-q.start;b=f-q.cue;d=q.d
 sheetmetal(q,t)
 B(107,7,263,274,'587675',K,2.69)
 B(115,15,247,233,'354343',K,1.92)
 B(118,18,242,175,'74684c',K,1.63)
 B(123,28,232,157,'9e895f','6e543a',.86)
 for y in (60,103,147):L([(127,y),(355,y-1)],'896a47',.74)
 B(115,175,245,55,'6b573e',K,1.21)
 B(115,174,245,7,'ca9561',K,1.3)
 if q.animal:cast_pet(q,t,world(q,283 if q.prop else 240),173,2.53)
 if q.prop:
  x=world(q,181 if q.animal or q.other else 240);z=min(3.8,58/height(q.prop))
  sh(x,173,z*.61);item(q.prop,x,174-z*height(q.prop),z,t,0,.73 if q.state=='on'else 0,'',d)
 if q.other:
  item(q.other,world(q,299),174-height(q.other)*2.1,2.1,t)
 if not q.prop and not q.animal and not q.other:
  for i in range(5):L([(160+i*28,158+i%2*8),(174+i*28,157+i%2*8)],'c7aa72',1.05)
 # A hinged slab, including the thin edge when it turns through ninety degrees.
 u=glide(b,(-12,0),(-7,.03),(4,.6),(16,1),(23,.98))
 if q.state=='closed':u=1-u
 x=world(q,115);length=245*cos(2.12*u);z=.82*sin(2.12*u);dx=d*length
 def panel(h,v):return x+dx*h,15+v+(v-110)*z*h*.22
 P([panel(.0,0),panel(1,0),panel(1,245),panel(0,245)],'5d8080' if length>0 else '3a595b',K,2.06)
 L([panel(1,0),panel(1,245)],'3d5756',4.87)
 for j in range(5):L([panel(.27,27+7*j),panel(.74,27+7*j)],'293f40',2.84)
 if length>48:
  cx,cy=panel(.49,97)
  B(cx-length*.25,cy-13,length*.5,26,'eed9ac',K,.84)
  txt(cx,cy,q.label or '07',15,K,length*.43,2)
 for v in (29,181):B(x-6,15+v,12,22,'ac9668',K,1.09)
 if length>0:
  a=panel(.86,130);L([panel(.86,113),panel(.86,146)],K,8.21);D(*a,5.4,'cac8a7',K,1)
def supplies(q,t):
 f=t-q.start;b=f-q.cue;d=q.d;k=q.prop
 sheetmetal(q,t);wood(176,is_dark(q))
 n=q.count
 yy=149;w=min(63,(120 if p.tall and n>2 else 306)/max(n,1))
 B(51,39,380,140,'80624a',K,1.77)
 B(59,46,364,125,'976e4c',K,1.49)
 for i in range(11):L([(84+31*i,48),(84+31*i,167)],'84583d',.91)
 B(48,149,384,18,'c48b58',K,1.66);B(49,150,383,4,'deab6d',K,.71)
 z=min(2.13,w/32,47/height(k))
 u=e(b,0,16);take=q.state not in ('plain','put')
 if q.state=='put':u=1-e(b,-16,0)
 if q.state=='plain':u=0
 for j in range(n):
  x=world(q,240+(j-(n-1)*.5)*w);y=yy-height(k)*z
  if j+1==n and q.state!='plain':
   dx,dy=grip(k)
   point=(x+d*dx*z+u*d*320,y+dy*z-79*u-16*sin(pi*u))
   reach=e(b,-14,-1)if take else 1-e(b,2,15)
   grip0=pair((world(q,530),56),point,reach)
   L([(world(q,560),114),(world(q,456+132*u),80),grip0],K,8.32)
   if reach>.994:held(k,point,z,t,.19*u,0,'',d)
   else:item(k,x,y,z,t,0,0,'',d)
  else:item(k,x,y,z,t,0,0,'',d)
 remain=n-int(q.state!='plain' and u>.2 and n>0)
 B(144,14,193,35,'404d40',K,1.14)
 txt(240,31,(q.label+'  ' if q.label else '')+str(remain),19,'f9e7b5',173,2)
def relay(q,t):
 f=t-q.start;b=f-q.cue;d=q.d;k=q.prop;v=q.view
 sheetmetal(q,t)
 B(81,10,318,198,'536461',K,2.44)
 B(99,25,282,163,'354542',K,1.39)
 B(113,34,254,34,'202e2d',K,1.11)
 engaged=b>=3
 if q.state=='off':engaged=not engaged
 txt(240,51,q.label or (word(q,'READY','就绪') if engaged else word(q,'LOCKED','已锁定')),17,'ade19b'if engaged else'f3a663',223,2)
 if k=='key':
  D(240,123,41,'a9874d',K,2)
  D(240,122,33,'c6a464',K,1.2)
  D(240,113,8,K);P([(236,116),(244,116),(248,140),(232,140)],K,None)
 else:
  B(157,87,166,73,'1f2c29',K,2.12)
  for i in (-1,1):
   edge_at=36 if k=='fuse' else 67
   B(234+i*edge_at,101,11,45,'cbb06b',K,.84)
   for j in range(3):L([(236+i*edge_at,112+9*j),(242+i*edge_at,112+9*j)],K,.64)
  if k in ('card','ticket'):B(169,119,142,6,K)
 for j in (0,1,2):D(346,98+23*j,5.5,'84cd75' if j==2 and engaged else 'da6845' if j==0 and not engaged else'414839',K,.97)
 z=2.82
 pos=e(b,-16,-1)
 if q.state=='off':pos=1-e(b,3,18)
 ang=.1*(1-pos)+(.47 if k=='key' else .0)*e(b,-3,4)
 x=world(q,240-197*(1-pos));y=123+104*(1-pos)-7*sin(pos*pi)
 dx,dy=rot(*grip(k),ang)
 w=(x+d*dx*z,y+dy*z)
 release=e(b,6,18) if q.state!='off' else 1-e(b,-18,-6)
 h=pair(w,(world(q,-16),231),release)
 L([(world(q,-95),274),(world(q,28-71*release),188),h],K,11.7)
 item(k,x,y,z,t,ang,0,'',d);D(*h,5.82,K)
 if 3<=b<=9:flash(325,79,.65)
