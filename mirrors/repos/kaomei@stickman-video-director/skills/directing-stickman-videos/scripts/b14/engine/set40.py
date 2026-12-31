from props40 import *
def tiles(y=166,night=False,a=0,closeup=False):
 B(-80,y,660,312 if closeup else 188,'979689' if night else 'c6b397','6b574a',1.1)
 c='71695e' if night else '9b8a78'
 for j in range(-5,6):
  x=240+j*65+a
  L([(x,y),(x+(x-235)*1.1,299)],c,.62)
 for j in [0,15,36,62,98,141]+([197,263] if closeup else []):L([(-35,y+j),(535,y+j)],c,.65)
def plant(x,y,z=1):
 q=Cel(x,y,z)
 for j in range(-2,3):
  a=sin(j*6.1)
  edge(q,[(j*3,-17),(j*9-4,-45+abs(j)*4),(j*13,-63+abs(j)*9),(j*8+5,-38+abs(j)*5),(j*2,-17)],'5d8063' if j%2 else '7e9858',.85)
 edge(q,[(-13,-23),(-9,0),(9,0),(13,-23)],'b65d3d',1.1)
 trail(q,[(-11,-20),(11,-20)],'dfb580',2.74)
def racks(x,y,w,h,mode=0):
 B(x,y,w,h,'795746','49362c',1.4)
 for j in range(4):
  v=y+h*(j+1)/4
  if (j+mode)%2:
   for k in range(3):
    B(x+4+w*.30*k,v-h*.196,w*.281,h*.18,['b0865b','b98559','ab895f'][k],'573c32',.78)
    B(x+w*.30*k+w*.13,v-h*.159,w*.071,h*.052,'e5dbc0',None)
  else:
   for k in range(8):
    s=(.09+(k*7+j*2)%5*.024)*h
    B(x+5+k*w*.11,v-s-1,w*.108,s,['7c9383','b89c7a','b06949','e6c89b','717780'][(k*3+j)%5],'59443c',.8)
  B(x,v-3,w,4,'d7ae79','513c2e',1)
 for i in [x,x+w-3]:B(i,y,4,h,'d0a37a','563e30',.77)
def upper(day,t,late=False):
 night=day>=18 or late
 p.sky('67737b' if night else 'c9c6ad','adab96' if night else 'f9e3bb')
 tiles(165,night);B(-20,144,535,21,'536567' if night else '909e84','5a5849',.7)
 for x in range(-30,520,118):
  B(x,-3,4,168,'8c8572','625c4e',.59)
  L([(x+49,0),(x+49,23)],'58473b',.73)
  B(x+15,21,73,5,'fff4cf'if not night else 'b7ac93','5c534d',.85)
def hall(day,t,show=True):
 upper(day,t,day==0)
 for j in range(2):
  x=20+349*j
  racks(x,54,84,111,j)
 for x in (126,268):
  B(x,47,84,118,'624f43','392d27',1.55)
  B(x+4,51,75,111,'917358'if day<18 else '5b534c',None)
  for j in range(3):
   L([(x+7+23*j,53),(x+7+23*j,161)],'423831',1)
 sign(116,32,101,22,'<  RETURNS',U)
 sign(261,32,99,22,'CAFE   >',G)
 B(205,26,18,148,'a68867','534332',1.22);B(201,166,25,9,M,K,.75)
 sign(207,47,14,13,'7',R)
 plant(361,171,.89)
 P([(234,166),(242,166),(228,294),(209,294)],'b5543d',None)
 L([(243,166),(230,292)],'6b5843',.77)
 for j in [-1,1]:
  q=Cel(240+112*j,223,1,0,-j)
  edge(q,[(-24,-3),(10,-3),(8,-8),(30,0),(6,8),(9,3),(-26,3)],'f2d788',0,None)
 if show:binred(93,184,1.14)
def counter(y=166,x=-12,w=510):
 B(x,y,w,152,'a47754','4f382c',1.3)
 for j in range(5):L([(x+w*j/5,y),(x+w*j/5,y+134)],'77563c',.94)
 B(x,y,w,11,'c59266','372519',1.45)
 B(x,y-6,w,8,'e5ba87','473127',.89)
