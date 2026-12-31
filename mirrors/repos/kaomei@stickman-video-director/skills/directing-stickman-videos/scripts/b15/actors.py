"""Acting and optional clothing overlays. All endpoints are stage coordinates."""
from canvas import *
ARM=LEG=5.03
def short_hair(a,cut,h):
 if cut=='tail':
  a.f(h,(-72,9),(-84,-50,-104,-42,-92,-62),(-66,-93,5,-102,44,-69),(68,-53,77,-34,78,-9),(65,-12,46,-27,39,-48),(24,-23,-16,-27,-32,-33),(-29,-26,-23,-22,-22,-21),(-42,-19,-48,-24,-53,10),w=1.5)
  a.l((-49,-56),(-19,-79,18,-75,28,-64),w=1.05,c='824336')
  a.f('dfac90',(-55,6),(-74,-9,-77,23,-53,21),w=1.26)
  a.o(-62,22,4,4,'edc779',1.11)
 elif cut=='wave':
  a.f(h,(-75,17),(-86,6,-84,-14,-80,-27),(-94,-41,-78,-62,-62,-59),(-59,-81,-37,-87,-22,-79),(-9,-98,18,-91,21,-82),(45,-95,63,-78,61,-61),(82,-69,88,-43,79,-32),(91,-15,78,-9,74,-6),(68,-20,61,-32,54,-38),(43,-20,18,-30,14,-39),(-7,-22,-30,-29,-30,-39),(-41,-32,-49,-37,-47,-39),(-58,-26,-57,-17,-59,12),w=1.6)
  a.f('b27b62',(-59,11),(-77,-3,-77,28,-57,23),w=1.05)
 else:
  a.f(h,(-69,30),(-92,17,-88,0,-81,-3),(-96,-18,-80,-38,-75,-39),(-80,-56,-59,-68,-45,-62),(-17,-79,13,-64,14,-57),(-28,-55,-43,-40,-48,-17),(-51,11,-57,20,-65,26),w=1.3)
  a.f('d3a78c',(-55,5),(-75,-9,-77,21,-55,23),w=1)
  a.f('f7f1df',(-78,-49),(-87,-99),(-56,-128,59,-131,75,-90),(70,-47),(28,-58,-36,-62,-78,-49),w=1.44)
  a.f('ccc4b7',(-80,-92),(-52,-102),(-51,-61),(-75,-56),w=0)
  a.f('ab4944',(-77,-66),(-50,-77,26,-84,71,-63),(70,-53),(31,-71,-47,-66,-77,-58),w=1.1)
  a.l((-62,-98),(-18,-102,24,-106,47,-98),w=.97,c='867e70')
def hair(a,cut,h):
 if cut!='bob':return short_hair(a,cut,h)
 # Broad forehead in the face-on drawing, only the nearer ear is visible.
 a.f(h,(-77,20),(-90,-24,-61,-86,-4,-85),(57,-86,77,-54,80,-7),(66,-12,54,-23,48,-43),(31,-32,24,-33,8,-31),(16,-35,17,-39),(1,-34,-40,-32,-59,-19),(-67,5,-63,40,-49,52),(-64,48,-72,35,-77,20),w=1.25)
 a.l((-67,4),(-60,-36,-30,-54),c=tint(h,.78),w=.86)
 # Set the earring at the bottom of a small ear in shadow.
 a.f('c0a090',(-55,24),(-68,21,-67,4,-58,5),(-54,6,-52,9,-53,11),w=.91)
 a.l((-61,12),(-58,9,-55,14,-58,17),w=.78,c='795646')
