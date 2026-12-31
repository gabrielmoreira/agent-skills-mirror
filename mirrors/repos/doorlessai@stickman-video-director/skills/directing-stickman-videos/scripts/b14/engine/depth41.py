"""Three camera sites on aisle 7. Characters and props stay in the same world."""
from line41 import *
def strip(x0,y0,x1,y1,h,col,w=.76,outline='514638'):
 P([(x0,y0),(x1,y1),(x1,y1+h),(x0,y0+h)],col,outline,w)
def tunnel(d,t,cx=217,cy=102,near=1,exit='CAFE   >',line=True):
 night=d>=18
 wall='92a09e' if night else 'ccceb7';floor='a7a393'if night else'dac3a2'
 p.sky('727d81'if night else 'f1e6cc',wall)
 back='445563' if night else '768b8b'
 B(cx-37,cy-19,74,39,back,'564d43',.95)
 B(cx-15,cy-9,30,26,'343c43'if night else'56635d','392e28',.86)
 P([(-2,cy+14),(483,cy+14),(483,278),(-2,278)],floor,None)
 for s in [-1,1]:
  def q(z,y):return cx+s*177*z,cy+y*z
  P([q(.17,-104),q(2,-104),q(2,86),q(.17,86)],wall,'564a3f',1)
  P([q(.17,77),q(2,77),q(2,86),q(.17,86)],back,'62564b',.52)
  P([q(.17,86),q(2,86),q(2,109),q(.17,101)],'918a78'if night else 'c2ad90',None)
  L([q(.16,86),q(2,86)],'4f4a3f',.93)
  for j in range(3):
   x=s*(42+j*51);L([(cx+x*.17,cy+14.6),(cx+x*2.23,cy+192)],'978b78' if not night else '817c70',.47)
  # Projected cabinet faces, individual recessed bays and two interrupted rows of cartons
  zs=[.19,.24,.31,.4,.53,.71,.97,1.35,2]
  for j,(a,b) in enumerate(zip(zs,zs[1:])):
   y=-59+int(j%4==2)*14
   def panel(l,r,top,bot,c,k='4e4941',w=.59):
    P([q(l,top),q(r,top),q(r,bot),q(l,bot)],c,k,w)
   if j in (2,4+s,6-int(s<0)):
    panel(a,b,-66,82,back)
    panel(a+.008,b-.008,-62,82,'3a4349' if night else '485550')
    panel(b-.02,b,-67,85,'9f7957')
    continue
   panel(a,b,y,82,('526c7e' if night else '5c82a0') if s<0 else ('716b5c' if night else '8b714e'))
   if s<0:
    mid=(a+b)*.5
    panel(mid,b,y,82,'4f697d'if night else '6084a1')
    for l in (a,mid):L([q(l+.03*(b-a),2),q(l+.03*(b-a),15)],'dfcca3',1.38*b)
   else:
    for i in range(3):
     yy=77-44*i
     panel(a,b,yy,yy+5,'d4aa73')
     n=1 if (i+j)%3==0 else 2
     for k in range(n):
      l=a+(b-a)*(k+.06)/n;r=a+(b-a)*(k+.94)/n
      panel(l,r,yy-(30+4*((j+i*k)%3)),yy-1,['c99d70','b27d53','9f8767','a39773'][(i+j+k)%4])
      panel((l+r)*.5,r-.18*(r-l),yy-23,yy-15,'e4d7ae',None)
   panel(b-(b-a)*.033,b,y-2,84,'625849')
   if j in (1,4,6):
    x,h=q(b,-64);B(x-9*b,h-18*b,18*b,20*b,'b24c39',K,.6)
    txt(x,h-8*b,str(7+s*(j-4)//2),13*b,W,14*b)
 for z in [.21,.32,.53,.94,1.7]:
  L([(cx-177*z,cy+86*z),(cx+177*z,cy+86*z)],'817667'if night else 'a5927b',.51)
  P([(cx-26*z,cy-81*z),(cx+26*z,cy-81*z),(cx+31*z,cy-99*z),(cx-31*z,cy-99*z)],'c9c4a8'if night else 'fffbe2','70634f',.62)
 if line:
  P([(cx-5,cy+14),(cx-3,cy+14),(cx-33,283),(cx-61,283)],'ae5340',None)
  for z in (.31,.67,1.24):
   P([(cx+x*z,cy+y*z)for x,y in [(35,82),(55,97),(42,97),(44,108),(28,108),(30,97),(16,97)]],'f0d18a',None)
 sign(cx-25,cy-24,50,13,exit,G)
