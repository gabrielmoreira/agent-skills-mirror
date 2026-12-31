"""Reusable two-dimensional sets, in 480x270 world units. Every call paints an opaque plate."""
from outside42 import *
import set40
from set40 import racks,tiles,upper
import math
def ceiling(q,y=24):
 dark=is_dark(q)
 B(-76,-63,655,y+63,'46545c'if dark else '8f978d','594e44',1.2)
 B(-76,y-3,655,4,'585451','423d38',.72)
 for j in range(-1,4):
  x=19+147*j
  L([(x+64,-6),(x+64,y+2)],'67594c',.95)
  B(x,y-13,91,6,'bbb492' if dark else 'fff5d3','514538',.88)
  if q.light!='blackout':L([(x+3,y-10),(x+87,y-10)],'fff9d8',2.0 if not dark else .9)
def kelp(x,y,z,t,c):
 for j in (-1,0,1):
  dx=j*8;h=(38-abs(j)*9)*z
  k=sin(t*.054+x*.06+j)*3.5*z
  P([(x+j*4*z,y),(x+(dx-3)*z-k*.48,y-h*.45),(x+dx*z+k,y-h),(x+(dx+3)*z-k*.48,y-h*.43),(x+(j*4+1)*z,y)],c,None)
def tank(q,t,bottom=141,close=False):
 dark=is_dark(q)
 p.sky(*(('315363','597a7a')if dark else ('8ec8c4','336072')))
 for j in range(7):
  x=-65+102*j+6*sin(.028*t+j)
  P([(x,-25),(x+21,-25),(x-3,bottom*.46),(x-36,bottom*.8)],'3c6071'if dark else '91c9c4',None)
  L([(x+38,0),(x+11,bottom*.72)],'466a75' if dark else 'a1d0c9',1.34)
 for j in range(11):kelp(-28+54*j,bottom-1,.92+abs(sin(j*4))*1.72,t,'325965'if dark else '4f8b87')
 for j in range(10):
  x=(642-j*48-.61*t)%654-72;y=49+22*sin(1.7*j)+6*sin(.044*t+2.2*j)
  fish(Cel(x,y,.42+.07*(j%3),-.081*cos(t*.05+j),-1),t+5*j,'679997'if not dark else '59858b',fin=False)
 if q.state not in ('empty','dry'):
  if q.state!='calm':
   x=240+q.d*(-112+226*q.u) if q.state=='shark' else ((.76*t+137)%774)-139
   shark(x,81+17*sin(.018*t),1.68 if q.state=='shark'else .91,t,q.d if q.state=='shark'else 1,'365b68' if dark else '487580')
  for j in range(4):
   x=39+155*j
   jelly(x+10*sin(t*.026+j),62+11*sin(t*.057+j)+29*(j%2),.59+.28*(j%2),t+j*8,'d7b89d' if j%2 else 'c2a1a8')
  for j in range(6):
   x=(1.033*t+68*j)%624-73;y=104+17*cos(j*17.41+.037*t)
   fish(Cel(x,y,.86+.19*(j%2),.096*sin(t*.07+j)),t+j*5,('d6894a','e3b76a','c36343')[j%3])
 for j in range(6):
  x=j*96+18
  for k in range(5):
   y=bottom-(t*(.65+.047*j)+31*k+18*j)%bottom;r=.94+1.17*abs(sin(.4*k))
   O(x+4*sin(y*.16+3*j),y,r,r*1.08,None,'98c4c4' if dark else 'd1e9dd',.64)
 for i in range(13):
  x=i*43-14
  O(x,bottom-2,31,6+abs(sin(i*2.3))*10,'32545a' if dark else '436d6b')
  if i%3:kelp(x-3,bottom,1.13+.42*cos(6.7*i),t,'407365' if dark else '639580')
 for j in range(4):
  x=5+137*j
  if not close:B(x,0,6,bottom,'334f55','303c40',.74)
  L([(x+25,33),(x+13,58)],'bbd7cc'if not dark else '70999e',1.59)
  L([(x+20,56),(x+16,65)],'c5ddd1'if not dark else '769ba1',.95)
 B(-65,bottom,609,52,'465e5d' if dark else '587572','263d3c',1.4)
 B(-65,bottom,609,6,'9caa99','354e4d',1.11)
 if not close:
  tiles(bottom+25,dark)
  ceiling(q,19)
  for x in (14,400):
   B(x,149,61,12,'324749','132721',.74)
   for j in range(3):L([(x+5,152+3*j),(x+22+(j+2)*7,152+3*j)],'e6debc',.61)
  if q.zone=='tunnel':
   for w in (174,225,302):
    L([(240+w*cos(-math.pi*j/28),169+w*.76*sin(-math.pi*j/28)) for j in range(29)],'304747',7)
  if q.state=='crack':
   cracks(333,84,1.41,q.u)