def head(a,people,hair,name,look=0,pitch=0,brow=0,smile=0,talk=0,blink=0,tilt=0,side=1,raiseb=0,squint=0,asym=0):
 cut,skin,h,cloth,shirt,glasses=people[name]
 with a.at(0,0,side,tilt,1):
  if cut=='tail':
   a.f(h,(-68,-53),(-111,-74,-134,-20,-112,29),(-100,47,-124,57,-126,55),(-87,81,-78,42,-80,-2),(-74,-29,-57,-15,-68,-53),w=1.45)
   a.b(-84,-55,14,35,'e2a84a',1.5,6)
  if cut=='bob':a.f(h,(-78,-6),(-79,31,-76,57,-88,69),(-62,81,-21,78,14,78),(37,78,59,72,65,67),(62,58,78,22,72,-12),(40,-39),w=1.35)
  a.o(0,0,78,77,skin,1.26,BLACK)
  with a.clip(oval(0,0,78,77)):
   shift=.45*look
   a.f('2011153c',(-100,-92),(-7+shift,-80),(-63+shift,-58,-60+shift,43,19+shift,76),(12,88,-92,98),w=0)
  hair(a,cut,h)
  if cut=='bob':a.o(-54,25,3.5,3.5,'c7ac82',.98)
  with a.at(16+look,2+pitch):
   for i in [-1,1]:
    x=i*20.4
    yy=-16.6-raiseb+i*asym
    d=5.25*brow*i
    a.l((x-10,yy-d),(x-.9,yy-6+4*abs(brow),x+10,yy+d),w=1.35,c='130f0e')
    if blink>.77:a.l((x-5,1),(x,2.8,x+5,1),w=1.6,c=BLACK)
    else:
     with a.clip(poly((-10+x,-10+11*squint),(10+x,-10+11*squint),(10+x,10),(-10+x,10)).close()):
      a.o(x,0,4.34,7.05*(1-blink*.76),BLACK,0)
    if glasses:a.b(x-16.9,-10.6,33.8,23.8,None,1.42,6.4,'171418')
   if glasses:
    a.l((-3.7,-3.7),(0,-6.2,3.7,-3.7),w=1.42)
    a.l((-37.5,-4),(-84-look,-13-pitch*.58),w=1.5)
   with a.at(0,30.3):
    if talk>.055:
     w=18.6-10*max(0,talk-.97)
     y=3+talk*8.35
     a.f('48111c',(-w,-.7),(-w,-y*1.11,w,-y*1.23,w,-1.8),(w,y*.93,-w,y*1.31,-w,-.7),w=1.04,ink='130e10')
    else:a.l((-16.8,-smile*4.2),(0,smile*9.3,17.6,-smile*4.2),w=1.45,c='130f12')
    if cut=='chef':
     a.f(h,(0,-13),(-6,-20,-23,-6,-32,-12),(-28,-1,-12,-1,0,-8),(9,-2,26,-3,30,-14),(21,-8,5,-21,0,-13))
def body(a,people,name,side=1):
 cut,skin,h,c,shirt,g=people[name]
 with a.at(0,0,side,0,1):
  p=a.f(c,(-61,201),(-73,163,-64,72,-17,61),(41,52,67,103,61,203),(38,226,-47,224,-61,201),w=1.4)
  with a.clip(p):
   if shirt=='suit':
    a.f('e8e9e9',(-20,67),(16,152),(46,65))
    a.f('622e37',(4,76),(22,76),(17,85),(23,122),(16,147),(5,121),(10,85))
    a.l((-9,61),(-34,101),(-11,105),(-27,118),(15,155),(14,214),w=1.3)
    a.l((34,71),(54,101),(37,103),(48,115),(15,155),w=1.4)
   if shirt=='coat':
    a.l((16,91),(11,220),w=1.5)
    for y in [121,155,191]:a.o(20,y,2.5,2.5,'291f22',0)
   if shirt in ('suit','coat','apron'):
    a.f('fafafa',(-29,65),(-12,98),(12,77),(33,97),(47,58))
   if shirt=='apron':
    a.l((-28,75),(-29,124),w=7,c='455359');a.l((43,86),(44,124),w=7,c='455359')
    a.f('566568',(-30,115),(47,116),(52,155),(72,160),(75,230),(-76,232),(-76,146),(-34,150))
    a.l((-22,163),(38,163),(37,190),(-21,190),(-22,163))
   a.f('0d070a3c',(-84,38),(4,60),(-44,90,-62,211,50,203),(74,199),(75,235),(-80,234),w=0)
quickblink=blink
class Person:
 def __init__(self,w,n,x,y,k,side,roll=0):
  self.w=w;self.n=n;self.k=k;self.x=x;self.y=y;self.side=side;self.r=roll
 def pt(self,u,v):return tr(self.x,self.y,self.r,u*self.k,v*self.k)
 def arm(self,a,right=True,hand=None,lift=0,bend=None):
  d=1 if right else -1
  tip=hand or self.pt(68*d+lift,203)
  limb(a,self.pt(45*d,94),tip,bend or (d*40*self.k,9*self.k),ARM*self.k)
  return tip
 def show(self,a,m=.4,g=22,p=7,b=0,r=0,lift=0,talk=0,ground=None,blink=(),feet=None,asym=0):
  w,n,x,y,k,s,angle=self.w,self.n,self.x,self.y,self.k,self.side,self.r
  if ground:
   mid,_=self.pt(0,201)
   a.o(mid,ground,k*78,k*6.5,'20191d49',0)
   for j,d in enumerate([-1,1]):
    toe=feet[j] if feet is not None else (mid+d*k*32,ground)
    limb(a,self.pt(d*19,195),toe,(d*6*k+(0 if feet is None else -s*10),-2),LEG*k)
  shut=quickblink(n,*blink) if blink else 0
  with a.at(x,y,k,angle):
   body(a,self.cast,w,s)
   self.costume(a,w,s)
   head(a,self.cast,self.hairstyle,w,look=g-16,pitch=p,brow=b,smile=m,talk=talk,blink=shut,tilt=r,side=s,asym=asym,raiseb=lift)
 hairstyle=staticmethod(hair)
 @staticmethod
 def costume(a,w,s):pass
