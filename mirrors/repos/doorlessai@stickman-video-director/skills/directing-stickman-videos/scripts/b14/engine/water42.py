"""Surface, submerged and foreground planes. Liquid stays below the lens horizon."""
from hardware42 import *
from layers42 import tracks
def foam(x,y,t,width,d=1):
 for j in range(7):
  n=(t*.035+j*.163)%1
  xx=x+d*(j-3)*width/6;yy=y+n*2-5*sin(pi*n)
  L([(xx-8,yy),(xx,yy+1.1),(xx+6,yy-.5)],'c7e3d8',.7+n)
def deep(q,t):
 f=t-q.start;b=f-q.cue;d=q.d;v=q.view
 # The aquarium plate has a deliberately spacious centre at this depth.
 tank(q,t,313,True);tracks(q,t,'back')
 if v=='window':
  if q.animal:
   cast_pet(q,t,240,162+4.6*sin(t*.09),2.43,True)
  elif q.prop:
   item(q.prop,240+2.6*sin(t*.076),118+4.8*sin(t*.09),2.72,t,.093*cos(.07*t),1,q.label,d)
  else:shark(world(q,99+270*q.u),117+11*cos(t*.07),1.88,t,d)
  # Build a real circular matte with drawn hardware and a moving highlight.
  for j in range(4):
   arc=[(240+94*cos(pi*(j+k/24)/2),111+94*sin(pi*(j+k/24)/2))for k in range(25)]
   P(arc+[(240+602*cos(pi*l/2),111+602*sin(pi*l/2)) for l in (j+1,j)],'484942',None)
  L([(240+99*cos(j*pi/48),111+99*sin(j*pi/48))for j in range(97)],K,21)
  L([(240+99*cos(j*pi/48),111+99*sin(j*pi/48))for j in range(97)],'997553',17)
  for j in range(16):
   x=240+99*cos(j*pi/8);y=111+99*sin(j*pi/8)
   D(x,y,4.17,'bf9d67',K,.82);L([(x-1.6,y-1.7),(x+2,y+1)],K,.8)
  L([(179,74),(188,58),(201,50)],'f4e6cf',3.62)
  if q.state=='crack':cracks(266,100,2.37,e(b,-3,9))
 else:
  # Ground and little sediment flecks in front of the current.
  for j in range(7):
   x=-59+103*j
   O(x,247+15*cos(3*j),96,63,'405e5c','334f50',1.66)
   kelp(x+3,209,1.8+sin(3*j),t+3*j,'417b71')
  if q.prop:
   depth=186-height(q.prop)*2.17
   fall=1 if q.state=='floor' else e(b,-23,11)
   x=world(q,215+39*fall)
   y=depth if q.state=='floor' else mix(-42,depth,fall)
   item(q.prop,x,y,2.17,t,-.4*(1-fall)+.1*sin(f*.097),0,q.label,d)
   if q.state!='floor':
    for j in range(9):
     r=(f*.06+j*.18)%1
     O(x+11*sin(j*2.21+r*7),y-11-54*r,2.76*(1-r),3.1*(1-r),None,'b9dfdb',.78)
  if q.animal:cast_pet(q,t,world(q,352 if q.prop else 281),186+sin(.052*t)*4,2.53,True)
  for i in range(15):
   x=(57*i+t*.41)%510-16;y=(41*i-t*.23)%242
   D(x,y,.64,'cce2d5')
  if q.other:item(q.other,world(q,91),194-2*height(q.other),2,t)