def cracks(x,y,z,u):
 for j in range(6):
  a=j*1.047+.29
  pts=[(x,y)]
  for i in range(4):
   h=a+(-.31 if i%2 else .49)+.18*sin(j*i+3)
   r=z*8*(1+.64*sin(j*2+.5))*e(u,.04+i*.126,.166+i*.126)
   pts.append((pts[-1][0]+r*cos(h),pts[-1][1]+r*sin(h)))
  L(pts,'def3eb',1.21)
def transit(q,t):
 dark=is_dark(q);rail=q.zone=='platform' or q.place=='station' and q.zone!='gate'
 sky(q,t);B(-52,114,610,61,'686b64'if dark else '95968e',None)
 if rail:
  here=q.state in ('closed','open','arrive')
  a=0 if here else (t*2.83)%194
  if q.state=='arrive':a=-339*(1-e(q.u,0,.71))
  for j in range(-2,6):
   x=j*194+a-51
   B(x,47,191,110,'cdbea1','4b423a',1.47)
   B(x,102,191,26,'b5553d','753825',.84)
   for k in [0,1,2]:B(x+62+k*43,64,36,31,'405360' if dark else '729097','574e40',1.64)
   B(x+9,59,48,89,'485450',K)
   gap=8*e(q.u,.55,.94) if q.state in ('open','arrive')else 0
   for i in [0,1]:
    xx=x+9+i*24+(2*i-1)*gap
    B(xx,59,24,89,'c5b69a','6b5744',.86);B(xx+4,65,16,28,'557589','584943',1)
  B(-63,146,624,19,'6b655c','423731',1.06)
  for j in range(10):
   x=j*54-15;L([(x,150),(x+28,150)],'eac450',3.5)
 else:
  plane((t*1.31)%702-105,53+22*cos(.013*t),.65,t)
  plane(289+7*sin(.005*t),112,1.96,t)
  for j in range(9):B(64*j-18,0,5,159,'7c807c','4c4740',.81)
  B(-48,143,606,22,'596867','3a4944',1.08)
  L([(-53,89),(530,89)],'525f60',3.06)
 tiles(165,dark)
 ceiling(q,26)
 board=word(q,'TRACK  5','五号站台') if rail else word(q,'GATE  12','十二号登机口')
 if q.zone=='belt':board=word(q,'BAGGAGE','行李提取')
 for x in (75,161):L([(x,20),(x,34)],K,1.13)
 sign(53,32,129,23,board,U)
 clock(425,44,1.09,q.minute+(t-q.start)/1800,t/30)
 if q.zone=='belt':
  B(-61,124,610,45,'515f63','352e28',1.27)
  for j in range(23):L([(-46+j*26+(t%26),125),(-51+j*26+(t%26),132)],'9baca5',3.1)
  B(-61,138,610,21,'918f80','363330',.91)
  for j in range(5):item(('case','crate','bag','case','box')[j],(j*129+t)%646-77,103+3*(j%3),1.3,t)
 elif q.zone!='platform'and not rail:
  for j in range(6):
   x=39+81*j
   B(x+3,145,5,22,K,None);B(x+47,145,5,22,K,None)
   B(x,113,57,34,'4b6877','34393b',.87);B(x-2,141,61,9,'526e7b',K,1.01)
