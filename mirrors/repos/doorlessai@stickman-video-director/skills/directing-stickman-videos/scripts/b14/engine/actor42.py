"""New drawings for the travelling characters only. All other poses use v41."""
import steps42 as steps
from line41 import *
def drawleg(a,j,hip,q):
 k,r,f,d,z=a.k,a.r,a.f,a.d,a.z
 xx,yy,angle,air,planted=a.feet[j];s=j*2-1
 fx=(xx-a.x)*d/z;fy=(yy-a.y)/z-1.68
 shoulder=s*3.1 if a.depth else .84*s+2.5*max(-1,min(1,fx/10))
 if planted:O(*q(fx+3,fy+2.15),5.9*z,.55*z,'72604c')
 # Fold the knee by the heel's distance to its socket. A separate, projected
 # bend keeps a foreshortened foot on its own side of the aisle.
 A=q(shoulder,hip-.49);C=q(fx,fy)
 dx,dy=fx-shoulder,fy-hip+.49
 dist=max(.1,hypot(dx,dy))
 reach=21.46 if not a.run else 21.82
 bend=sqrt(max(.62,reach*reach-.25*dist*dist))
 bend=min(bend,4.2+10.2*air+.53*a.bend+a.run*1.5)
 if a.depth:
  bx=.32*fx+4.35*s+air*(1.8+s*2.2)
  by=hip+dy*.5-air*3
 else:
  bx=shoulder+dx*.5+bend*dy/dist
  by=hip+dy*.5-bend*dx/dist
 B=q(bx,by)
 sw=(1 if j else -1)*(.91+.19*air)
 stroke2(A,B,C,z*(3.28 if j else 3.12),K if j else '422d28',sw,True)
 length=(7.9 if not a.depth else s*4.66+1)
 toe=q(fx+length*cos(angle),min(-1.55 if not a.depth and not a.ramp else fy+1.82,fy+7.9*sin(angle)))
 L([C,toe],K,z*(4.4 if r=='j' else 3.55))
 if r=='j':L([(C[0],C[1]-.41*z),(toe[0],toe[1]-.42*z)],Y,2.31*z)
def satchel(w,z,angle):
 grip=Cel(*w,z,angle);q=Cel(*grip(0,32),z,angle)
 edge(q,[(-13,-26),(-10,-32),(9,-32),(11,-26)],'364767',1.4)
 edge(q,[(-19,-26),(-16,0),(16,0),(19,-26)],'336898',1.41)
 trail(q,[(-12,-22),(-7,-3),(10,-3),(8,-21)],Y,2.2)
def crate(w,z,angle,t,shift=0):
 # Rotate around the handle including the paws, bars and animal, then settle.
 grip=Cel(*w,z,angle);q=Cel(*grip(0,32),z,angle)
 edge(q,[(-7,-25),(-6,-32),(7,-32),(7,-24)],'a78a67',1.89)
 edge(q,[(-20,-23),(-16,-27),(17,-27),(20,-20),(18,0),(-18,0)],'d98c4a',1.55)
 edge(q,[(-14,-20),(15,-20),(14,-4),(-14,-4)],'4a3c35',1)
 cat0=Cel(*q(.7*shift,-11),z,angle+.055*sin(t*.15)+.16*shift)
 edge(cat0,[(-9,1),(-9,-10),(-4,-6),(5,-6),(9,-10),(8,4),(2,6),(-7,4)],'90877e',1.05)
 for b in [-1,1]:
  cat0.eye(4*b,-.3,1.78,1.93 if t%81>3 else .41,Y);cat0.eye(4*b+.51*shift,-.5,.6,1.39)
 for j in [-11,-7,0,7,11]:trail(q,[(j,-20),(j,-4)],'bfb59c',.81)
 for u in [-14,15]:pad(*q(u,1),.88*z,angle*57)
def arm42(a,j,q,top,target):
 s=2*j-1;x=a.lean+s*(5.15 if a.depth else 4.02);y=top+4
 shoulder=q(x,y);z=a.z
 if target:
  u,v=target;xx,yy=shoulder;dx=u-xx;dy=v-yy
  dist=max(.1,hypot(dx,dy));h=min(13*z,sqrt(max(1,(19*z)**2-.25*dist**2)))
  sign=-a.d if j or a.k=='sprint' else a.d
  elbow=((xx+u)/2+sign*h*dy/dist,(yy+v)/2-sign*h*dx/dist)
  if a.k=='sprint':elbow=q(x-4.8+.9*a.arm,y+20)
  if a.k=='land' and not j:elbow=q(x-3.6+.8*a.arm,y+19)
  hand=target
 else:
  run=a.run*a.power
  m=s*a.arm;n=s*a.trail
  if a.depth:
   phase=(m+a.power)*.5
   elbow=q(x+9.6*s-3.8*phase,y+16-4*phase)
   hand=q(x+9.2*s-11*phase,y+30-20*phase)
  else:
   # Close elbows and opposing short swings. Loose cuffs follow the elbow.
   elbow=q(x+(.9*s-2.2)+m*(7.45+8*run)-5.6*run,y+18.7-2*run-3*m*m)
   hand=q(x+1.25*s+2.35+run*4.6+n*(13.1+6*run),y+35-3*m*m-run*(15+7*m))
   if run>0:
    def blend(old,new):return tuple(x+(y-x)*run for x,y in zip(old,new))
    elbow=blend(elbow,q(x-7.5+10*m,y+14.6-4*m*m))
    hand=blend(hand,q(x+4+17*n,y+15-11*n-3*n*n))
   if a.k=='followcat':
    low=e(a.f,9,23)
    elbow=q(x-1.2-2*low,y+18-6*low)
    offer=e(a.f,21,30)
    hand=q(x+s*6+7*low+3.8*offer,y+33-21*low-1.5*offer)
   if a.k=='wait2':
    drift=pulse(a.f,8,14,15,25) if a.r=='h' else pulse(a.f,5,10,12,20)
    hand=q(x+s*3+3+n*15-18*drift,y+34-15*run-10*drift)
    elbow=q(x+s*2+m*9-9*drift,y+17-5*run)
 stroke2(shoulder,elbow,hand,3.4*z,K if j else '412d27',-s*(.91+.24*a.arm),True)
 return hand
