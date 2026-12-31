"""Focal objects in the same coordinate system as v42 hands. Icons are drawn, not bitmaps."""
from props40 import *
from set40 import plant
from actor42 import crate,satchel
SMALL='key card coin bell radio can apple bun phone cup bottle bag bucket book battery torch ring wheel plug map button alarm clock crate carrier glove wrench paper fish shrimp duck compass shell lamp case bulb ball flower box whistle hook ticket umbrella mask cone feather blanket pencil sock bow remote wire hammer cake bread helmet net rope boot table chair cylinder cork fuse tape raft paddle hose sandwich badge wrenchbox magnet thermometer jar boat pin ladle lantern oxygen vest'.split()
# Rest baselines measured from the inked contour, in world units.
HEIGHT=dict(key=9,card=9.4,coin=11.8,bell=15.5,radio=14.5,can=10.2,apple=8.6,bun=6.8,phone=14.5,cup=9.4,bottle=14.5,bag=15.7,
 bucket=13.5,book=13.5,battery=13.5,torch=9.4,ring=15.1,wheel=15.1,plug=8.4,map=9.4,button=11.4,alarm=14.5,clock=14.3,
 crate=15.7,carrier=17.3,glove=11.4,wrench=15.5,paper=9.4,fish=5.2,shrimp=8.4,duck=10.8,compass=11.8,shell=9.4,lamp=12.5,
 case=13.5,bulb=12.5,ball=11.8,flower=14.9,box=12.5,whistle=7.8,hook=11.8,ticket=9.4,umbrella=18.1,mask=7.6,cone=14.5,
 feather=15.3,blanket=10.8,pencil=14.5,sock=11.4,bow=12.7,remote=14.5,wire=14.1,hammer=14.5,cake=9.4,bread=6.8,helmet=10.8,
 net=14.5,rope=14.1,boot=11.4,table=12.5,chair=18.7,cylinder=18.5,cork=10.4,fuse=6.4,tape=13.1,raft=8.8,paddle=21.3,hose=15.1,
 sandwich=10.4,badge=18.3,wrenchbox=13.5,magnet=14.1,thermometer=14.9,jar=13.5,boat=8.4,pin=15.3,ladle=16.9,lantern=15.5,
 oxygen=18.5,vest=14.3)
def height(k):return HEIGHT.get(k,12)
def grip(k):
 return {'cylinder':(0,-14),'oxygen':(0,-14),'paddle':(-6,-13),'wrenchbox':(0,-12),'ladle':(-5,-12),'lantern':(0,-15),'crate':(0,-15),'carrier':(0,-15),'case':(0,-16),'bag':(0,-15),'bucket':(0,-16),'bell':(0,-13),'umbrella':(0,8),'torch':(-8,0),'key':(-6,-3),'net':(-5,12),'cup':(-10,0),'flower':(0,8),'hammer':(0,9),'wrench':(0,11),'pencil':(-4,4)}.get(k,(0,0))
def held(k,w,z,t,a=0,state=0,tag='',d=1):
 dx,dy=grip(k);dx,dy=rot(dx,dy,a)
 item(k,w[0]-dx*z*d,w[1]-dy*z,z,t,a,state,tag,d)
 # A tiny cap on the far edge of the handle makes a physical grip.
 D(*w,1.64*z,K)
def fish(q,t,body='e88e47',s=1,fin=True):
 wiggle=sin(t*.27)
 edge(q,[(-6,-1),(-14,-6-1.1*wiggle),(-13,5+.8*wiggle),(-6,1)],body,.8)
 q.path([(-9,0),(-7,-6),(3,-8),(8,-4),(12,0),(8,5),(2,5),(-4,6),(-7,3),(-9,0)],body,.83)
 if fin:
  trail(q,[(-1,-5),(-3,-1),(-2,4)],'ffe7b2',2.17)
  edge(q,[(0,0),(-4,3+wiggle),(2,1)],'c1683b',.54)
 q.eye(6,-1,1.03,1.11)
