// A painted hill behind the three-dimensional high street.
// A single curve runs from the rear kerb through fields to the last cottage.
void greenway(V center,bool night){
 auto hill=[](F x){return 6.038f+1.994f*cosf(.137f*(x-1))+.12f*sinf(.74f*x+1.34f)+.053f*sinf(2.04f*x);};
 auto at=[&](F x,F h){return center+V{x,2.265f+h*.297f,h};};
 for(int i=-200;i<200;i++){
    F x=i*.25f,b=x+.25f;
    for(int j=0;j<8;j++){
     auto border=[&](F x,F j){return at(x,hill(x)*j*.125f+.058f*sin(j*5.3+x*.297f));};
     int color[8]={0x73be53,0x85c846,0x78bd40,0x7dc74b,0x73c13c,0x69b13d,0x76c93d,0x8aca50};
     quad(border(x,j),border(b,j),border(b,j+1),border(x,j+1),{night?0x344761:color[j],83});
    }
 }
 auto trail=[](F t){return .1f+6.53f*sin(6.26f*t-2.146f)*sm(.17f,.73f,t)-.76f*t;};
 auto follow=[&](F t,F s){
    F x=trail(t),width=3.08f*(1.f-sm(.018f,.454f,t))+.369f+.577f*sq(1-t);
    return at(x+s*width,t*hill(x)+.136f*(1-t))-Y*.057f;
 };
 for(int i=0;i<98;i++){
    F a=i*.01f,b=a+.01f;
    quad(follow(a,-1),follow(a,1),follow(b,1),follow(b,-1),{0xe5a54f,80});
 }
 // Broken grass strokes on the contour. Avoid the path, leave the crest clean.
 for(int j=0;j<334;j++){
   F x=14.1f*sinf(j*1.391f+.741f),frac=.617f+.348f*cosf(j*4.113f);
   if(fabsf(x-trail(frac))<.71f)continue;
   V p=at(x,frac*hill(x))-Y*.118f;
   F width=.053f+.273f*sq(sinf(j*7.31f));
   V a=p+X*width+Z*(.025f*cosf(4.03f*j)-.027f*sinf(x*.37f));
   int dye=night?0x394865:j%5==0?0xd1d45c:j%2?0x519744:0x81bd52;
   tri(p-Z*.017f,p+Z*.032f,a,{dye,83});
 }
 // Three fine poles wind up the ridge towards the village.
 for(int j=0;j<4;j++){
   auto pole=[&](int k){F q=.556f+.103f*k;return follow(q,1.f)-Y*.154f+X*.18f;};
   F ht=.89f-.096f*j;
   V base=pole(j),cap=base+Z*ht;
   Mat oak={0x525042,81};
   line(base,cap,.034f,oak);
   line(cap-X*.154f-Z*.133f,cap+X*.154f-Z*.133f,.021f,oak);
   if(j)for(int i=0;i<7;i++){
     auto wire=[&](F s){return lerp(pole(j-1)+Z*(ht+.096f),cap,s)-Z*(.514f*s*(1.f-s));};
     line(wire(i/7.f),wire((i+1)/7.f),.011f,oak);
   }
 }
 // A line of hand-set fence posts follows the two turns in the lane.
 for(int j=0;j<21;j++){
   F q=.301f+.0283f*j;
   V a=follow(q,-1)-X*.201f-Y*.108f,b=follow(q+.0283f,-1)-X*.201f-Y*.108f;
   F h=.264f-.133f*q;
   line(a,a+Z*h,.027f,{0x775641,81});
   line(a+Z*(h*.67f),b+Z*(h*.67f),.017f,{0x906d47,81});
 }
 for(int j=0;j<4;j++){
    F x=-3.384f+j*.631f;
    V p=at(x,hill(x)) - Y*.147f;
    box(p,{.364,.229,.343},{j%2?0xf4be82:0xf3dc99,81});
    box(p+Z*.062-Y*.121,{.079,.024,.152},{0x694847,81});
    cyl(p+Z*.14,p+Z*.343,.302,.043,{j%2?0xa5462c:0x4c5676,81},4);
 }
 for(int j=0;j<64;j++){
    F x=13.74f*sinf(j*1.831f+.35f);
    F u=.515f+.475f*sinf(.718f*j);
    F r=.091f+.193f*sq(1-u)+.13f*sq(cosf(j*3.67f));
    if(fabsf(x-trail(u))<.83f+4.f*(1-sm(.018f,.391f,u)))continue;
    V p=at(x,hill(x)*u+.016f)-Y*.219f;
    Mat green={j%3==1?0x5e934a:0x357445,79};
    ball(p,{r,.116,r*.844f},green);
    ball(p+X*(.99f*r)-Z*(.16f*r),{.641f*r,.107,.632f*r},green);
 }
}
