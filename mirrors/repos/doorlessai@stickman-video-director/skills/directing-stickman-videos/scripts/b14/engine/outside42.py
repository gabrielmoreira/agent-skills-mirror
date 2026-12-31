"""Exterior establishing shots. Cast, props and the sky move on separate layers."""
from creatures42 import *
SITES={
 'aquarium':('OCEAN PARK','海洋馆','447e88','315462','e9c578'),
 'airport':('TERMINAL 3','三号航站楼','728b95','3a596e','f3c15a'),
 'station':('CENTRAL','中央车站','537c75','324f4c','edcc93'),
 'harbor':('EAST PIER','东码头','8b6b51','654637','efd3a0'),
 'beacon':('LIGHTHOUSE','灯塔','c4744d','904632','f5d89e'),
 'museum':('MUSEUM','博物馆','aa8662','78583d','ffe1a3'),
 'cinema':('CINEMA','电影院','9c5040','673638','ffcc72'),
 'library':('LIBRARY','图书馆','668578','314c4d','f5d582'),
 'market':('MARKET','超市','608362','36573e','ffdd78'),
 'hotel':('HOTEL','酒店','865961','513847','ffdc84'),
 'garage':('WORKSHOP','修理站','607984','404f5b','ffd076'),
 'clinic':('HOSPITAL','医院','759490','3b7068','ffebc3'),
 'bakery':('BAKERY','面包店','b96b49','8f4536','f9d089'),
 'camp':('RANGER STATION','林场','887352','52593e','f4cf8f'),
 'school':('WEST SCHOOL','西区学校','ab7047','81523c','ffd18a'),
 'mall':('STORE','商场','3f6486','29455b','ffc849'),
 'custom':('DEPOT','服务站','4c7883','334c55','f5cb81')}
def word(q,en,zh):return zh if q.lang=='zh'else en
def name(q):return q.sign or SITES[q.place][q.lang=='zh']
def is_dark(q):return q.light in ('night','blackout','red')
def sky(q,t,city=True):
 outside=getattr(q,'sky','')
 night=(outside=='night' if outside else is_dark(q));sunset=(outside or q.light)=='sunset'
 storm=q.weather in ('storm','rain')
 top,low=(('33455e','7a8588') if night else ('677e8a','b5c5c4')if storm else ('a28080','edba83')if sunset else ('76a3bc','d8ddc9'))
 p.sky(top,low)
 if not storm:
  D(385,46,21,'ffedbd'if not night else 'f7edce')
  if night:
   for n in range(39):
    D(19+((137*n)%458),10+59*sin(n*1.23)**2,.38+.45*(n%3==1),'fff4cb')
   D(379,40,18,'465870')
 for j in range(4):
  x=((134*j+t*(.08 if not storm else .26)+40)%644)-75;y=(16,39,60,26)[j]
  c='798d9d'if night else 'b3c2c3' if storm else 'f6deb8'if sunset else 'f4edda'
  for a,b,w,h in [(-13,1,22,3.6),(5,0,37,5.4),(-2,-3,15,6.3),(27,1,21,3.11)]:O(x+a,y+b,w,h,c)
 if city:
  for j in range(18):
   x=j*33-57;h=[87,114,91,70,103,69,114,96,75][j%9]
   B(x,h,35,110,'455663' if night else '9eabac',None)
   for k in range(3):B(x+5+9*k,h+5,4,8,'dfbb74'if (j+k)%4==1 and night else '667985' if night else 'bdc6bc',None)
def weather(q,t):
 if q.weather in ('none','clear'):return
 if q.weather in ('rain','storm','snow'):
  for i in range(53):
   snow=q.weather=='snow';f=1+(i%6)*.073
   x=(71*i*1.31-t*(.8 if snow else 2.3)*f)%546-26;y=(i*91.35+t*(1.4 if snow else 7.31)*f)%316-27
   if snow:D(x+3*sin(t*.036+i),y,.57+.5*f,'f8f2de')
   else:L([(x+2.3,y-7),(x,y)],'b0c9d0',.51)
 if q.weather in ('wind','storm','snow'):
  for j in range(6):
   x=486-(j*173+t*2.7)%610+41;y=54+j*33+4*sin(.04*t+j)
   L([(x+60,y-2),(x+33,y-.8),(x,y),(x-8,y-1)],'fff0ce',.56)
def hills(t):
 for j in range(11):
  x=61*j-50;y=89+45*abs(sin(j*2.88))
  P([(x-44,160),(x+17,y),(x+29,y+19),(x+40,y+11),(x+88,163)],'5c7e7e',None)
  P([(x-1,134),(x+17,y),(x+42,139)],'759296',None)