def surface(q,t):
 f=t-q.start;b=f-q.cue;d=q.d;v=q.view
 if v=='bridge':
  if q.zone in ('deck','outside'):
   sky(q,t,False);hills(t);waves(-80,106,654,227,t,is_dark(q))
   lighthouse(world(q,408),132,.71,t,q.light!='blackout')
  else:tank(q,t,258,True)
  tracks(q,t,'back')
  B(-45,161,570,16,'956440',K,1.53)
  for i in range(8):
   x=31+i*82
   B(x,174,12,148,'614f3d',K,1.27);B(x-4,125,11,47,'685142',K,1.18)
   L([(x,126),(x+41,138),(x+82,126)],'584036',2.51)
  wave=194+6*sin(.072*t)
  if q.friend:partner(q,t,world(q,364),161,1.01)
  a=mot.sample('walk',q.role,f,q.n,q.d,world(q,282),162,1.02)
  _,w,_=actor42.actor(a.k,t,q.role,q.mood,pose=a,carry=bool(q.prop))
  if q.prop:held(q.prop,w,1.04,t,.062*a.trail,0,q.label,d)
  if q.animal:cast_pet(q,t,a.x-45*d,162,1.24,True,1)
  waterline(q,t,wave)
  if q.other:item(q.other,world(q,387+12*sin(t*.04)),wave+2*sin(t*.073),1.64,t,.089*sin(t*.084))
  return
 if v=='skiff':
  sky(q,t,False);hills(t)
  lighthouse(world(q,408),116,.67,t,q.light!='blackout')
  waves(-69,112,672,228,t,is_dark(q))
  for j in range(3):bird(71+35*j+15*sin(.047*t),43+8*j,.73,t+4*j)
  tracks(q,t,'back')
  x=world(q,121+217*q.u);y=181+4.32*sin(t*.087);z=1.17
  O(x,y,107,25,'ac7144',K,1.35)
  if q.friend:pose(q,f,t,x+49*d,y,1.04,-d,q.friend,'wave',6)
  pose(q,f,t,x-(28 if q.friend else 13)*d,y+8,z,act='wave' if not q.prop else 'reach',prop=q.prop,extra=10)
  if q.animal:cast_pet(q,t,x+42*d-(87*d if q.friend else 0),y-4,1.37)
  P([(x+d*111,y-18),(x+d*79,y+24),(x-d*84,y+24),(x-d*105,y-11)],'a85738',K,1.78)
  L([(x-d*103,y-5),(x+d*106,y-12)],'edba69',4.1)
  item('ring',x+11,y-2,1.13,t,0)
  for i in range(5):
   xx=x-d*(80+i*23)
   foam(xx,y+17+3*sin(t*.21+i),t+5*i,49)
  waterline(q,t,y+15)
  foam(x,y+13,t,217)
  return
 # The character and the water meet on two different planes.
 stage_set(q,t)
 if q.count:crowd(q,t,horizon=162)
 x=world(q,168 if q.friend or q.animal else 219)
 h=159+4.4*cos(t*.108)
 z=1.85
 u=e(b,-14,9)
 if q.friend:partner(q,t,world(q,347),h+57,1.63)
 if q.animal:cast_pet(q,t,world(q,347),h+17,2.28,True)
 if q.state=='arrive':h+=143*(1-u)
 if q.state=='dry':h+=143*u
 lift=glide(b,(-13,0),(-7,.14),(1,.83),(7,1.04),(13,.94),(26,.95))
 pose(q,f,t,x,h+106-10*lift,z,act='wave2'if not q.prop and q.act=='idle'else q.act,hand=(x+(49+8*lift)*d,h+18-68*lift+2*cos(.15*t)) if q.prop else None,prop=q.prop)
 if q.other:item(q.other,world(q,348),155+4.4*cos(t*.108+.9),1.74,t,.07*sin(t*.14))
 waterline(q,t,158+3.1*cos(t*.108))
 foam(x,156,t,97)
def pour(q,t):
 f=t-q.start;b=f-q.cue;d=q.d
 stage_set(q,t)
 x=world(q,284);y=127
 if q.state=='open':
  waterline(q,t,102)
  if q.other and b>=-2:
   for i in range(3):
    v=b-6*i+2
    if v<0:continue
    a=e(v,0,9);swim=max(0,v-6)
    px=x+d*(-15+16*a+swim*(2.8+i))
    py=66+73*a+8*i+6*sin(.19*v+i)
    item(q.other,px,py,1.02+.16*i,t,.77*(1-a)+.13*cos(t*.27),0,'',d)
  foam(x,101,t,99)
 else:
  wood(162,is_dark(q))
  item(q.other or 'bucket',x,y,3.05,t,state=e(b,-2,18))
 # A handle stays in the hand while the spout follows the rotation.
 peak=glide(b,(-23,0),(-14,.07),(-6,.76),(0,1),(13,.97),(22,.08),(27,0))
 k=q.prop;z=1.79
 hand=(world(q,153+79*peak),55+4*(1-peak))
 ang=1.98*peak
 dx,dy=rot(*grip(k),ang)
 cx=hand[0]-dx*d*z;cy=hand[1]-dy*z
 mouth={'bucket':(12,-10),'cup':(10,-9),'bottle':(0,-15),'jar':(6,-12)}[k]
 mx,my=Cel(cx,cy,z,ang,d)(*mouth)
 if -4<=b<=20:
  end=(x,101);length=e(b,-4,0);start=e(b,15,20)
  pts=[]
  for j in range(13):
   u=mix(start,length,j/12)
   pts.append((mix(mx,x,u)+d*5*sin(pi*u),mix(my,101,u*u)))
  L(pts,'3f7786',7.16);L(pts,'9fd4cd',5.23)
  if 0<=b<=19:
   for i in range(5):
    u=(t*.13+i*.43)%1
    D(x+(i-2)*10*u,100-13*sin(pi*u),1.17+1.4*(1-u),'d3f2e2','336975',.51)
 L([(world(q,-51),58),(world(q,79),21),hand],K,9.94)
 item(k,cx,cy,z,t,ang,1-e(b,3,16),'',d)
 D(*hand,4.9,K)
