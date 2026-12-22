#include "footpath.h"
#include "verge.h"
// Independent stalks are anchored in world space. A wind wave passes through neighbouring clumps.
void meadow(){
 fringe();
 seed=578739;
 int pal[]={0x64b747,0x246e44,0x65bb55,0x45a452,0x87c558,0x378440,0x53b054};
 for(int side:{-1,1})for(int i=0;i<1660;i++){
  F x=-8+18*rnd(),y=2.06f+2.572f*rnd()+.13f*cosf(2*x);
  F patch=.43f*sinf(3.78*x-2.95*y)+.32f*cosf(5.09*y+1.13*x)+.25f*sinf(8*x);
  if(patch<-.11f && i%9)continue; 
  if(patch<.19f && i%2)continue;
  if(side<0&&y>3.57&&i%3)continue;
  V g={x,y*side,0}; F h=(.047+.258*rnd())*(1.02+.54*patch);
  // The trampled verge follows the snail out of the stone's shadow.
  if(side<0){
   F verge=sat((fabsf(x+.635f)-1.467f)*2.3f)+sat((y-3.52f)*2.8f);
   F tuft=sm(-1.94f,-1.41f,x)*sm(.18f,-.18f,x)*sm(2.29f,2.85f,y);
   h*=.055f+.945f*sat(verge+tuft);
   h*=.125f+.875f*max(sm(.79f,1.45f,abs(x+1.05f)),sm(2.67f,3.64f,y));
  }
  if(side<0)h*=sm(-.136f,.085f,walkMargin(x,y));
  F drift=.193*sinf(2.82f*timeS+.81f*x+2.18f*y)+.06*cosf(6.*timeS+y);
  for(int k=0;k<10;k++){
   V b=g+X*((rnd()-.5)*.17)+Y*(.14*rnd());
   V a=X*(.014*(rnd()+.17))+Y*(.011*(rnd()-.5));
   V r=X*(h*(rnd()-.522+drift))+Y*(h*(rnd()-.5));
   F len=h*(.42+.58*rnd());
   V m=b+r*.27+Z*(len*.68);
   V d=b+r*.66+Z*(len*.917);
   int idx=(k%4==0 ? k+i : i+(k>6))%7;
   Mat c={pal[idx],9};
   quad(b-a,b+a,m+a*.46,m-a*.46,c);
   quad(m-a*.46,m+a*.46,d+a*.27,d-a*.27,c);
   tri(d-a*.27,d+a*.27,b+r+Z*len,c);
  }
  if(i%9==0 && patch>-.11){
   V v=g+Z*(h+.064)+X*(drift*.051);
   if(side>0 || y>=3.54f || abs(x+1.06f)>=1.46f)line(g,v,.004,{0x397738,2});
   V right=horizon();V front=cr(right,Z);
   Mat petal={i%4==0?0xfffae7:i%4==1?0xff4431:i%4==2?0xfec829:0xedbae2,2};
   F size=.027+.025*rnd();if(h<.05)size*=.13; if(side<0 && y<3.54f && abs(x+1.06f)<1.46f)continue;
   for(int j=0;j<6;j++){
    F phi=j*piA/3;
    V r=right*cosf(phi)+Z*sinf(phi);V across=cr(front,r);
    quad(v,v+(r*.72-across*.38)*size,v+r*size,v+(r*.72+across*.38)*size,petal);
   }
   orb(v+front*.006,.277*size,{0xffba07,2});
  }
 }

 // A low carpet of gouache below loose, tapering strokes. Contact stays bare.
 unsigned saved=seed;seed=28793;
 int greens[]={0x74bf55,0x298449,0x8bc343,0x389751,0x67bc39,0x479d44,0x87cb63,0x227238};
 auto verge=[](F x){
   F belt=sm(1.222f,2.457f,x)*(1-sm(4.7f,6.26f,x));
   return 2.17f-belt*(.912f-.11f*sinf(4.84f*x)+.082f*cosf(2.53f*x)+.122f*sm(2.58f,3.41f,x));
 };
 auto ground=[&](F x,F t){
   F y=verge(x)*(1-t)+2.88f*t;
   F m=.44f*sinf(5.23f*x-3*y)+.35f*cosf(4.3f*y+4*x)+.21f*sinf(16.32f*x+2.284f*y);
   return V{x,-y,.004f+sm(-.073f,.163f,walkMargin(x,y))*(.066f+.035f*m)*sm(.0,.156,t)*sm(1,.61,t)*sm(1.21,1.87,x)*sm(6.18,5.45,x)};
 };
 for(int i=0;i<146;i++)for(int j=0;j<12;j++){
   F x=1.21f+.034f*i,y=j/12.f;
   quad(ground(x,y),ground(x,y+1/12.f),ground(x+.034,y+1/12.f),ground(x+.034,y),{0x479e47,91});
 }
 for(int i=0;i<418;i++){
   F x=1.21+4.92*rnd();
   V b=ground(x,.024f+.848f*rnd());
   F phase=.32f*sinf(4.29f*x-2.78f*b.y)+.39f*cosf(7.33f*x+3.5f*b.y)+.29f*sinf(3.91f*b.y-1.992f*x);
   // Let the green underpainting show through. The same islands
   // contain most of the broad blades, dark hairlines and seed stalks.
   if(phase<-.13f && i%17)continue;
   if(phase<.22f && i%4)continue;
   F fall=sm(.013,.31,-b.y-verge(x));
   F h=(.054f+.242f*rnd())*(.787f+.46f*phase)*(.84f+.341f*fall);
   F wind=.091f*sinf(3*timeS+.9f*x-2.7f*b.y)+.034f*sinf(4.12f*timeS-b.y);
   F lean=wind+.219f*sinf(4.9f*x-2.88f*b.y);
   for(int j=0;j<9;j++){
     F spread=(j-4)*.245f;
     V p=b+X*(spread*.049)+Y*(.034*(rnd()-.5))-Z*.012;
     F len=(.041f+h*(.56f+.37f*rnd()+.16f*(1.f-abs(spread))))*sm(-.032f,.141f,walkMargin(p.x,-p.y));
     F width=(.00191f+.0072f*rnd())*(1.+.18*phase);
     F bend=len*(lean+.629f*spread+.341f*(rnd()-.5));
     F arc=len*(.034+.099*rnd())*spread;
     V u=X*width+Y*(.007f*(rnd()-.5));
     V a=p-u,c=p+u;
     int palette[]={0x369442,0x44a64a,0x5fbf45,0x38944d,0x72be41,0x54b443,0x53ad47,0x438f42};
     int color=(j==3&&i%3!=0)?0x125633:(j==6&&i%3==1)?0xb6df4d:(j==2&&i%5<2)?0x126337:palette[(i+(j==1||j==4?3:0))%8];
     for(int k=1;k<=5;k++){
       F t=.2f*k;
       V tip=p+X*(bend*(.36f*t+.64f*t*t)-arc*sinf(piA*t))+Z*(len*t);
       V rad=u*(.901f+.241f*sinf(t*piA)-.886f*t*t);
       quad(a,c,tip+rad,tip-rad,{color,9});a=tip-rad;c=tip+rad;
     }
   }
 }
 // Slender seed stems follow the same gust as the broader blades.
 seed=74183;
 for(int i=0;i<109;i++){
   F x=1.21f+4.92f*rnd();
   V b=ground(x,.175f+.669f*rnd());
   F gust=.091f*sinf(3*timeS+.9f*x-2.7f*b.y)+.034f*sinf(4.12f*timeS-b.y);
   F tilt=gust+.33f*sinf(x*4.9f-2.88f*b.y)+.39f*(rnd()-.5f);
   F h=.068f+.184f*rnd();if(walkMargin(x,-b.y)<.096f)continue;
   V tip=b+Z*h+X*(tilt*h);
   bow(b,b+Z*(.62f*h)+X*(.17f*tilt*h),tip,.0028f,{i%4==0?0x8db531:0x1c6c34,9},4);
   if(i%5==0){
    V seedTip=tip+Z*.063f+X*(tilt*.092f);
    V mid=lerp(tip,seedTip,.43f);
    quad(tip,mid-X*.008f,seedTip,mid+X*.008f,{0xc9da55,9});
   }
 }
 // Sparse flower stems in the near plane, with seed heads bending in the gusts.
 seed=9614;
 for(int i=0;i<19;i++){
   F x=1.48f+4.34f*rnd();
   F sway=.068f*sinf(3*timeS+.9f*x+4.12f);
   V base={x,-1.306f-.62f*rnd(),.002};
   F h=.188f+.115f*rnd();if(walkMargin(x,-base.y)<.138f){rnd();continue;}
   if(fabsf(x-3.05f)<.36f)h*=.273f;
   V bud=base+X*sway+Z*h;
   bow(base,base+X*(.022-sway*.18)+Z*(h*.72),bud,.005f,{0x4f831d,2},5);
   F size=.024+.021*rnd();
   V side=horizon(),front=cr(side,Z);
   for(int j=0;j<5;j++){
     F az=2*piA*j/5+sway*1.97;
     V petal=side*cosf(az)+Z*sinf(az),width=cr(petal,front);
     V v=bud+(petal*.7f-width*.341f)*size,u=bud+(petal*.64f+width*.373f)*size;
     Mat tint={i%5==1?0xf47643:i%3==1?0xe581bb:0xfffbea,9};
     V tip=bud+petal*size;
     quad(bud,v,tip-width*(.198*size),tip+width*(.187*size),tint);
     tri(bud,tip+width*(.187*size),u,tint);
   }
   orb(bud+front*.006,.251*size,{0xfcb42c,9});
 }
 // Blade clusters in the downhill half are shorter and bend in groups.
 seed=3471;
 if(timeS<5.43f||(timeS>=8.97f&&timeS<16.37f)||timeS>=20.28f){
   footpath();
   for(int i=0;i<2850;i++){
    F x=-8+16*rnd(),y=-3.431f-6.85f*rnd();
    F wave=.17*sinf(3.35*timeS+2.57*x+1.19*y)+.097*cosf(4.02*timeS-x+2*y);
    F slope=.53+.233*sinf(2.34*x+1.73*y)+.171*cosf(1.42*x-4.76*y)+.1*sinf(8.21*y);
    if(slope<.501f && i%9)continue;
    F h=(.071+.206*rnd())*(.558+.856*slope)*sm(-.14f,.22f,walkMargin(x,-y));
    V st=V{x,y,-.006f};
    for(int k=0;k<9;k++){
      V a=X*(.006f+.013f*rnd())+Y*((rnd()-.5)*.026);
      V b=st+X*((rnd()-.5)*.362)+Y*((rnd()-.5)*.191);
      V d=X*(h*(wave+1.27*rnd()-.68))+Y*(h*(.76*rnd()-.403));
      F z=h*(.43+.68*rnd());
      V m=b+d*.29+Z*(z*.73),tip=b+d+Z*z;
      if(slope<.49 && k%3!=0)continue;
      Mat color={greens[(i+3*k)%8],9};
      quad(b-a,b+a,m+a*.53,m-a*.53,color);
      tri(m-a*.53,m+a*.53,tip,k%3?color:Mat{slope>.44?0x8fdb54:0x8ec141,9});
    }
   }
 }
 // Broad, tapered groups lean in phase. Keep their roots on the verge
 // and leave the path, lever contact and snail's route completely clear.
 seed=852471;
 for(int i=0;i<1060;i++){
   bool front=i<720;
   F x=front?1.22f+4.883f*rnd():-3.7f+11.f*rnd();
   F r=.013f+.92f*rnd();
   V root=front?ground(x,r):V{x,2.22f+1.945f*r,-.007f};
   F y=root.y;
   F band=.46f*sinf(6.7f*x+2.8f*y)+.31f*cosf(2.8f*x-4.2f*y)+.23f*cosf(11.06f*y+1.49f*x);
   if(band<.024f && (i%12))continue;
   F wave=.106f*sinf(3*timeS+.9f*x-2.7f*y)+.057f*sinf(4.12f*timeS-y);
   F lean=wave-.335f*sinf(4.23f*x+1.64f*y)+.151f;
   F height=(.111f+.273f*rnd()+.076f*band)*(.837f+.39f*sm(.0f,.38f,r));
   if(front)height*=sm(-.026f,.184f,walkMargin(x,-root.y));
   if(!front)height*=.63f+.29f*sm(2.55f,3.39f,y);
   F sun=band+.78f*rnd();
   int paint=sun>.66f?0x78c34c:(sun>.12f?0x41b558:0x2d8851);
   for(int j=0;j<7;j++){
     F fan=.33f*(j-3);
     V b=root+X*(.06f*fan)+Y*(.067f*(rnd()-.5f))-Z*.015f;
     F h=height*(.47f+.58f*rnd()+.14f*(1-abs(fan)));
     V u=X*(.004f+.012f*rnd())+Y*(.012f*(rnd()-.5f));
     V drift=X*(h*(lean+.421f*fan+.3f*(rnd()-.5f)))+Y*(h*.28f*(rnd()-.51f));
     V mid=b+Z*(.57f*h)+drift*.297f,tip=b+Z*h+drift;
     Mat base={j==1?0x1d6f3a:paint,9},top={j==5&&sun>.38f?0x94d760:(j==1?0x1d6f3a:paint),9};
     quad(b-u,b+u,mid+u*.76f,mid-u*.76f,base);
     tri(mid-u*.76f,mid+u*.76f,tip,top);
   }
 }
 seed=saved;
}