def room(d,t,open=0,late=False,bks=0,light=True,show=True):
 dark=d>=18 or late
 p.sky('697780'if dark else 'e0c5a3','aba993'if dark else 'f4e2b9')
 tiles(171,dark)
 B(-20,139,550,32,'607675'if dark else '9fafa0','645748',.78)
 # Hearth, a night window with a drawn skyline, framed print, curtain
 B(108,90,95,74,'95654b',K,1.21);B(116,105,79,55,'483830',K,1.52)
 if light:
  for j in range(7):
   x=125+10*j;P([(x-8,154),(x-3,138),(x+2,130+8*sin(t*.2+j*2)),(x+9,154)],Y if j%2 else 'd97034',None)
 B(103,87,104,9,'d4a675',K,1)
 B(128,20,57,54,W,M,1.5);B(132,25,49,43,'829894',None);D(166,36,8,'ebbd6c')
 P([(132,62),(146,38),(164,53),(170,48),(181,63)],G,None)
 B(333,39,101,105,'384760'if dark else '90b7c3',K,1.42)
 for j in range(6):
  x=336+j*16;h=(j*17%4)*9+24;B(x,141-h,16,h,'384056'if dark else '879896',None)
  for i in range(2):B(x+4+i*7,147-h,3,4,'e1c685'if dark else 'afbaba',None)
 if d==26:
  for j in range(16):
   x=340+j*5.6;y=46+(t*4+j*19)%78;L([(x,y),(x-4,y+13)],'b5cddb',.57)
 for j in range(2):L([(337+j*47,40),(337+j*47,139)],M,3)
 B(328,131,111,12,M,'4e3425',1);B(326,144,107,26,'77908b',K,.83)
 B(403,26,99,147,'493d38',K,1.44)
 w=36+52*(1-open)
 for j in range(7):
  x=500-w+j*w/7
  P([(x,27),(x+w/7+1,27),(x+w/7+1,175),(x-6,177)],'986652' if j%2 else 'b87b5b','603e31',.87)
 B(398,23,105,6,'dfbe8b',K,1)
 if show:racks(6-bks,15,94,162);plant(104,184,.86)
 clock(266,49,1.09,532 if d==29 else 539 if late else 765,t/30)
 # warm pool
 O(254,199,148,28,'987462'if dark else 'b66f50','624438',.9)
 O(254,199,138,22,None,'e5b779',1.24)
def tapset(x,y,z=1):
 q=Cel(x,y,z)
 trail(q,[(0,0),(0,-28),(3,-32),(17,-32),(22,-28),(22,-20)],K,5.3)
 trail(q,[(0,0),(0,-28),(3,-32),(17,-32),(22,-28),(22,-20)],'aaa999',3.17)
 trail(q,[(-8,-11),(8,-11)],K,4);q.eye(-7,-11,2.2,1.67,R)
def kitchen(d,t):
 dark=d>=18
 p.sky('677779'if dark else 'b3b9a4','b0987d'if dark else 'eddfbd')
 tiles(175,dark)
 for i in range(1,5):
  for j in range(16):B(j*32-10,i*20,32,20,'84918a'if dark else 'd3ceaf','9b9882',.52)
 B(20,19,70,155,'cccab5','474337',1.54)
 L([(20,71),(90,71)],K,1.16)
 for j in [52,83]:B(78,j,4,13,M,K,.9)
 B(29,37,18,21,'f0d38e',M,.58);D(38,39,2,R)
 for j in range(2):
  x=97+j*65;B(x,-3,64,54,'a97a56',K,1);bolt(x+54,42,2)
 counter(108,90,340);tiles(177,dark)
 B(94,119,338,59,'897458'if dark else 'b68b66',K,.86)
 for j in range(5):B(100+65*j,127,60,47,'cfa579','5e4533',1);bolt(147+65*j,136,2)
 O(164,101,39,4,'68584a',K,.94);tapset(141,100)
 clock(310,50,1.15,532 if d==29 else 539,t/30)
 plant(408,102,1.12);B(437,0,61,176,'624b3c',K,1.3)
def detail(x,y,z,what=0):
 q=Cel(x,y,z)
 if what%3==0:
  edge(q,[(-6,-6),(-3,-11),(-3,-15),(3,-15),(3,-11),(6,-6),(6,14),(-6,14)],'aacbd2',.94)
  trail(q,[(-3,-14),(3,-14)],U,3.3);trail(q,[(-5,2),(5,2)],W,6)
 elif what%3==1:
  edge(q,[(-8,-13),(8,-13),(8,14),(-8,14)],'ce9248',1);q.eye(0,-4,6,6,'ebc999');trail(q,[(-6,7),(6,7)],R,4)
 else:tin(x,y+4*z,z)
def pantry(x,y,z):
 B(x,y,169*z,130*z,'684939',K,1.39)
 for j in range(3):
  for k in range(7):
   detail(x+(15+k*22)*z,y+(27+j*43)*z,z*1.19,j)
  B(x,y+(42+j*42)*z,170*z,5*z,'d1ae7f',K,.98)
  B(x+z*(46+j*30),y+(42+j*42)*z,16*z,7*z,W,K,.51)
  txt(x+z*(54+j*30),y+(45+j*42)*z,['1.25','2.00','0.89'][j],z*4.6,K,13*z)
