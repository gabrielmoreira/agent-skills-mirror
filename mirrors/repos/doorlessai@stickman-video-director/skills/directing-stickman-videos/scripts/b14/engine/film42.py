"""Scene setup and Hermite easing shared by the B14 cameras and actors."""
from line41 import p, st

basecam=p.cam

def setup(s=4):
 p.init(s,22)

def glide(a,*pts):
 if a<=pts[0][0]:return pts[0][1]
 for i,((s,x),(t,y)) in enumerate(zip(pts,pts[1:])):
  if a<=t:
   lo=pts[max(i-1,0)];hi=pts[min(i+2,len(pts)-1)]
   u=(a-s)/(t-s);v=1-u
   p0=0 if not i or (x-lo[1])*(y-x)<=0 else (y-lo[1])*(t-s)/(t-lo[0])
   p1=0 if i==len(pts)-2 or (hi[1]-y)*(y-x)<=0 else (hi[1]-x)*(t-s)/(hi[0]-s)
   return x+(y-x)*u*u*(3-2*u)+p0*u*v*v-p1*u*u*v
 return pts[-1][1]
