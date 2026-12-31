import pen as p
from math import hypot
import cv2 as cv,numpy as np
def splash(pts,c):
 if len(pts)<3:return
 h=p.H*16;u=p.X*16;v=p.Y*16
 A=np.int32([(x*h+u,y*h+v) for x,y in pts])
 cv.fillPoly(p.A,[A],p.col(c),cv.LINE_AA,4)
def endmark(a,r,c,stretch=1):
 cv.ellipse(p.A,(round((a[0]*p.H+p.X)*16),round((a[1]*p.H+p.Y)*16)),(max(1,round(r*p.H*16)),max(1,round(r*stretch*p.H*16))),0,0,360,p.col(c),-1,cv.LINE_AA,4)
outer=((0,.44),(.09,.47),(.26,.54),(.46,.50),(.69,.59),(.86,.51),(1,.46))
inner=((0,.39),(.09,.46),(.26,.48),(.46,.54),(.69,.42),(.86,.43),(1,.48))
lower=((0,.5),(.1,.52),(.29,.49),(.47,.42),(.71,.48),(.89,.43),(1,.39))
edge2=((0,.51),(.1,.46),(.29,.52),(.47,.55),(.71,.45),(.89,.37),(1,.44))
def write(a,b,c,w,d,color,front,arm):
    vx,vy=b[0]-a[0],b[1]-a[1];ux,uy=c[0]-b[0],c[1]-b[1]
    m,n=hypot(vx,vy),hypot(ux,uy)
    if min(m,n)<w*.33:return False
    bend=(vx*uy-vy*ux)/(m*n)
    rot=(vx*ux+vy*uy)/(m*n)
    # Convex side holds ink at the moment when a joint takes weight.
    z=d*(1 if front else -1)
    for k,(base,x,y,r,profiles) in enumerate(((a,vx,vy,m,(outer,inner)),(b,ux,uy,n,(lower,edge2)))):
        side=[]
        for sign,prof in zip((1,-1),profiles):
            row=[]
            for t,h in prof:
                q=1-t if k else t
                pool=max(0.,-sign*bend)*q**4
                bias=(.12 if arm else .084)*z*(1 if k else -1)+.08*bend
                pull=4*t*(1-t)*(bias+(.18 if front else -.13)*(t-.5))
                h=h+.124*pool-.054*max(0.,sign*bend)*q*q
                t+=(-1 if k else 1)*q**6*w/r*min(.22,.04+.17*abs(bend))
                off=w*(pull+sign*h)/r
                row.append((base[0]+t*x-off*y,base[1]+t*y+off*x))
            side.append(row)
        splash(side[0]+side[1][::-1],color)
    endmark(a,w*.43,color,.96)
    endmark(b,w*(.46+.097*abs(bend)+.045*max(0,-rot)),color,.94)
    endmark(c,w*(.543 if arm and front else .428),color,.985)
    return True