def actor(k,t,r,m,load=False,bag=None,*,pose=None,carry=False,blink_at=None,wrist=None):
 f=t-15412-(6 if r=='j' else 0) if k in ('run3','truckin') else st.f
 if pose is not None:f=pose.f
 if f<0:
  raise ValueError('Actor frame before start')
 a=steps.sample(k,r,f) if pose is None else pose
 d,x,y,z=a.d,a.x,a.y,a.z
 j=r=='j';q=lambda u,v:(x+d*z*u,y+v*z)
 hip=-43.7-a.h+a.bend
 top=hip-34+.18*a.bend+.47*a.trail
 crouch=e(f,9,23) if k=='followcat' else 0
 if crouch:
  # Lower the chest and tuck the chin into the shoulder to clear the table.
  top+=9.75*crouch
 sh(x,y,.78*z)
 for i in range(2):drawleg(a,i,hip,q)
 targets=[None,None]
 if load and j:
  angle=-.45+a.trail*.057-.008*a.recoil
  pos=q(-10.6-1.75*a.trail,-35-.67*a.h+a.bend*.67+.31*a.recoil)
  chair(*pos,z*1.03,angle,1,False,d)
  targets[0]=Cel(*pos,z*1.03,angle,d)(-6,-40)
 elif load:
  targets[1]=q(22+2.1*a.trail+.48*a.recoil,-47-.48*a.h+.69*a.bend+.73*a.arm)
 if carry:targets[1]=q(19+1.8*a.trail+.56*a.recoil,-40-.56*a.h+.71*a.bend+1.38*a.arm)
 if wrist is not None:targets[1]=wrist
 if k=='sprint' and pose is None:targets[0]=q(-24+.83*a.trail,-47-.48*a.h+.77*a.arm)
 if k=='land' and bag is not None:
  if f<=71:targets[0]=bag
  elif f<=81:
   returning=q(-4,top+37);p0=e(f,71,82)
   targets[0]=tuple(l+(v-l)*p0 for l,v in zip(bag,returning))
 if k=='rules' and f>30:
  b=e(f,30,39)*(1-e(f,49,62));targets[1]=q(8+13*b,top+37-6*b)
 rear=arm42(a,0,q,top,targets[0])
 lean=a.lean
 phase=int(a.v*2)%4
 cloth(q,lean,top,hip,10.52,'e2ac36' if j else '328989',(.18,-.76,.49,-.15)[phase],z)
 if k=='round':
  L([q(lean-7,top+1),q(6,hip-11),q(-8,hip-11),q(lean+7,top+1)],'c1dfc7',2*z)
 elif j:
  L([q(lean-7,top),q(-5,hip-15),q(lean+7,top)],U,2.27*z)
  P([q(-5,hip-19),q(5,hip-19),q(5,hip-13),q(-5,hip-13)],W,K,.65*z)
 else:
  L([q(-6+4*crouch,hip-10),q(4+2*crouch,hip-10),q(4+2*crouch,hip-3),q(-6+4*crouch,hip-3),q(-6+4*crouch,hip-10)],'2f6264',.97*z)
  L([q(lean-6,top+1),q(lean+2,top+9),q(lean+6,top+1)],'bde2cc',z)
 near=arm42(a,1,q,top,targets[1])
 blink=(k=='wait2' and f in ((12,13) if j else (15,16))) or (k=='land' and f in (41,42)) or (k=='front' and f in (47,48))
 if k=='wait2' and not j and f>=30:m='oh'
 if k=='land' and f>63 and pose is None:m='oh'
 if blink_at is not None:blink=blink or blink_at
 face=face41(*q(lean+.77+2*crouch,top-15.49+5*crouch),z,r,a.gaze,a.tilt,d,m,blink,phase)
 if not j and load:
  crate(near,z,.043*a.trail-.015*a.recoil,t,pulse(f,11,16,20,31) if k=='wait2' else 0)
 if k=='sprint' and pose is None:satchel(rear,z,.057*a.trail)
 return rear,near,face
