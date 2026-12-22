// The working deck widens at midship and rises under the bowsprit.
// Every strake and plank meets the same stations, including inside the prow.
static V mate(V o){return o+V{-.98,.911,0};}
constexpr F halfBeam=2.67f;
static F breadth(F x){
 F h=max(0.f,x>=.55f?(x-.55f)/6.68f:(.55f-x)/3.93f);
 return halfBeam*max(0.f,1-h*h*(x>=.55f?1:.31f));
}
static F foreStep(F x){return .316f*sm(.27f,.73f,x);}
static F sheer(F x){return .507f-.108f*sm(-2.65f,-1.57f,x)*(1-sm(.24f,.99f,x))+foreStep(x)+.421f*sq(max(0.f,(x-.55f)/6.68f))+.062f*sq(min(0.f,(x-.55f)/3.93f));}
void cutter(V q){
 Mat rose={0xb73f30,30},red={0xd6452d,30},green={0x146779,30},blue={0x244272,30};
 Mat cord={0x452639,2},oil={0xa45625,5},pale={0xfac06a,5};
 // Curved hull with a squared transom and a sharp stem.
 constexpr int n=30;
 auto station=[&](int i,F s,F z,F k=1.f){
   F x=-3.38f+10.61f*i/n;return q+V{x,s*k*breadth(x),z};
 };
 for(int h:{-1,1}){
  for(int i=0;i<n;i++){
   V a=station(i,h,0),b=station(i+1,h,0);
   V A=a+Z*sheer(a.x-q.x),B=b+Z*sheer(b.x-q.x);
   if(h<0){
     // Higher lee rail around the watch. Taper to zero at the end joints.
     auto lee=[](F x){return .238f*sm(-3.38f,-2.1f,x)*(1-sm(1.8f,5.6f,x));};
     A+=Z*lee(a.x-q.x);B+=Z*lee(b.x-q.x);
   }
   quad(a,b,B,A,green);
   // Outside only. Raised strakes taper toward the prow.
   V rim=Y*(h*.033);
   auto paint=[&](F top,F low,Mat wood){
     quad(A+rim-Z*top,B+rim-Z*top,B+rim-Z*low,A+rim-Z*low,wood);
   };
   paint(.00,.335,{0xffae32,51});
   paint(.335,.388,{0x582615,51});
   paint(.388,.408,{0xca401e,51});
   V lower=Y*(h*.022f)-Z*.028f;
   quad(A+rim-Z*.408,B+rim-Z*.408,b+lower,a+lower,{0xb83b22,51});
   line(A+rim-Z*.335,B+rim-Z*.335,.015,cord);
   quad(a,b,station(i+1,h,-.19),station(i,h,-.19),{0xce4528,51});
   quad(station(i,h,-.19),station(i+1,h,-.19),station(i+1,h,-.5,.967),station(i,h,-.5,.967),{0x732e24,52});
   // Carvel planking. The turn of the bilge and the waterline
   // stay continuous at every station, even at the square stern.
   auto bord=[&](int j,F d){return station(j,h,-.5f-1.296f*d,.967f-.083f*d);};
   for(int r=0;r<3;r++){
     F d=r/3.f,e=(r+1)/3.f;
     quad(bord(i,d),bord(i+1,d),bord(i+1,e),bord(i,e),{r==1?0x703529:0x54261d,52});
     line(bord(i,d),bord(i+1,d),.011,cord);
     if(i%3==1){
       V m=bord(i,(d+e)*.5f);
       cyl(m-Y*(.009*h),m+Y*(.018*h),.026,.020,{0x38212a,2},6);
       orb(m+Y*(.018*h)+Z*.009,.009,pale);
     }
   }
   quad(bord(i,1),bord(i+1,1),station(i+1,h,-2.391,.481),station(i,h,-2.391,.481),rose);
   // Forward lip and sunlit brass bead sit directly on the gunwale.
   V lip=Y*(h*.046);
   line(A,B,.081,oil);
   line(A+lip+Z*.024,B+lip+Z*.024,.053,{0xe9912f,51});
   line(A+Z*.071,B+Z*.071,.027,pale);
   line(a+Y*(h*.015),b+Y*(h*.015),.031,cord);
   line(station(i,h,-.184),station(i+1,h,-.184),.021,cord);
   line(station(i,h,-.484,.969),station(i+1,h,-.484,.969),.027,brass);
   if(i%2==0){
     V p=a-Y*(.052*h);
     line(p,A-Y*(.052*h),.049,oil);orb(A+Z*.063,.033,brass);
     line(p+Z*.06,p+Z*.094,.057,cord);
   }
   if(h<0 && i%4==2 && i<25){
     V p=a+Z*(.245+foreStep(a.x-q.x)),u=Y*h;
     cyl(p-u*.037,p+u*.036,.133,.133,brass,16);
     cyl(p+u*.038,p+u*.049,.098,.098,marine,16);
     cyl(p-u*.04,p-u*.05,.094,.094,blue,16);
   }
  }
 }
 F y=breadth(-3.38);
 box(q-X*3.38+Z*.23,{.09,2*y,.47},green);
 box(q-X*3.38-Z*.091,{.09,2*y,.196},plaster);
 box(q-X*3.38-Z*.35,{.09,2*y,.323},rose);
 for(int side:{-1,1}){
    auto end=[&](F z,F k){return station(0,side,z,k);};
    V a=q-X*3.38;
    quad(a-Z*.50,end(-.5,.967),end(-1.796,.884),a-Z*1.796,{0x552820,5});
    quad(a-Z*1.796,end(-1.796,.884),end(-2.391,.481),a-Z*2.391,rose);
 }
 line(station(0,-1,.48),station(0,1,.48),.067,oil);
 // Clip each plank against the same hull curve. Slightly raised caulking and
 // iron fasteners get their own shadows. Vary the spacing of the butt joints.
 auto ends=[&](F v,F z){
   F a=sqrtf(max(0.f,1-fabsf(v)/halfBeam));
   return q+V{z>0?.55f+6.68f*a:.55f-3.93f*min(1.f,a/.556777f),v,.014f};
 };
 for(int j=0;j<20;j++){
   F l=(2*halfBeam)*(j/20.f-.5f),r=(2*halfBeam)*((j+1)/20.f-.5f);
   Mat plank={array<int,6>{0xe9a853,0xe9ab5c,0xf7bd67,0xe6a254,0xf3b861,0xf5b861}[(j*7+j/4)%6],5};
   for(int i=0;i<4;i++){
     F u=l+(r-l)*i*.25f,v=u+.25f*(r-l);
     quad(ends(u,-1),ends(u,1),ends(v,1),ends(v,-1),plank);
   }
   if(j>0){
     V a=ends(l,-1),b=ends(l,1);
     for(int i=0;i<5;i++){
       V start=lerp(a,b,i*.2f),end=lerp(a,b,(i+1)*.2f);
       bow(start,(start+end)*.5f+Y*(.005*sin(j*14+i)),end,.0038+.0017*cos(i*4.6+j*1.74),cord,3);
     }
   }
   for(int i=-1;i<=1;i++){
     F x=3.017*i+.329f*((3*j+2)%9-4)+.097f*sin(3*j)+.46f;
     if(x+q.x<max(ends(l,-1).x,ends(r,-1).x)+.081f||x+q.x>min(ends(l,1).x,ends(r,1).x)-.081f)continue;
     V m=q+V{x,l,.015};line(m,m+Y*(r-l),.0055f,cord);
     for(int side:{-1,1}){
       V p=m+X*(.045f*side)+Y*(.072+.024*side);
       orb(p,.012,cord);line(p+X*(side*.029),p+X*(side*.132)+Y*.007,.003,oil);
     }
   }
 }
 // Two low steps connect the working cockpit and the raised forecastle.
 auto deck=[&](F x,F u,F z){return q+V{x,u*breadth(x),z};};
 for(int n=0;n<2;n++){
    F x=n?.64f:.385f, z=n?.33f:.172f;
    V a=deck(x,-1,z),b=deck(x,1,z);
    quad(a,b,b-Z*.158,a-Z*.158,oil);
    line(a,b,.029,pale);line(a-Z*.143,b-Z*.143,.012,cord);
    if(!n)quad(a,b,deck(.641,1,z),deck(.641,-1,z),{0xd6954a,5});
 }
 // Each seam runs parallel to the keel until it meets the outer hull.
 for(int j=0;j<29;j++){
    F l=(2*halfBeam)*(j/29.f-.5f),r=(2*halfBeam)*((j+1)/29.f-.5f);
    auto edge=[&](F v){V p=ends(v,1);p.z=q.z+.33f;return p;};
    Mat hue={array<int,6>{0xe8ab59,0xf8bd67,0xf8c775,0xf3b864,0xe8ae5b,0xffc66e}[(j*5+j/3)%6],5};
    for(int i=0;i<6;i++){
       F u=l+(r-l)*i/6,v=l+(r-l)*(i+1)/6;
       quad(q+V{.64f,u,.33f},edge(u),edge(v),q+V{.64f,v,.33f},hue);
    }
    if(j>0){
      V a=q+V{.64f,l,.33f},b=edge(l);
      bow(a,(a+b)*.5+Y*(.009*sinf(j*2.4)),b,.0046+.0013*sinf(1.35*j),cord,9);
      F x=1.17f+fmodf(j*1.47f,3.116f);
      if(x<min(b.x,edge(r).x)-q.x-.1f)line(q+V{x,l,.33},q+V{x,r,.33},.0035,cord);
    }
 }
 q.z+=.316f;
 // Finger pier hatch with hinges on the inboard side.
 V hatch=q+X*2.05+Y*1.229+Z*.073;
 box(hatch,{1.29,.88,.12},oil);
 box(hatch+Z*.064,{1.12,.716,.03},cord);
 for(int i=-4;i<=4;i++)box(hatch+X*(i*.126)+Z*.098,{.059,.735,.044},pale);
 for(int i=-3;i<=3;i++)box(hatch+Y*(i*.112)+Z*.098,{1.11,.039,.042},oil);
 for(int s:{-1,1})box(hatch+X*(.429*s)-Y*.407+Z*.073,{.132,.154,.046},brass);
 for(int side:{-1,1})for(F x:{-2.47f,2.61f}){
   V a=q-Z*.316+V{x,side*(breadth(x)-.085f),sheer(x)+.06f};
   box(a,{.267,.121,.05},marine);line(a,a+Z*.118,.042,marine);
   line(a+Z*.116-X*.179,a+Z*.116+X*.179,.033,brass);
   for(int j=0;j<3;j++)loop(a+Z*(.036+j*.02),X*.078,Y*.057,.012,pale,16);
 }
 for(int i=0;i<4;i++)loop(q+X*4.16-Y*1.174+Z*(.055+i*.035),X*(.308-i*.008),Y*.248,.023,pale,30);
}