def item(k,x,y,z,t=0,a=0,state=0,tag='',d=1):
 q=Cel(x,y,z,a,d);t=float(t);b=sat(state)
 def l(pts,c=K,w=1):trail(q,pts,c,w)
 def shape(pts,c,w=1,k=K):edge(q,pts,c,w,k)
 def rect(x0,y0,w,h,c,pen=1,ink=K):shape([(x0,y0),(x0+w,y0),(x0+w,y0+h),(x0,y0+h)],c,pen,ink)
 def eye(u,v,w,h,c,pen=.93):
  q.eye(u,v,w,h,K);q.eye(u,v,max(.1,w-pen),max(.1,h-pen),c)
 def ring0(u,v,r,c,w):l([(u+r*cos(pi*i/17),v+r*sin(pi*i/17))for i in range(35)],c,w)
 if k=='bell':bell(x,y+12*z,z*.92,b)
 elif k in ('bun','apple','bread'):roll(x,y,z,k if k=='apple'else 'bun',a)
 elif k=='clock':clock(x,y,z*.67,659+state*60,t/30)
 elif k=='bag':satchel(q(0,-15),z*.94,a)
 elif k=='crate':
  shape([(-7,-10),(-6,-15),(6,-15),(7,-10)],'a58256',1.1)
  rect(-18,-11,36,26,'b98552',1.38)
  for j in (0,1,2):rect(-16,-10+j*8,32,7,'d29e65',.57)
  for i in (-1,1):
   rect(-2+i*13,-11,4,26,'a8794e',.72)
   for j in (-8,12):q.eye(i*13,j,.62,.6)
  rect(-7,-4,14,10,'fce5b1',.74);l([(-4,-1),(4,-1)],K,.71);l([(-4,2),(1,2)],K,.71)
 elif k=='carrier':crate(q(0,-15),z*.94,a,t,b)
 elif k=='chair':chair(x,y+18*z,.58*z,a,0,False,d)
 elif k=='can':tin(x,y,z,a,b>.55)
 elif k=='fish':fish(q,t)
 elif k=='shrimp':
  q.path([(-8,1),(-8,-9),(11,-9),(9,2),(5,9),(-4,8),(-5,4),(0,6),(5,4),(4,0),(3,-4),(-2,-2),(-8,1)],'e88968',1)
  shape([(-4,4),(-12,3),(-10,8),(-5,7)],'df704b')
  q.eye(-5,-2,.88,1)
  for j in range(3):l([(j*3,-5+j),(j*3-1,-2+j)],'ffcea6',.81)
 elif k in ('card','ticket','paper','map','book','blanket','table'):
  if k=='book':
   rect(-10,-12,20,25,'8c4535');rect(-11,-13,20,24,'587472');l([(-8,-12),(-8,11)],K,.66)
   rect(-5,-7,11,7,'ffe0ac',.6);l([(-3,-3.5),(4,-3.48)],K,.58)
   l([(-9,11),(8,11)],'e1dbc0',1.21)
  elif k=='blanket':
   rect(-19,-9,38,19,'b67e4e');l([(-9,-9),(-10,10)],'f3cf87',2);l([(9,-9),(9,10)],'f3cf87',2)
  elif k=='table':rect(-20,-7,40,6,'96674c');rect(-17,-1,3,13,'584132');rect(13,-1,3,13,'584132')
  else:
   rect(-15,-9,30,18,'ffedc4'if k!='card'else 'fff8e5')
   if k=='ticket':
    l([(7,-9),(7,9)],M,.71);rect(-14,-8,20,5,R,0,None)
    for j in range(4):l([(9+j,-6),(9+j,6)],K,.46 if j%2 else .85)
   elif k=='card':
    rect(-14,-8,28,5,U,0,None)
    eye(-9,2,3.1,3.6,Y,.63);l([(-3,1),(11,1)],K,.93);l([(-3,4),(5,4)],K,.68)
   elif k=='map':
    for j in [-6,6]:l([(j,-9),(j,9)],'b3a88f',.56)
    l([(-11,-3),(-4,5),(1,-1),(10,1)],R,1.8)
    q.eye(10,1,1.8,1.8,R)
   if k in ('paper','ticket') and not tag:
    for j in range(3):l([(-12,j*3-1),(3-3*(j==2),j*3-1)],M,.71)
   if tag:txt(*q(-3,2),tag,4.1*z,K,18*z)
 elif k in ('phone','radio','remote','alarm'):
  isradio=k=='radio';w=11 if isradio else 9
  if isradio:l([(-6,-12),(-8,-23)],K,1.72)
  rect(-w,-14,w*2,28,'424d50',1.24)
  rect(-w+2,-11,w*2-4,12 if k=='phone'else 9,'bad9b0' if b>.4 else '63878c',.82)
  if tag:txt(*q(0,-6),tag,4.1*z,K,w*1.56*z)
  else:l([(-6,-7),(-3,-7),(-1,-10),(2,-4),(4,-7),(6,-7)],'fff3b4',.89)
  if k=='phone':
   for j in [-1,1]:eye(j*3.4,6,2.36,2.36,G if j>0 else R,.44)
   l([(-2.3,11),(2.3,11)],'b3aea0',.75)
  elif k=='alarm':
   eye(0,6,4.6,4.6,R if b>.4 else Y)
  else:
   for j in range(4):l([(-7,j*2.32+1),(7,j*2.32+1)],K,.99)
   q.eye(6,11,1.2,.96,'bded83' if b>.4 else R)
  if b>.36 and not tag and k!='remote':p.waves(x,y,15*z,t/30,.65*z,n=2,span=.34)
 elif k=='battery':
  rect(-4,-14,8,4,'acafb1');rect(-8,-11,16,24,'506764');rect(-7,-10,14,5,'ecb03b',0,None)
  l([(-3,2),(3,2)],W,1.13);l([(0,-1),(0,5)],W,1.13)
  for j in range(3):rect(-5+3.67*j,7,2.3,3,'bed577'if b>(j+.25)*.31 else '273d3a',0,None)
 elif k in ('box','case'):
  if k=='case':
   l([(-5,-10),(-5,-15),(5,-15),(5,-10)],K,2.81);l([(-5,-10),(-5,-15),(5,-15),(5,-10)],'916144',1.18)
   rect(-17,-10,34,23,'b17146',1.35)
   for j in [-10,10]:rect(j-1.9,-10,3.8,23,'784537',.73);rect(j-2.3,-2,4.6,4.5,Y,.69)
   if tag:rect(-7,-4,14,9,'f8e4ba',.74);txt(*q(0,.5),tag,4.5*z,K,11*z)
   l([(-4,8),(4,8)],'e6b672',1.1)
  else:
   rect(-16,-11,32,23,'c08d63',1.22);rect(-17,-12,34,6,'d6a672',.96)
   rect(-3,-12,6,10,'ecce91',.56);rect(-10,0,12,7,W,.61)
   l([(-8,2.7),(.5,2.7)],M,.85);l([(-8,4.7),(-3,4.7)],M,.77)
 elif k=='key':
  l([(-6,-3),(11,7)],K,4.2);l([(-6,-3),(11,7)],Y,2.45)
  for j in [4,8]:l([(j,j*.57),(j-2,j*.57+3.35)],K,2.93);l([(j,j*.57),(j-2,j*.57+3.35)],Y,1.61)
  eye(-7,-4,6.4,6.4,'f3b742');eye(-7,-4,3.3,3.3,'725d47',.76)
 elif k in ('coin','ring','wheel','compass','ball','button'):
  if k=='ball':
   eye(0,0,12,12,'d26942',1.22)
   for j in [-1,1]:l([(8*j,-9),(4*j,-4),(3*j,1),(7*j,9)],K,.86)
   l([(-12,0),(12,0)],K,1.07)
  elif k=='button':
   rect(-16,3,32,8,'765e47');rect(-14,-1+6*b,28,6,'985041')
   eye(0,6*b-2,14,7,'df4f38' if b<.37 else '88ae70',1)
   l([(-8,-3+6*b),(-4,-5+6*b),(2,-6+6*b)],'ffd5a4',1.21)
  elif k=='ring' or k=='wheel':
   ring0(0,0,12,K,7);ring0(0,0,12,'c6583a',5)
   for j in range(4):
    h=j*pi*.5
    if k=='wheel':l([(0,0),(11*cos(h),11*sin(h))],K,1.94)
    else:l([(12*cos(h-.21),12*sin(h-.21)),(12*cos(h+.21),12*sin(h+.21))],W,4.87)
   if k=='wheel':eye(0,0,4.4,4.4,M)
  else:
   eye(0,0,12,12,'efb24a');eye(0,0,9.2,9.2,W if k=='compass' else 'f6c870',.72)
   if k=='compass':
    shape([(-2,-1),(3,-8),(2,1),(-4,7)],R,.6);q.eye(0,0,1,1)
   else:txt(x,y,tag or '1',10*z,M,14*z)
 elif k in ('cup','bucket'):
  if k=='cup':
   q.path([(-6,-5),(-21,-12),(-19,8),(-6,5)],None,3.2)
   shape([(-10,-9),(10,-9),(8,9),(-8,9)],'e8e4cd',1.2)
   eye(0,-8.5,10,3,'8d5836');q.eye(1,-9,4,.55,'e2c592')
   shape([(-3,-1),(0,1),(3,-1),(0,5)],R,.62)
  else:
   l([(-11,-7),(-5,-16),(6,-16),(11,-7)],K,1.94)
   shape([(-13,-9),(-9,13),(9,13),(13,-9)],'d56c40',1.27)
   l([(-10,6),(10,6)],Y,2.1)
   eye(0,-9,13,3.45,'94c2c3'if b>.5 else '794536')
 elif k=='bottle':
  shape([(-5,-13),(5,-13),(5,-8),(8,-4),(8,14),(-8,14),(-8,-4),(-5,-8)],'c3d8d2',1.06)
  rect(-5,-16,10,4,U,.85);rect(-7,-2,14,10,'478da4',0,None);rect(-4,1,8,4,W,0,None)
  l([(-5,-6),(-4,-8)],W,1.82)
 elif k in ('torch','whistle'):
  rect(-11,-4,17,8,'435260')
  if k=='torch':
   shape([(3,-5),(12,-9),(12,9),(3,5)],'cb9943');eye(12,0,3,9,'fff5ca')
   rect(-4,-6,4,3,R,.58)
  else:
   eye(7,0,8,8,'d1a046');rect(2,-7,4,4,K,.6)
   if b>.4:p.waves(x+13*z*d,y,5*z,t/30,.64*z,n=2,span=.6)
 elif k in ('lamp','bulb'):
  eye(0,-4,10,10,'ffde82'if b>.4 else 'b3bec0',1.26)
  l([(-1,7),(-3,-3),(0,1),(3,-3),(1,7)],M,1)
  rect(-5,5,10,7,'939896',1)
  for j in (7,9,11):l([(-4,j),(4,j-1)],K,.58)
  if b>.4:flash(x,y-7*z,z);p.glow(x,y-3*z,z*24,'ffe291',.55)
 elif k in ('plug','wire','rope','hook'):
  if k in ('rope','wire'):
   for j in range(4):ring0(-3.2+j*2.2,-1.7+j*1.1,10.6,K,4.27);ring0(-3.2+j*2.2,-1.7+j*1.1,10.6,'b88850' if k=='rope'else '52928b',2.72)
   l([(9,5),(17,12),(21,11)],K,2.14)
  elif k=='hook':
   l([(2,-13),(2,6),(-1,10),(-6,10),(-9,5),(-8,1),(-6,5)],K,3.92)
   l([(2,-13),(2,6),(-1,10),(-6,10),(-9,5),(-8,1)],'a9b8b1',2)
  else:
   l([(-7,0),(-17,1),(-23,7)],K,2.77)
   for j in [-4,4]:l([(6,j),(15,j)],K,3.2);l([(6,j),(15,j)],'b4c2b9',1.72)
   rect(-8,-8,16,16,'59473e');l([(-5,-4),(-5,4)],'b79669',1.3)
 elif k=='duck':
  eye(-1,3,14,8,'f1bd35');eye(8,-5,7,7,Y);q.eye(10,-6,1,1)
  shape([(14,-6),(20,-4),(14,-2)],R,.72);q.eye(-4,3,5.5,3.21,'d69135')
 elif k in ('pencil','wrench','hammer','net'):
  l([(0,-8),(0,12)],K,5.34);l([(0,-8),(0,12)],'b0bdb5' if k=='wrench' else 'd39841',3.28)
  if k=='wrench':
   shape([(-2,-5),(-7,-10),(-6,-16),(-3,-11),(2,-11),(5,-17),(7,-10),(2,-5)],'b3beba')
   eye(0,12,3.61,3.61,'b2bebb');q.eye(0,12,1.24,1.24)
  elif k=='pencil':shape([(-2,-8),(0,-14),(2,-8)],'ead5ac',.87);rect(-2.1,10,4.2,3.6,'bc6b63',.62)
  elif k=='net':
   ring0(0,-12,11,K,2.41);ring0(0,-12,11,'528990',1.41)
   for j in (-6,-2,2,6):
    h=sqrt(100-j*j);l([(j,-12-h),(j,-12+h)],'b4c6bd',.78);l([(-h,j-12),(h,j-12)],'b4c6bd',.78)
  else:rect(-11,-12,21,9,'697a7e');rect(-13,-13,5,11,'849691')
 elif k in ('shell','feather','flower'):
  if k=='flower':
   l([(0,-4),(1,14)],G,2.2);q.eye(4,7,4,1.85,G)
   for j in range(6):eye(5.5*cos(j*1.047),-7+5.5*sin(j*1.047),4.8,4.8,'dc715b',.62)
   eye(0,-7,4,4,Y,.68)
  elif k=='shell':
   shape([(-3,9),(-14,-3),(-11,-8),(-7,-8),(-4,-12),(0,-11),(3,-13),(7,-9),(12,-8),(14,-3),(4,9)],'efb195')
   for j in (-10,-4,1,6,11):l([(0,8),(j,-7)],'a96554',.87)
  else:
   shape([(-6,9),(-6,-4),(0,-10),(8,-15),(8,-5),(4,2),(-3,8)],W)
   l([(-10,15),(4,-8)],K,1.03)
 elif k=='cone':
  shape([(-10,11),(10,11),(2,-14),(-2,-14)],'d6673a')
  rect(-13,10,26,4,'705144',1)
  shape([(-6,-1),(-4,-6),(4,-6),(6,-1)],W,0,None)
 elif k in ('sock','glove','boot'):
  shape([(-6,-12),(5,-12),(5,2),(12,5),(12,11),(-5,11)],'b7593e'if k=='sock'else 'e5af40'if k=='glove'else '466064')
  rect(-7,-13,13,4,'f2d9a0',.72)
  if k=='glove':shape([(3,-2),(11,-7),(13,-4),(4,3)],Y,.78)
  l([(-4,8),(11,8)],K,.65)
 elif k in ('mask','helmet'):
  if k=='helmet':
   eye(0,-1,14,12,Y);rect(-16,1,34,5,'da8b2e');l([(-3,-11),(-3,-1)],M,1)
  else:
   rect(-13,-7,26,14,'83c0c1',1);l([(-12,-6),(-18,-1),(-12,6)],K,.93);l([(12,-6),(18,-1),(12,6)],K,.93)
   for j in (-3,0,3):l([(-10,j),(10,j)],W,.67)
 elif k=='bow':
  for j in (-1,1):shape([(0,-1),(12*j,-8),(13*j,8),(0,2)],'c44a3b');l([(2*j,2),(6*j,11)],'9c3629',3.4)
  eye(0,0,3.2,3.2,'db5c48')
 elif k=='cake':
  rect(-12,-4,24,13,'cd7646');rect(-12,-4,24,5,'ffe1b9');eye(0,-8,4,4,R)
 elif k=='umbrella':
  l([(0,-17),(0,13),(-4,17),(-8,13)],K,2.6)
  q.path([(-21,-1),(-17,-22),(18,-22),(22,-1),(14,-7),(6,-4),(0,-1),(-7,-5),(-15,-6),(-21,-1)],'bd5141',1.04)
 elif k in ('oxygen','cylinder'):
  rect(-3,-19,6,7,'967d51',.9);rect(-5,-19,10,3,'cd5939',.74)
  eye(0,-8,8,6,'ffcd57'if k=='oxygen'else'6a9e9b')
  rect(-8,-8,16,26,'ffcd57' if k=='oxygen'else'6a9e9b',1.05);rect(-8,13,16,5,'505753',.8)
  rect(-7,-6,14,13,'fff2d0',.55);txt(*q(0,0),tag or ('O2' if k=='oxygen'else '1'),6.33*z,K,11*z,2)
  l([(-5,8),(-5,12)],W,1.1)
 elif k=='cork':
  shape([(-9,-8),(9,-8),(7,10),(-6,10)],'bd8147');eye(0,-8,9,3,'e4b36c')
  for i in range(8):l([(-4+i%3*3,-4+i*1.53),(-3+i%3*3,-3.93+i*1.53)],'78492d',.68)
 elif k=='fuse':
  rect(-14,-5,28,10,'a6d1c8',1);l([(-10,0),(-6,-2),(-3,1),(3,-1),(6,1),(10,0)],'b46e39',1.1)
  for j in [-1,1]:rect(-3+j*11,-6,6,12,'c19a61',1)
  l([(-6,-3),(7,-3)],W,.86)
 elif k=='tape':
  shape([(4,-3),(18,4),(17,13),(7,9)],'e0b251',.93)
  eye(0,0,12,11,'e8bd5d');eye(0,0,7,6,'ffefcf');eye(1,0,5,4,'7d6847',.5)
  l([(-8,-4),(-5,-7),(-3,-8)],'f9dc8b',1.06)
 elif k in ('raft','boat'):
  if k=='raft':
   eye(0,2,21,7,'dc7535');eye(0,0,17,5,'8c4d33')
   shape([(-21,0),(-19,6),(16,7),(21,0)],'e88939',1)
   for j in [-1,1]:l([(12*j,2),(12*j,6)],W,3.26)
  else:
   shape([(-18,-5),(0,1),(17,-5),(9,8),(-10,8)],'e7dcbb')
   shape([(-9,-2),(1,-13),(9,-2),(1,1)],'fff5da');l([(1,-11),(1,1)],'ad977c',.67)
   shape([(-17,-4),(7,7),(-10,7)],'faf3d7',.71)
 elif k in ('ladle','paddle'):
  l([(-8,-17),(7,13)],K,3.26);l([(-8,-17),(7,13)],'d7b279',1.3)
  if k=='ladle':eye(6,12,8,5,'acbcba')
  else:shape([(1,9),(8,4),(15,17),(7,21)],'d49a57')
 elif k=='hose':
  for r in (7,11):ring0(0,0,r,K,5.24);ring0(0,0,r,'609674',3.27)
  l([(0,11),(8,13),(17,8)],K,5);l([(0,11),(8,13),(17,8)],'609674',3)
  shape([(12,8),(16,14),(21,10),(17,5)],'bd8a4e')
 elif k=='sandwich':
  shape([(-15,0),(16,-2),(14,9),(-13,10)],'d79651')
  l([(-15,3),(-6,0),(5,5),(14,1)],'568053',3.8)
  shape([(-16,0),(-9,-11),(13,-9),(16,-1),(-12,1)],'efc785')
  l([(-9,-8),(-11,-3),(-7,-3)],'fff3c4',1.1)
 elif k=='badge':
  shape([(-7,6),(-11,17),(-4,14),(0,18),(4,6)],'bd4336');eye(0,-1,12,12,Y);eye(0,-1,9.3,9.3,'fff0aa',.67)
  txt(*q(0,-1),tag or '1',10*z,K,15*z,2)
 elif k=='wrenchbox':
  l([(-7,-9),(-5,-14),(5,-14),(7,-9)],K,2.61);rect(-18,-8,36,21,'ac4937',1.31)
  rect(-19,-9,38,8,'df7047',1.14);rect(-3,-3,6,6,'ceb26f',.8)
 elif k=='magnet':
  path=[(-8,10),(-8,-4),(-5,-10),(4,-10),(8,-5),(8,10)]
  l(path,K,8.27);l(path,'ce5137',6.02)
  for i in (-1,1):rect(i*8-3,6,6,6,'c9cbbe',.83)
 elif k=='thermometer':
  rect(-4,-16,8,27,W,1);eye(0,10,6,5,'bd4832');l([(0,9),(0,5-18*b)],R,2.5)
  for j in range(5):l([(1,-12+4*j),(3,-12+4*j)],K,.53)
 elif k=='jar':
  shape([(-9,-12),(9,-12),(12,-8),(12,10),(9,13),(-9,13),(-12,10),(-12,-8)],'b7dbcf')
  rect(-11,3-9*b,22,9+9*b,'7eb1b2',.6);rect(-10,-15,20,5,'ba5438',1);l([(-9,-7),(-9,3)],W,1.17)
 elif k=='pin':
  shape([(0,15),(-10,-3),(-8,-10),(0,-14),(7,-10),(10,-4)],R)
  eye(0,-5,5,5,W)
 elif k=='lantern':
  l([(-9,0),(-9,-12),(0,-20),(9,-12),(9,1)],K,1.68)
  eye(0,1,10,12,'f1c76a' if b>.25 else '658185')
  for y in (-11,10):rect(-12,y,24,5,'435d58',.97)
  for x in (-6,6):l([(x,-6),(x,10)],K,.73)
  if b>.25:p.glow(*q(0,0),32*z,'ffd45f',.37)
 elif k=='vest':
  shape([(-15,14),(-16,0),(-11,-14),(-5,-14),(0,-2),(7,-14),(12,-14),(16,13)],'e97639')
  for y0 in (-2,7):rect(-15,y0,31,4,'453e34',.6);rect(-3,y0-1,6,6,'b5b8a3',.67)
 else:raise ValueError('Unknown item '+k)