def waves(x,y,w,h,t,night=False):
 B(x,y,w,h,'466c79'if night else '6897a0',None)
 for j in range(36):
  xx=x+(77*j%max(1,w-30))+4*sin(t*.061+j);yy=y+4+((j*43)%(h-6))
  L([(xx,yy),(xx+7,yy+.71),(xx+18,yy+.43),(xx+23+(j%2)*8,yy-.45)],'779ba4'if night else 'a1c5be',.62)
def boat(x,y,z,t,d=1):
 q=Cel(x,y+sin(t*.11)*1.43,z,.024*sin(.084*t),d)
 edge(q,[(-28,-2),(29,-4),(19,8),(-19,8)],'814137',1)
 edge(q,[(-19,-3),(-16,-17),(11,-17),(16,-4)],'f0dfb9',.96)
 for i in range(3):edge(q,[(-12+i*8,-14),(-7+i*8,-14),(-7+i*8,-8),(-12+i*8,-8)],'5a8293',.64)
 trail(q,[(-6,-18),(-6,-30)],K,1.66)
 edge(q,[(-6,-29),(6,-27+1.51*sin(t*.34)),(-6,-24)],Y,.77)
 trail(q,[(-22,2),(23,1)],W,1.18)
 for j in range(3):trail(q,[(22-j*11,8),(5-j*11,10),(-8-j*11,9)],'f4ecd5',.94)
def lighthouse(x,y,z,t,lit=True):
 q=Cel(x,y,z)
 edge(q,[(-28,0),(-17,-95),(16,-95),(28,0)],'ebe1c9',1.55)
 for k in [0,1]:
  w=26-k*4;v=-12-43*k
  edge(q,[(-w,v),(-w+2,v-21),(w-2,v-21),(w,v)],'b4513d',.94)
 edge(q,[(-20,-94),(-20,-116),(20,-116),(20,-94)],'f4c35f'if lit else '63818c',1.72)
 for j in (-1,1):trail(q,[(9*j,-94),(9*j,-116)],K,1.44)
 edge(q,[(-24,-116),(0,-133),(25,-116)],'9c5036',1.4)
 trail(q,[(-24,-94),(23,-94)],K,3)
 trail(q,[(0,-132),(0,-140)],K,1.3)
 for j in [0,1]:
  h=-7-44*j
  edge(q,[(-5,h),(-5,h-11),(5,h-11),(5,h)],'374f5c',.82)
 if lit:
  h=t*.041;side=cos(h)
  if side>0:
   edge(q,[(17,-108),(17+256*side,-139),(17+256*side,-77),(17,-102)],'e8c688',0,None)
  p.glow(*q(0,-105),42*z,'ffb75c',.48+.34*cos(h))
def pier(q,t):
 sky(q,t,False);hills(t);waves(-80,109,656,205,t,is_dark(q))
 for j in range(3):bird(49+j*27+(t*.64)%281,28+j*5+.42*j,.65-.11*j,t+j*14)
 if q.place=='beacon':
  lighthouse(126,160,.98,(t-q.start)-q.n*.52 if q.state=='on' else t,q.light!='blackout');boat(393-(t*.37)%141,128,.53,t,-1)
 else:
  lighthouse(419,119,.57,t,q.light!='blackout');boat(77+t*.29%240,136,1.32,t)
 P([(-73,168),(552,149),(558,305),(-85,321)],'ac8d67',K,1.44)
 for i in range(-2,12):
  x=i*53;L([(x,166-.037*x),(x+(x-240)*1.62,308)],'70513f',.88)
 for j in [0,8,38,87,129]:L([(-22,j+167),(525,j+150)],'866449',1.03)
 for j in range(6):
  x=-8+105*j;y=168-x*.036
  B(x,y-23,10,25,'835538',K,.92);O(x+5,y-23,5,1.6,'aa7e54',K,.82)
  if j<5:
   L([(x+6,y-19),(x+31,y-13),(x+63,y-11),(x+91,y-16),(x+111,y-23)],'513d34',1.62)
 B(36,78,6,98,'70543a',K);sign(9,62,108,24,name(q),G)
 item('ring',43,116,.92,t)
