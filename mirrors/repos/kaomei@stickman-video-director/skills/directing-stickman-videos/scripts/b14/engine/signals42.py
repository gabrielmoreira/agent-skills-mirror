"""Match an offscreen sound to its source, or reveal a connection between two places."""
from water42 import *
from copy import copy
def duplex(q,t):
 f=t-q.start;b=f-q.cue
 # Independent blocking in complementary light. The glass seam stays on the screen.
 def side(k,r,x,d,a,late):
  stage_set(k,t)
  k=copy(k);k.label=''
  z=2.74;y=339
  u=gain(k,f,late);g=(d*(1.92+.27*u),.29-.69*u)
  hand=(x+d*(91-9*u),170-39*u) if a else None
  pose(k,f,t,x,y,z,d,r,'idle' if a else ('point' if d<0 else 'wave'),late,hand=hand,prop=a,gaze=g,m=k.mood if d==1 else 'oh'if b>11 and b<20 else 'soft')
  if a and -1<b-late<10:p.waves(hand[0]+d*7,hand[1]-8,12,t/30,.88,n=2)
 if p.tall:
  prev=p.X,p.Y,p.H
  r=copy(q);r.zone=q.reverse or 'control';r.d=-1;r.light='night' if q.light=='day'else'day';r.layers=[]
  cut=240*p.S
  p.cam(138,208,1.48)
  side(q,q.role,113,1,q.prop,0)
  top=p.A[:cut].copy()
  p.cam(343,46,1.48)
  side(r,q.friend,370,-1,q.other or q.prop,11)
  p.A[:cut]=top;p.A[cut-2*p.S:cut+2*p.S]=p.col(K)
  p.X,p.Y,p.H=prev
  return
 side(q,q.role,113,1,q.prop,0)
 left=p.A[:,:240*p.S].copy();r=copy(q)
 r.zone=q.reverse or ('tank'if q.zone in ('pump','control')else 'control')
 r.d=-1;r.light='night' if q.light=='day'else'day';r.layers=[]
 side(r,q.friend,370,-1,q.other or q.prop,11)
 p.A[:,:240*p.S]=left
 c=p.S*240;p.A[:,c-p.S*2:c+p.S*2]=p.col(K)
 for x,tag in [(113,q.label),(367,q.sign)]:
  if tag:
   B(x-58,182,116,22,'374836',K,.94)
   txt(x,193,tag,13,'fff2cd',107)
