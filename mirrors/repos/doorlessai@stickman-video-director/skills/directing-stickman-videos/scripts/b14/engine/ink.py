import cv2 as cv,numpy as np,functools
K="241d19"
@functools.lru_cache(None)
def col(c):return tuple(bytes.fromhex(c)[::-1])
def camera(x=480,y=270,z=1):
 global S,X,H
 S=z*R;X=480*R-x*S;H=270*R-y*S
def pos(x,y):return (round(x*S+X),round(y*S+H))
def bg(top,bot):
 A[:]=np.uint8(np.array(col(top))*(1-paper)+np.array(col(bot))*paper)
def line(points,c=K,w=3,closed=False):
 p=np.array([pos(*a) for a in points],np.int32)
 cv.polylines(A,[p],closed,col(c),max(1,round(w*S)),cv.LINE_AA)
def glow(x,y,r,c='ffda81',power=.48,ratio=1):
 x,y=pos(x,y);r=max(2,round(S*r));h=round(r*ratio)
 l,u=max(x-r,0),max(y-h,0);q,b=min(x+r,A.shape[1]),min(y+h,A.shape[0])
 if l>=q or u>=b:return
 a,d=np.ogrid[(u-y)/h:(b-y)/h:48j,(l-x)/r:(q-x)/r:48j]
 m=np.uint8(np.clip((1-np.sqrt(a*a+d*d)),0,1)[:,:,None]**2*power*col(c))
 roi=A[u:b,l:q];cv.add(roi,cv.resize(m,(q-l,b-u)),dst=roi)
def init(r,version,tall=False):
 global R,A,paper
 R=r;camera()
 A=np.empty((960*r,540*r,3) if tall else (540*r,960*r,3),np.uint8)
 paper=np.linspace(0,1,A.shape[0])[:,None,None]
font={'A': ['062046', '1333'], 'B': ['0006', '003041423303', '033344453606'], 'C': ['401001051646'], 'D': ['00063645413000'], 'E': ['40000646', '0333'], 'F': ['400006', '0333'], 'G': ['4010010516464323'], 'H': ['0006', '4046', '0343'], 'I': ['0040', '2026', '0646'], 'J': ['0040451605'], 'K': ['0006', '400346'], 'L': ['000646'], 'M': ['0600234046'], 'N': ['06004640'], 'O': ['103041453616050110'], 'P': ['06003041423303'], 'Q': ['103041453616050110', '2446'], 'R': ['06003041423303', '2346'], 'S': ['40100102133344451606'], 'T': ['0040', '2026'], 'U': ['000516364540'], 'V': ['002640'], 'W': ['0006234640'], 'X': ['0046', '0640'], 'Y': ['002340', '2326'], 'Z': ['00400646'], '0': ['0040460600', '0541'], '1': ['102026', '0646'], '2': ['01103041420646'], '3': ['0040423343453606'], '4': ['400444', '3036'], '5': ['004000033344453606'], '6': ['40100105163645443303'], '7': ['004016'], '8': ['103041423303020110', '0333444536160503'], '9': ['464140100102134346'], '.': ['2526'], ',': ['252616'], '!': ['2024', '2626'], '-': ['0343'], ':': ['2122', '2425'], "'": ['2012']}