def plane(x,y,z,t):
 q=Cel(x,y,z)
 edge(q,[(-44,-3),(-54,-21),(-43,-20),(-28,-5),(32,-6),(45,-1),(43,3),(19,6),(-28,6)],'ebeadb',1)
 edge(q,[(-5,-2),(-23,-21),(-16,-21),(12,-3)],'b3bdbd',.67)
 edge(q,[(-3,2),(-27,19),(-13,19),(16,2)],'c2c8c0',.83)
 edge(q,[(-44,-5),(-54,-21),(-43,-20),(-32,-5)],'bc4b39',.72)
 for j in range(8):q.eye(-20+6.2*j,-1,1.34,1.17,'384e60')
 trail(q,[(30,-3),(36,-3),(40,0)],U,2.21)
def facade(q,t):
 if q.place in ('harbor','beacon') or q.zone=='deck':pier(q,t);return
 sky(q,t,q.place!='camp')
 if q.place in ('camp','airport'):hills(t)
 if q.place=='airport':plane((t*1.24)%650-79,38-9*sin(t*.013),.61,t)
 if q.place=='camp':
  for j in range(13):
   x=45*j-11
   B(x,93,5,78,'584337',None)
   for k in range(3):P([(x-19,110-k*18),(x+2,39-k*18),(x+26,110-k*18)],'456457' if j%2 else '526a4f',None)
 b,c,g=SITES[q.place][2:]
 B(-75,156,640,172,'737c7e' if is_dark(q) else 'a69d88',None)
 for j in range(9):
  x=-22+62*j;L([(x,160),(x+1.4*(x-240),300)],'f3d99f',1.35)
 B(-65,165,634,7,'c0b69d','6a6457',1)
 B(47,49,386,116,b,K,1.92);B(41,46,398,9,c,K,1.3)
 for j in range(18):L([(53+j*22,56),(53+j*22,89)],c,.6)
 for j in [0,1]:
  x=58+239*j;B(x,99,123,55,'537784' if is_dark(q)else '91b4b5',K,1.7)
  for k in [1,2]:L([(x+41*k,99),(x+41*k,154)],c,2.31)
  for k in [0,1]:L([(x+17+83*k,104),(x+6+83*k,136)],'cbe1cd',1.22)
  if q.place=='aquarium':
   for k in range(3):fish(Cel(x+22+31*k+6*sin(t*.074+k),129+12*sin(1.46*k+t*.04),.67,0,1-2*j),t+k*5,('dbac5c','547a7a','b76951')[k])
 if q.place in ('museum','station','library'):
  P([(33,55),(236,12),(448,55)],c,K,1.36)
  for j in [0,1,2,3]:
   x=[42,175,292,420][j];B(x,54,18,112,'e5c896',K,1.28);B(x-4,54,26,7,'ead5b2',K);B(x-4,157,26,8,'e4c393',K)
  clock(238,34,.71,479+t/120,t/30)
 if q.place=='cinema':
  for j in range(32):D(47+j*12.4,51,1.61,'ffdf8d'if (j+t//9)%3 else '9f6a43')
  P([(65,93),(416,93),(435,112),(45,112)],'ddab59',K,1.43)
 if q.place=='clinic':
  B(86,57,12,31,'fff1cd',None);B(76,66,32,12,'fff1cd',None)
 if q.place=='aquarium':
  fish(Cel(125,72,1.63),t,'f2ac56')
  for j in range(3):O(151+j*4,70-5*j,1.64,1.64,None,'e1e6d3',.83)
 txt(256 if q.place=='aquarium' else 240,72,name(q),26,g,172 if q.place=='aquarium'else 250,2)
 B(199,104,82,62,'35413d',K,1.46)
 gap=13+14*sin(min(1,q.u*1.3)*pi*.5) if q.state!='closed'else 0
 for i in (0,1):
  x=199+i*41+gap*(2*i-1)
  B(x,104,41,61,'8facaf',K,1.25);L([(x+6,121),(x+11,110)],'cde1d7',.72)
  B(x+6+(1-i)*25,131,3,10,'d2c9ac',K,.7)
 B(188,91,104,17,c,K,1.34);txt(240,99,word(q,'CLOSED','暂停营业')if not gap else word(q,'ENTRY','入口'),9,W,90)
 if q.place=='market' or q.place=='bakery':
  for i in range(22):
   x=55+17*i;P([(x,90),(x+17,90),(x+20,102),(x,102)],'e2c99a'if i%2 else 'ad4c3b',K,.61)
 for x in (55,414):plant(x,173+4*(x<240),.81)
def front_weather(q,t):
 weather(q,t)
 if q.weather=='storm'and t%121 in [29,32]:
  cv.add(p.A,(26,30,31,0),dst=p.A)