def current(q,t):
 f=t-q.start;b=f-q.cue;d=q.d
 sheetmetal(q,t);tracks(q,t,'back')
 for i in range(9):
  x=-35+77*i
  B(x,9,23,229,'6c6350',K,1.49)
  for y in (33,74,115):D(x+11,y,4.33,'d1ac73',K,.81)
 if q.label:
  B(129,25,222,39,'376156',K,1.87)
  txt(240,44,q.label,19,'fce0ad',196)
 y=160
 F=q.u
 if q.state=='turn':
  F=glide(q.u,(0,0),(.28,.44),(.45,.51),(.54,.5),(.83,.12),(1,-.12))
 elif q.state=='arrive':F=e(q.u,-.08,.83)*.52
 elif q.state in ('calm','off'):F=.5+.024*sin(t*.06)
 elif q.state=='put':F=.52+.021*e(b,1,21)
 x=world(q,-46+580*F)
 wave=1.83*sin(t*.154)
 k=q.prop;z=2.62
 tilt=.082*sin(t*.139)
 if k:
  y0=y+wave-height(k)*z*.59
  if q.state=='off':
   capsize=e(b,2,17)
   tilt+=capsize*1.34;y0+=34*capsize
  if q.other:
   drop=e(b,8,24)if q.state=='off'else 0
   if q.state=='put':
    # The hand meets the ring on the moving carrier before the cargo leaves it.
    ax,ay=rot(*grip(q.other),tilt)
    tx=x+d*(-9+1.59*ax);ty=y0-13+1.59*ay
    gap=glide(b,(-18,231),(-10,104),(-4,18),(-1,1),(0,0),(4,0),(9,15),(17,85),(27,206))
    up=glide(b,(-18,-97),(-9,-63),(-4,-12),(-1,-1),(0,0),(3,0),(7,-17),(13,-47),(21,-63),(27,-56))
    wx=tx+d*gap;wy=ty+up
    L([(world(q,556),86),(world(q,451)+gap*d*.26,65+up*.43),(wx+d*34,wy-14),(wx,wy)],K,7.63)
    if b<0:item(q.other,x-9*d,y0-13,1.59,t,tilt,1,'',d)
    else:
     held(q.other,(wx,wy),1.59,t,tilt+.39*e(b,2,10)-.22*e(b,11,18),1,'',d)
     for j in range(3):
      u=b-5-3*j
      if 0<u<11:D(tx+(4+j*7)*d,ty-4+.59*u*u,2.02-.086*u,'a1ded4',K,.71)
     y0-=4.6*sin(min(1,max(0,(b-3)/15))*pi)
   else:item(q.other,x+(-9 if k=='duck' else -4)*d+43*drop*d,y0-(13 if k=='duck' else 21)+drop*58,1.59,t,tilt,1,'',d)
  item(k,x,y0,z,t,tilt,1,'',d)
 if q.animal:cast_pet(q,t,x-(129*d if k else 0),y+wave+18,2.36,False,1)
 waterline(q,t,y+wave)
 for i in range(16):
  h=169+i%5*8.8
  start=world(q,(78*i+F*217)%594-66)
  L([(start,h),(start+15,h+1),(start+33,h-1)],'90c6bf',1.19)
 foam(x,y+wave+1,t,110)
 B(-80,206,646,83,'75624a',K,1.34);B(-66,208,636,9,'bc9862',K,1.34)
 for i in range(2):
  x=world(q,45+392*i)
  B(x-15,-65,30,278,'8d724f',K,1.38);B(x-8,-65,8,274,'b89768',None)
  for yy in [26,184]:D(x,yy,5.1,'614f37',K,1)