def burst(q,t):
 f=t-q.start;b=f-q.cue;d=q.d
 sheetmetal(q,t)
 pipe=q.view=='leak'
 x=world(q,263)
 if pipe:
  B(-90,39,673,58,'956243',K,2.26)
  B(-90,50,673,14,'be9264',None)
  for i in (-1,1):
   xx=x+i*98
   B(xx-14,28,28,81,'806247',K,1.95)
   for j in [40,65,95]:D(xx,j,5.4,'d4b479',K,1.11)
  L([(x-11,82),(x+3,83),(x+1,88),(x,95)],K,3.07)
  if q.state in ('off','closed'):active=1-e(b,0,4)
  elif q.state=='on':active=e(b,-1,4)
  else:active=1
  if active:
   for i in range(6):
    u=(t*.09+i*.23)%1;dy=105*u
    xx=x+7*(i-3)*u+sin(4*u)*3
    L([(x,96),(xx,96+dy)],'73b8c0',2.73*active)
    D(xx,97+dy,1.93*active,'a7d8df')
   if q.other!='bucket':foam(x,194,t,144)
  if q.other=='bucket':item('bucket',x,177,2.34,t,state=1)
  if q.prop:
   g=e(b,-13,0) if q.state!='on'else 1-e(b,0,13)
   w=(x-d*121*(1-g),111+86*(1-g))
   leave=e(b,6,19) if q.state in ('off','closed')else 0
   h=pair(w,(world(q,-57),224),leave)
   L([(world(q,-70),198),(world(q,36)-d*94*leave,166+19*leave),h],K,11.07)
   if q.prop=='tape':
    if b>=-3:
     length=56*e(b,-4,3)
     B(x-27,75,length,26,'dcbe7b',K,1.6)
     B(x-22,78,max(0,length-8),7,'efd599',None)
     if b>=2:L([(x+12,77),(x+10,91),(x+8,91)],'bc9556',1.37)
    w=h
   item(q.prop,*w,1.95,t,0,0,'',d)
   D(*h,5.7,K)
 else:
  B(190,-72,88,391,'906244',K,2.04);B(205,-69,23,389,'bd9162',None)
  for y in (55,172):
   B(178,y-13,112,27,'956d4b',K,1.82)
   for xx in [188,231,277]:D(xx,y,5.8,'c2a369',K,.8)
  for i in range(3):L([(258-i*7,89+i*4),(265-i*6,97+i*4)],'674127',1.13)
  n=q.count or 3
  since=b-round(b/q.interval)*q.interval
  near=q.interval*round(b/q.interval)
  amp=pulse(since,-5,0,.6,4.7) if 0<=near<q.interval*n else 0
  if q.state=='call' or not q.prop:
   if amp:p.waves(246,115,46,t/30,1.39,n=2)
  else:
   # Strike at the head of a tool, rebound and pause.
   x0=world(q,92+(57 if d==1 else 70)*amp)
   hand=(x0,150-8*amp)
   L([(world(q,-52),116),(world(q,73),151),hand],K,11.61)
   held(q.prop,hand,2.48,t,.18+amp*.13,0,q.label,d)
   if amp>.84:flash(190 if d==1 else 278,108,.74)