def coastal(q,t):
 dark=is_dark(q);sky(q,t,False);hills(t);waves(-68,101,648,72,t,dark)
 boat(200+161*sin(.0027*t),118,.86,t)
 for j in range(4):bird((t*.72+j*37)%620-68,59+12*sin(t*.024+j*7.4),.48,t+j*7)
 if q.place!='beacon':lighthouse(351,113,.57,t)
 for j in range(-1,5):B(13+j*126,12,9,132,'957150','503e32',1.17)
 B(-67,129,635,39,'865f44','523528',1.08)
 B(-67,127,635,7,'c39661','4c382f',.93)
 for j in range(4):L([(-49,134+8*j),(526,134+8*j)],'5d4434',.58)
 tiles(166,dark);ceiling(q)
 item('ring',425,85,1.71,t)
 item('rope',432,143,1.84,t)
 if q.place=='beacon':
  B(41,92,55,76,'996e4e',K,1.27);B(31,86,74,8,'cc9859',K)
  item('lamp',68,61,2.33,t,state=q.light!='blackout')
  if q.light!='blackout':p.glow(68,49,65,'ffe698',.36)
def controls(q,t):
 dark=is_dark(q);upper(21 if dark else 7,t)
 for j in range(7):
  x=j*76-24
  B(x,29,71,134,'536565'if dark else '829089','403b34',1.09)
  B(x+6,38,58,39,'344341','222927',1.36)
  col='e49665'if j==1 or q.light=='red'else 'abce9b'
  L([(x+9,58),(x+22,58),(x+27,59),(x+32,51+4*sin(.18*t)),(x+34,66),(x+39,56),(x+46,58),(x+59,58)],col,1.3)
  for k in range(4):
   D(x+12+k*15,88,3.75,'d65b3e' if (j+k+t//12)%5==1 else '97b773','453f34',1.04)
   y=103+9*k;L([(x+11,y),(x+42,y)],'414a47',2.48)
   B(x+11+int((k*17+j*99)%30),y-2,4,4,'c6b88c',K,.73)
  for k in range(5):L([(x+9,140+k*4),(x+62,140+k*4)],'424a48',1.19)
 if q.zone=='pump':
  for j in (0,1,2):
   x=j*181+72
   L([(x,-30),(x,70),(x+16,81),(x+16,173)],'3a332e',20)
   L([(x,-30),(x,70),(x+16,81),(x+16,173)],'977b5a',17)
   L([(x-5,-30),(x-5,67)],'b59f78',3)
   item('wheel',x,64,1.44,t,q.u*.85)
def public(q,t):
 dark=is_dark(q);upper(20 if dark else 3,t)
 site=q.place
 c,b,g=SITES[site][2:]
 if q.zone=='stock':
  for i in range(5):racks(-16+105*i,29,94,136,i)
  for i in range(4):item(('case','box','crate','bag')[i],48+138*i,147,1.43,t)
 elif q.zone=='counter' or site in ('bakery','market','mall','library'):
  for i in range(3):racks(i*156-20,39,148,125,i)
  if site in ('bakery','market'):
   for j in range(6):
    x=58+j*69
    B(x-31,115,64,50,'b58157',K,1)
    for i in range(4):item(('bun','apple','bread','can')[j%4],x-21+i*13,108+sin(j+i)*3,.72,t)
    B(x-30,114,64,12,'92694c',K,.93)
  if site=='library':
   for i in range(3):
    B(86+132*i,127,87,39,'81614b','4c3627',1);B(80+132*i,121,99,9,'c99967','54392b',1.12)
    lamp(97+132*i,121,.64,not dark)
  sign(353,26,112,24,name(q),b)
 elif site=='cinema':
  B(56,21,366,123,'473333',K,1.92);B(63,26,351,105,'d2c9a9',K)
  D(239,76,39,'decfa9','857857',.86)
  L([(239,37),(239+39*sin(.112*t),76-39*cos(.112*t))],'887359',1.6)
  txt(239,76,str(9-(t//30)%10),39,'6a5849')
  for j in range(11):
   x=j*49-14;B(x,135,42,31,'9c5040',K,1.26);B(x-2,158,46,11,'703e37',K,.86)
 elif site=='museum':
  for x in [59,401]:B(x-15,13,30,153,'d3c4a9','6a5947',1.21)
  B(121,132,231,34,'a08c75',K);B(114,130,245,9,'e2cb9e',K)
  # Curved rib cage, tail, skull, legs.
  for i in range(5):
   x=212+12*i
   L([(x,79),(x+8,94),(x+9,114-i*2)],'755d44',5.5)
   L([(x,79),(x+8,94),(x+9,114-i*2)],'ede1bb',3.6)
  for pts in [[(142,105),(174,87),(213,77),(277,80),(299,47),(319,49)],[(216,82),(197,99),(202,129),(213,129)],[(270,80),(264,105),(279,130),(287,130)]]:
   L(pts,'674e36',7);L(pts,'efddb1',4.74)
  P([(314,39),(341,44),(351,58),(316,56),(310,49)],'f2e0b8','735439',1.26);D(320,46,3.1,'5e4530')
 elif site in ('school','clinic'):
  B(86,34,265,91,'446a5e',K,1.1);B(80,120,277,5,'946b45',K,.71)
  if site=='clinic':
   B(199,42,27,67,'ece6cb',None);B(178,62,71,27,'ece6cb',None)
   item('bottle',97,103,1.41,t)
  else:
   txt(212,78,'2 + 2 = ?',24,'efdeb7',186)
  clock(387,54,1.06,526+t/100,t/30);plant(56,168)
 elif site=='garage':
  for i in range(4):
   x=62+i*117;B(x-52,35,94,126,'84664f',K,1.15)
   for j in range(4):item(('wrench','hammer','wire','wheel')[(i+j)%4],x-26+42*(j%2),67+56*(j//2),1.51,t)
 elif site=='camp':
  for i in range(16):B(-39+36*i,13,36,152,'a87952','664435',.94)
  B(132,39,207,95,'8da091','432d1c',2.1)
  for i in range(5):
   x=149+38*i;P([(x-18,121),(x,51+9*sin(i)),(x+22,121)],'426653',None)
  B(231,37,9,99,'a87952',K);item('lamp',50,118,2.1,t,state=not dark)
 else:
  for i in range(4):
   x=13+124*i;B(x,32,79,133,'75523f',K,1.36);B(x+6,39,67,124,'9e795a','47352b',1)
   B(x+29,59,22,16,b,K);txt(x+40,67,str(107+i),10,W,20)
   D(x+62,111,3.1,g,K,.68)
  plant(114,170,.94)
def stage_set(q,t):
 if q.zone in ('outside','deck'):facade(q,t)
 elif q.zone in ('pump','control'):controls(q,t)
 elif q.zone=='kitchen':set40.kitchen(20 if is_dark(q)else 3,t)
 elif q.zone=='room':set40.room(20 if is_dark(q)else 4,t,light=q.light!='blackout',show=False)
 elif q.zone in ('stock','counter'):public(q,t)
 elif q.zone in ('tank','tunnel'):tank(q,t)
 elif q.zone=='gate' and q.place not in ('airport','station'):
  if q.place=='aquarium':tank(q,t)
  elif q.place in ('harbor','beacon'):coastal(q,t)
  else:public(q,t)
  B(-80,-44,671,78,'544838',K,1.72)
  for x in (15,428):
   B(x,24,37,282,'957857',K,1.8);B(x+6,27,6,251,'b19471',None)
   for y in [45,183,219]:D(x+28,y,3.2,'c9c8ab',K,.73)
  B(135,6,210,37,'365650',K,1.74)
  txt(240,25,q.sign or word(q,'EXIT','出口'),19,'f6d699',181,2)
 elif q.zone in ('platform','belt','gate'):transit(q,t)
 elif q.place=='aquarium':tank(q,t)
 elif q.place in ('harbor','beacon'):coastal(q,t)
 elif q.place in ('airport','station'):transit(q,t)
 else:public(q,t)
 if getattr(q,'layers',None):
  from layers42 import tracks
  tracks(q,t,'back')
def waterline(q,t,y=202):
 waves(-68,y,630,132,t,is_dark(q))
 for j in range(7):
  x=j*81-22;L([(x,y),(x+25,y+sin(t*.122+j)),(x+47,y),(x+69,y-2*cos(.095*t+j)),(x+81,y)],'bbe2d6',1.81)