def surveillance(q,t):
 f=t-q.start;b=f-q.cue
 stage_set(q,t)
 if q.count:crowd(q,t,horizon=165)
 if q.state not in ('off','empty'):
  r=copy(q);r.layers=[]
  if q.friend:partner(r,t,world(q,357),179,1.06)
  if q.state=='arrive':
   a=mot.sample('walk',q.role,f,q.n,q.d,world(q,263),181,.94)
   _,w,_=actor42.actor(a.k,t,q.role,q.mood,pose=a,carry=bool(q.prop))
   if q.prop:held(q.prop,w,a.z,t,0,0,'',q.d)
  else:pose(r,f,t,world(q,184),184,1.22,act=q.act,prop=q.prop)
 if q.animal:cast_pet(q,t,world(q,311),186,1.33,True,1)
 if q.state=='off' and b>=0:
  p.sky('404945')
  for j in range(17):
   y=(j*47+t*3)%315
   B(-88,y,655,1+j%3,'57615a',None)
  txt(240,111,word(q,'NO SIGNAL','无信号'),28,'d2dfc9',255)
 else:
  cv.multiply(p.A,(.82,.93,.7,1),dst=p.A)
  p.A[::p.S*3]//=2
 for x,d in ((27,1),(453,-1)):
  for y,h in ((24,1),(208,-1)):
   L([(x+24*d,y),(x,y),(x,y+21*h)],W,1.5)
 B(82,26,112,19,'304538',None)
 txt(138,35,q.label or 'CAM 02',12,W,99)
 if t%30<21:D(421,36,5.13,'df604c',K,.96)
 txt(363,193,'%02d:%02d:%02d'%(q.minute//60,q.minute%60,f//30),11.43,W,120)

def tide(q,t):
 f=t-q.start;b=f-q.cue;d=q.d
 sky(q,t,False);hills(t)
 waves(-68,101,630,219,t,is_dark(q))
 lighthouse(world(q,254),114,.59,t,q.light!='blackout')
 if q.state=='arrive':boat(world(q,290+186*q.u),129,1.02,t,d)
 for i in range(7):
  x=78*i
  B(x,144,9,122,'6e6047',K,1.26)
  B(x-7,163,23,74,'867357',K,1.31)
  L([(x,145),(x+41,153),(x+77,145)],'564739',2)
 B(-79,163,664,17,'996645',K,2.26)
 for i in range(23):
  x=24*i
  L([(x,164),(x+4,172),(x+4,179)],'523b27',.87)
 for side,label in ((True,q.label or word(q,'SOUTH','南侧')),(False,q.sign or word(q,'NORTH','北侧'))):
  x=world(q,33 if side else 447);k=x-63
  B(k,68,126,128,'45818a' if side else 'ba714e',K,2.04)
  for j in range(4):
   xx=k+10+28*j
   B(xx,115,20,42,'f3cd86'if (j+side)%3 and q.light!='blackout' else '325469',K,1.06)
   L([(xx+3,147),(xx+15,122)],'c2e7db',1.48)
  B(k-6,63,138,11,'3e4c4c',K,1.74);B(k+10,82,106,24,'385456',K,1.27)
  txt(x+12*(1 if side else -1)*d,94,label,12.46,'fff4cf',77,2)
 tracks(q,t,'back')
 y=207-82*mix(q.level,q.target,e(b,-15,24))*.01+1.66*sin(t*.134)
 if q.prop:item(q.prop,world(q,86+284*q.u),y,1.49,t,.42*sin(f*.063))
 waterline(q,t,y)
 for j in range(4):foam(39+123*j,y+1.31*sin(f*.08+j),t+8*j,116)

def recover(q,t):
 # Scoop from below, letting the weight fall into the slack before lifting the net.
 f=t-q.start;b=f-q.cue;d=q.d
 k=q.prop
 r=copy(q);r.prop='';r.state='floor'
 deep(r,t)
 x=world(q,254);y=186-height(k)*2.17
 rise=e(b,3,max(17,q.n-q.cue-3))
 catch=e(b,-8,2)
 hx=x+d*glide(b,(-26,-236),(-15,-122),(-5,-72),(1,0),(5,13),(17,22),(39,8))
 hy=glide(b,(-26,-83),(-14,89),(-6,166),(0,183),(4,173))-rise*224
 # Tie the pole to the heel of the rim, with a visible ferrule.
 h=hy-7
 L([(hx-d*123,h-267),(hx-d*43,h)],K,10.34)
 L([(hx-d*123,h-267),(hx-d*43,h)],'c69c63',6.7)
 L([(hx-d*48,h-17),(hx-d*43,h)],'514c40',8.82)
 bend=26*e(b,0,17)
 L([(hx-d*43,h),(hx-d*26,h-8),(hx+18*d,h-9),(hx+44*d,h)],'284446',4.27)
 for i in range(-3,4):
  h0=h+(bend+7)*(1-(i/4)**2)
  L([(hx+i*d*11,h-4),(hx+(i*7-8)*d,h0),(hx+(i*7+1)*d,h0+1),(hx+(i+1)*d*10,h+4)],'aad8cf',1.23)
 kx=mix(x,hx-d*(3+6*sin(.16*f)),catch)
 ky=mix(y,h-11+.51*bend,catch)
 item(k,kx,ky,2.17,t,-.09*catch+.13*sin(.2*t),0,q.label,d)
 L([(hx-d*44,h),(hx-d*38,h+9),(hx-d*4,h+10+bend),(hx+32*d,h+7),(hx+44*d,h)],'b0d3bf',1.82)
 rim=[(hx-d*44,h),(hx-d*35,h+5),(hx-11*d,h+7),(hx+33*d,h+6),(hx+44*d,h)]
 L(rim,K,4.88);L(rim,'78abb4',2.21)
 for j in range(8):
  u=(t*.034+.21*j)%1
  O(hx+(5+4*j)*d,h-89*u,1.15+u*1.77,1.52+u*1.87,None,'c6ece4',.81)
def unlock(q,t):
 f=t-q.start;b=f-q.cue;d=q.d
 sheetmetal(q,t)
 x=world(q,292);y=124
 B(x-78,21,156,188,'9b764b',K,2.2)
 B(x-72,27,144,174,'bc8e59',K,1.2)
 for dx in (-62,62):
  for dy in (37,192):
   D(x+dx,dy,3.67,'755c40',K,.96)
   L([(x+dx-2,dy+1.2),(x+dx+2,dy-1.2)],K,.9)
 B(x-52,36,104,26,'684c3b',K,1.21)
 txt(x,49,q.label or word(q,'RESERVE','备用'),14,'fff3d2',97,2)
 D(x,y,40,'745436',K,2.63);D(x,y,35,'d6be90',K,1.72)
 D(x,y,12.5,'282c26',K,1.43);B(x-5,y,10,24,'282c26',None)
 # Seat first, then rotate about the lock. Reverse out after a short confirmation hold.
 turn=glide(b,(-2,0),(1,.012),(5,.69),(8,1.055),(12,1),(14,.98),(21,0))
 a=-.532-.93*turn
 u=glide(b,(-24,-83),(-14,0),(-5,106),(-2,120),(0,132),(2,133),(6,137),(21,137),(32,-30))
 px=x+d*(u-132);py=y+(1-e(b,-16,-2))*48
 vx,vy=rot(17,10,a)
 gripx=px-vx*2.53*d;gripy=py-vy*2.53
 L([(world(q,-71),176),(world(q,87),141+22*turn),(gripx,gripy)],K,14.11)
 held('key',(gripx,gripy),2.53,t,a,1,'',d)
 D(x,184,10,'85ce80' if b>=8 else 'ae4840',K,1.24)
 if 8<=b<=14:flash(x+23*d,181,.58)

def hatch(q,t):
 # The fragile front pane and the tank behind it have separate specular highlights.
 f=t-q.start;b=f-q.cue;d=q.d
 if q.zone in ('tank','tunnel') or q.place=='aquarium':tank(q,t,280,True)
 else:stage_set(q,t)
 x=world(q,233);u=e(b,-11,19)
 B(x-107,10,214,193,'516763',K,2.55)
 B(x-98,17,196,178,'8c956b',K,1.37)
 B(x-92,26,184,157,'46585c',K,2.32)
 B(x-90,30,180,150,'62928c',None)
 for i in range(7):
  L([(x-85+i*26,32),(x-87+i*26,175)],'55837c',1.08)
 B(x-90,152,180,28,'384f54',K,1.9)
 k=q.prop or 'oxygen'
 z=min(2.93,82/height(k))
 item(k,x-16*d,151-z*height(k),z,t,0,0,'',d)
 if q.state=='open':
  # Open the transparent sash sideways and expose the contents.
  slide=e(b,-7,16)
 else:slide=0
 h=x-174*d*slide
 B(h-103,11,206,19,'927559',K,1.72);B(h-103,180,206,14,'957851',K,1.7)
 for s in (-1,1):
  B(h+s*97-6,17,12,176,'aa895b',K,2.04)
  for y in (30,161):D(h+s*97,y,3.7,'705432',K,.81)
 for j in range(2):
  wx=h+d*(68-22*j-26*u)
  L([(wx,46),(wx-47*d,115)],'c9ddea' if j else 'cee5d6',4.75 if j else 2.44)
  L([(wx-51*d,121),(wx-56*d,128)],'bed7d4',1.64)
 if q.state=='crack' and b>=0:cracks(h+37*d,95,1.77,.25+.75*e(b,0,11))
 if q.label:
  B(h-73,17,146,23,'324842',K,1.43);txt(h,28,q.label,14.11,'fbefce',136,2)
 lock=h+d*86
 B(lock-23,113,46,57,'88683d',K,1.97)
 D(lock,142,14,'cfb580',K,1.68)
 D(lock,140,4.42,K);B(lock-2,140,4,10,K,None)
 D(lock,121,3.97,'86bc6a' if slide>.2 else 'd4503f',K,.75)
 if q.state=='off' and 0<=b<7:flash(lock,142,.87)
 if q.other:
  if q.other=='hammer' and q.state=='crack':
   pull=glide(b,(-21,158),(-11,196),(-7,178),(-4,111),(-2,45),(-1,13),(0,0),(1,0),(4,27),(8,35),(12,30),(24,76))
   ang=glide(b,(-15,-.24),(-8,-.54),(-4,.06),(-2,.56),(-1,.91),(0,1.02),(1,1.02),(4,.47),(9,.38),(16,.59))
   ox,oy=rot(10,-11-9,ang)
   rx=h+(37-ox*1.79-pull)*d;ry=95-oy*1.79-.14*pull
   L([(world(q,-59),193),(rx-87*d,ry+40),(rx,ry)],K,8.8)
   held(q.other,(rx,ry),1.79,t,ang,0,'',d)
   if 0<=b<4:flash(h+37*d,95,.33)
  else:
   rx=world(q,26+84*u);ry=121-47*u
   L([(world(q,-54),155),(world(q,5),163),(rx,ry)],K,8.8)
   held(q.other,(rx,ry),1.79,t,-.25+.56*u,0,'',d)

def photo(q,t):
 # The only frozen subjects are inside the photograph. The paper and hand still move.
 f=t-q.start;b=f-q.cue;d=q.d
 sheetmetal(q,t);wood(-64,is_dark(q))
 u=glide(b,(-22,-157),(-12,-92),(-4,-15),(1,4),(6,-1),(14,0))
 x=240+d*(u*.58+1.17*sin(f*.076));y=12-u*.28+1.57*cos(f*.088)
 B(x-147,y+4,308,197,'6f553d',None)
 B(x-154,y,308,196,'f9edce',K,1.59)
 B(x-145,y+8,290,149,'cdb18a',K,1.45)
 B(x-145,y+115,290,42,'966f52',K,1.12)
 for i in range(10):L([(x-137+i*33,y+156),(x-125+i*30,y+117)],'836047',.74)
 B(x+42,y+18,86,63,'80b1bc',K,1.51)
 B(x+81,y+19,5,62,'f5ddb3',K,.87);B(x+43,y+45,85,5,'eadbb7',K,.78)
 for j in range(6):
  sx=x-127+j*26;sy=y+16+6*sin(.7*j)
  P([(sx,sy),(sx+21,sy+2),(sx+11,sy+19)],('cc6754','6d9691','e6bb51')[j%3],K,1.12)
 seat=q.friend and q.prop=='chair'
 if q.prop:
  z=min(2.35,40/height(q.prop));item(q.prop,x+25,y+145-height(q.prop)*z,z,1,0,1,'',-d if q.prop=='chair' else d)
 if q.role:
  person(x-85,y+141,.71 if q.state=='a' else 1,5,q.role,d,'idle',q.mood,1,(2.12*d,.45),.041,pose=(0,0,0,False))
 if q.friend:
  person(x+(30 if seat else 88),y+143,1.21 if seat else 1.02,11,q.friend,-d,'wave','smile',1,(-2.29*d,.38),-.15,pose=(0,0,0,False),seated=bool(seat))
 if q.animal:play_pet(q.animal,x+86,y+139,1.65,3,-d,False,.78,8)
 if q.other:
  B(x-60,y+117,57,13,'96785a',K,1.2)
  for g in [-55,-11]:B(x+g,y+128,4,17,'735141',K,1.1)
  item(q.other,x-32,y+117-height(q.other)*1.4,1.4,4,0,1,'',d)
 if q.label:txt(x,y+176,q.label,15,K,237,2)
 # Support the print at the bottom corners. A second finger finds the clue.
 L([(world(q,43),312),(x-144*d,y+175)],K,12.71)
 w=e(b,-1,12)*(1-e(b,23,36))
 rx=x+d*(152-123*w);ry=y+162-38*w
 L([(world(q,415),316),(world(q,382),226),(rx,ry)],K,10.93)
 if 12<=b<=19:flash(rx,ry-8,.65)
