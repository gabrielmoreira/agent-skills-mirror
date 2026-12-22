#include "helm.h"
#include "deckhand.h"
// Windward island. All shots use the same world, lens phase and boat coordinates.
const V bulb={0,0,10};
const Mat brass={0xf6b74c,3},enamel={0xf44338,30},plaster={0xffecc8,30},marine={0x22304d,4},warm={0xffc558,11};
V radial(F a){return {cosf(a),sinf(a),0};}
void lighthouse(F t){
 auto drum=[](F z,F h,F r,F R,Mat m){cyl(Z*z,Z*(h+z),r,R,m,48);};
 drum(.78,.64,2.25,2.01,marine);
 drum(1.36,.18,2.06,2.06,plaster);
 for(int j=0;j<5;j++){
  F r=1.88-.173*j,z=1.54+1.39*j;
  drum(z,1.39,r,r-.173,j%2?enamel:plaster);
  for(int i=0;i<4;i++){
   V n=radial(i*1.570796-.45f*(j%2)),u=cr(n,Z);
   V a=n*(r-.074)+Z*(z+.63f);
   if(j==0&&i==3){
    box(a,{.96,.198,1.34},marine,u,n,Z);
    box(a+n*.095,{.786,.15,1.16},{0x35698b,5},u,n,Z);
    cyl(a+Z*.23+n*.17,a+Z*.23+n*.208,.228,.228,brass,16);
    cyl(a+Z*.23+n*.209,a+Z*.23+n*.22,.171,.171,warm,16);
    orb(a-u*.275+n*.211-Z*.21,.059,brass);
   }else{
    box(a,{.405,.13,.762},marine,u,n,Z);box(a+n*.073,{.33,.04,.629},warm,u,n,Z);
    for(int q:{-1,1})line(a+n*.103+Z*(.09*q)-u*.177,a+n*.103+Z*(.09*q)+u*.177,.021,marine);
    box(a-Z*.386,{.51,.36,.095},plaster,u,n,Z);
   }
  }
 }
 drum(8.49,.26,1.05,1.69,marine);drum(8.75,.13,1.81,1.81,enamel);
 drum(8.88,.094,1.81,1.81,marine);drum(8.974,.235,1.05,.82,brass);
 drum(9.137,.104,.92,.92,marine);drum(9.24,.44,.21,.166,brass);
 drum(9.61,.13,.319,.295,marine);drum(9.732,.072,.27,.29,brass);
 ball(bulb,{.255,.255,.299},{0xffed92,11});
 for(int j=0;j<16;j++){
  V d=radial(j*piA/8);line(d*1.73+Z*8.95,d*1.73+Z*9.46,.021,marine);
  if(j%4==1&&(t<5.43||t>8.56))line(d*1.07+Z*8.94,d*1.07+Z*10.93,.048,marine);
 }
 for(F h:{9.23f,9.46f})loop(Z*h,X*1.73,Y*1.73,.024,marine);
 for(int j:{0,1}){
  F a=-piA*.5f+(t-2.f-.64f*j)*(2*piA/2.04f);V n=norm(radial(a)-Z*.424f),u=cr(radial(a),Z),v=cr(u,n);
  V p=bulb+n*.65f;
  for(int side:{-1,1}){
   V b=p+u*(side*.364f);
   line(b-Z*.48,b+Z*.46,.028,brass);
   line(b-Z*.48,bulb-Z*.814,.044,marine);
   if(t<5.43||t>8.56)line(b+Z*.46,bulb+Z*.78,.025,marine);
  }
  loop(p,u*.364,v*.364,.038,brass,44);
  cyl(p-n*.015,p+n*.019,.341,.341,{0xffe684,41},44);
  for(int side:{-1,1}){
   for(int g=1;g<=5;g++)loop(p+n*(side*.026),u*(.061*g),v*(.061*g),.008,{0x2d6482,43},28);
   line(p+u*.084+v*.229+n*(side*.038),p+u*.203+v*.141+n*(side*.038),.015,{0xffffff,11});
  }
 }
 if(t<5.43||t>8.56){
  drum(10.855,.15,1.29,1.31,marine);drum(11,.69,1.34,.197,enamel);
  drum(11.64,.43,.101,.081,brass);orb(Z*12.11,.149,brass);
  for(int j=0;j<12;j++){V n=radial(j*piA/6);line(n*1.32+Z*11,n*.183+Z*11.699,.022,marine);}
 }
}
static F seaLevel(F x,F y,F t){
   F lee=sm(4.2,11,sqrtf(x*x+y*y))*sm(2.9,10,sqrtf(x*x+sq(y+19)));
   F eddy=.642f*sinf(.358f*x-.314f*y-.381f*t)+.372f*cosf(.717f*x+.114f*y+.486f*t);
   F heave=sinf(.279f*x+.814f*y+1.108f*t+eddy);
   F swell=sinf(-.537f*x+.582f*y+1.39f*t+1.15f*cosf(.448f*x-.083f*y-.21f*t));
   F shortwave=cosf(1.158f*x+.811f*y+2.14f*t+.72f*eddy);
   F surface=.556f*heave+.328f*swell+.159f*shortwave;
   F chop=.206f*(surface*surface-.242f);
   // Shallow cross chop in the mouth of the bay. Keep the full
   // offshore swell past the breakwater.
   F shallow=sm(1.25f,6.3f,x)*sm(25.f,13.f,x);
   // The sheltered bank behind the deck has smaller, faster waves.
   // Fade the long crests gently before they reach the opposite shore.
   F leeBank=sm(24.05f,30.f,-y)*(1.f-sm(7.f,18.f,fabsf(x)));
   F wind=.113f*sinf(1.23f*x+3.46f*y+1.936f*t+eddy);
   return (.058f+.421f*lee*(1-.79f*sm(12,29,x)))*((surface+chop)*(1.f-.721f*leeBank)+wind*leeBank)*(1.f-.63f*shallow);
 }
void ocean(F t){
 skybox();seed=573;
 // The swell loses height in the lee of the island and directly under the skiff.
 // A long wave train bends into the cove. The shorter trains
 // overtake it at an angle. Reconstruct shared normals across triangles
 // so that a bright crest can roll through a cell without popping.
 auto level=[&](F x,F y){return seaLevel(x,y,t);};
 auto span=[](int i){F a=i*.203f;return a*(1.f+.000018f*a*a*a*a);};
 constexpr int end=99,N=1+end*2;
 struct Joint{V p,n;};
 Joint row[N]={};
 for(int j=-end;j<=end;j++){
   Joint left={},prior={};
   for(int i=-end;i<=end;i++){
     F x=span(i),y=span(j)-11,z=level(x,y);
     constexpr F r=.056f;
     Joint pt={{x,y,z},norm(V{level(x-r,y)-level(x+r,y),level(x,y-r)-level(x,y+r),2*r})};
     Joint top=row[i+end];
     if(j>-end&&i>-end){
       Mat oceanInk={0x205da6,40};
       tri(prior.p,top.p,pt.p,oceanInk,prior.n,top.n,pt.n);
       tri(prior.p,pt.p,left.p,oceanInk,prior.n,pt.n,left.n);
     }
     prior=top;row[i+end]=left=pt;
   }
 }
 // A little stepped basalt islet, seen through the still air beyond the bow.
 // Branches and canopy sit in the world, so the headland can clear the frame
 // naturally as the camera swings round onto the lighthouse.
 {
   V key={32.4,3.15,0};
   Mat shale={0xad9083,48},ridge={0xccac83,48},trunk={0x713653,48};
   V ledge=key+V{.08,-.36,2.12},earth=ledge+V{-.39,.29,1.26};
   cyl(key-Z*1.51,ledge,3.468,2.825,shale,8);
   cyl(ledge-Z*.1,earth,2.27,1.56,ridge,7);
   cyl(key-Y*2.72-Z*.38,key-Y*2.62+Z*1.31,1.235,.738,ridge,6);
   cyl(key+Y*3.29-Z*.83,key+Y*3.19+Z*.58,1.235,.713,shale,6);
   cyl(key+Y*2.22-Z*.44,key+Y*2.12+Z*1.87,1.07,.912,ridge,5);
   cyl(key-Y*1.58-Z*.42,key-Y*1.48+Z*1.91,1.39,1.12,shale,6);
   cyl(ledge+Y*.65-Z*.23,earth+Y*.69,.994,.941,shale,5);
   // The service wall sits on staggered rock slabs. A broken windbreak
   // extends towards the channel, lower and paler than the main trunk.
   for(int j=0;j<8;j++){
     F w=.623f*j-2.1f;
     V p=key+V{-2.41f+.236f*w*w,w,-.57f};
     F height=2.04f+.25f*sinf(3.7f*j);
     cyl(p,p+V{-.024f,.148f,height},.674f,.535f,j%3?shale:ridge,6);
   }
   V seat=key+V{.3,2.28,1.42};
   cyl(seat-Z*1.12,seat+V{.59,.4,2.039},1.66,.935,shale,5);
   cyl(seat+X*.25,seat+V{.53,.22,2.73},1.11,.71,ridge,6);
   for(int j=0;j<3;j++){
    V limb=seat+V{.52,.23,2.27};
    cyl(limb+Z*(j*.784f),limb+V{.026f,.42f+.109f*j,1.827f+j*.56f},1.12f-.26f*j,.086f,{j%2?0x68879c:0x4f768a,48},7);
   }
   for(int j=0;j<7;j++){
    V p=earth+V{-.67f-.49f*cosf(j),.46f*j-1.48f,-.03f+.118f*cosf(6.84f*j)};
    ball(p,{.46,.57,.283+.154*sinf(j*2.7)},{j%2?0x79aa74:0x528268,48});
   }
   V bough=earth+V{.13,.37,3.014};
   cyl(earth-Z*.17,bough,.328,.194,trunk,7);
   cyl(bough-Z*.87,bough-Y*1.21+Z*.42,.133,.109,trunk,7);
   cyl(bough-Z*1.38,bough+Y*1.24+Z*.11,.186,.113,trunk,7);
   cyl(earth-Z*.028,bough+V{-.2f,-1.08f,1.24f},.127,.076,trunk,6);
   ball(bough+V{.61,-1.08,.42},{1.23,1.364,1.49},{0x36817d,48});
   ball(bough+V{.41,1.19,.24},{1.74,1.29,1.04},{0x53967c,48});
   ball(bough+V{-.224,.221,1.09},{1.69,1.623,1.263},{0x72ae88,48});
   ball(bough+V{-.66,-1.21,1.16},{.908,1.17,.999},{0x64cca6,48});
   ball(bough+V{-.78,.179,1.54},{.93,.95,.882},{0x56ba9e,48});
   ball(bough+V{-.68,-1.278,.076},{.83,1.087,.774},{0x365478,48});
 }
 // Keep the random sequence of the village, foam and driftwood.
 for(int i=0;i<76;i++)rnd();
 // Two ridges in one continuous world. The near range drops into the water
 // at intervals, exposing paler peaks across the intervening strait.
 for(int far=0;far<2;far++){
   const int steps=1652;
   auto ridge=[&](F q,F u){
     F a=q+2.41f*far;
     F spur=.41f*sinf(7*a+.421f*cosf(3*a))+.293f*cosf(15*a+.41f)+.217f*sinf(28*a+.7f*sinf(9*a))+.105f*cosf(43*a+.6f);
     F swell=.36f*cosf(4*a-.6f)+.69f*sinf(5*a+.791f);
     F relief=3.69f*spur+2.75f*swell;
     F peak=far?6.43f+.675f*relief:1.87f+.581f*relief;
     // Break the encircling ridge opposite the lighthouse. Only the western
     // headlands catch the last daylight. The ship can yaw past the gap.
     F channel=sm(.532f,.732f,cosf(q+.197f));
     peak-=channel*(far?12.4f:6.7f);
     // Shallow sound to port. A shelf of rock leads up to a broken bluff.
     F inlet=sm(.804f,.944f,cosf(q+1.435f));
     F x=cosf(q+(far?-.028f:-.013f));
     F bluff=1.f-sm(-.192f,.151f,x+.007f*sinf(74*q));
     F seam=.51f*sinf(51*q+.75f*cosf(28*q))+.29f*sinf(85*q)+.19f*cosf(171*q);
     F edge=far?-1.86f+(17.5f+seam*.76f+spur*1.74f)*bluff:
                        -1.51f+(2.42f+seam*.55f+spur*.65f)*(1.f-sm(-.041f,.041f,x+.011f*sinf(48*q)));
     F knuckle=.19f*sinf(224*q+1.3f*sinf(54*q))+.121f*cosf(416*q+2.f*sinf(119*q))+.059f*sinf(730*q);
     F fault=.42f*sinf(83*q+2.f*cosf(217*q))+.29f*cosf(136*q)+knuckle;
     peak+=inlet*(edge-peak+.291f*seam+.351f*fault);
     peak+=.48f*knuckle*sm(1.f,5.4f,peak);
     F coast=(far?63.f:41.9f)+2.7f*sinf(6*a)+1.19f*spur+inlet*(far?12.f:15.f);
     F cut=1.f-u;
     F r=coast-cut*(6.25f+1.29f*sinf(14*a)+1.51f*cosf(8*a+3.91f*cut));
     r+=inlet*(.51f*knuckle+.417f*fault+.14f*cosf(45*q+12*cut));
     return radial(q)*r+Z*(peak-(2.7f+abs(peak))*powf(cut,1.24f));
   };
   struct RidgePoint{V p,n;};
   RidgePoint prior[9]={};
   for(int i=0;i<=steps;i++){
     F a=2*piA*i/steps;
     RidgePoint left={},low={};
     for(int j=0;j<=8;j++){
       F u=j*.125f;
       V pt=ridge(a,u);
       V n=norm(cr(pt-ridge(a,u-.012f),ridge(a+.002f,u)-ridge(a-.002f,u)));
       RidgePoint here={pt,n},last=prior[j];
       if(i&&j){
         Mat tone={far?0x7b8bd9:0x334bad,46};
         tri(left.p,low.p,pt,tone,left.n,low.n,n);
         tri(left.p,pt,last.p,tone,left.n,n,last.n);
       }
       prior[j]=low=here;left=last;
     }
   }
 }
 for(int j=-4;j<=6;j++){
  V pos={j*4.64f+1,14.1f+rnd()*5.96f+4.24f*sin(j*1.14f),0};
  pebble(pos,{6,5,1.74},{0x383e58,30});
  for(int i=0;i<3;i++){
   V base=pos+V{(i-1)*1.18f,2.f+.51f*i,.52f};
   F h=1.83+2.04*abs(sin(3.71*j+i));
   for(int k=0;k<3;k++){
    V b=base+Z*(h*(.42*k+.14));
    cyl(b,b+Z*(1.07*h),h*(.58-.114*k),.024,{k%2?0x142648:0x1b4158,30},9);
   }
  }
  F high=.63*(1+cos(j*2.47));
  box(pos+Z*1.64,{3.371,3.16,.63f+1.94f*high},{0xf5d495,5});
  cottage(pos+Z*(1.37+high),1.06,j%2?0x9c3027:0x32677c);
  if(j%3==0){
    V b=pos+V{2.53,1.18,1.28};box(b+Z*2.21,{1.51,1.61,4.57},plaster);
    cyl(b+Z*4.49,b+Z*6.9,1.21,.082,{0x2c374a,30},4);
    cyl(b+Z*6.9,b+Z*7.45,.042,.042,marine);
    for(int i=0;i<3;i++)box(b-Y*.857+Z*(1.856+i*.942),{.279,.092,.592},warm);
  }
  for(int side:{-1,1})box(pos+V{1.06f*side,-1.647,2.61f+high},{.4,.05,.63},warm);
 }
 for(int j=0;j<24;j++){
  V q=radial(j*2.399f)*(3.89f+.74*rnd());
  pebble(q,{.86f+rnd(),1.51f,.28f+.945f*rnd()},{j%3?0x484d68:0x52577a,30},7,4,.36);
  loop(q+Z*(.021+.032*sin(t*3.4+j)),X*(1.66+.19*sin(3*t+j)),Y*(1.26+.172*sin(3*t+j)),.031,{0x87d9f8,12},14);
 }
 pebble({0,0,-.53},{5.3,5.14,1.916},{0x578881,30},17,6,.074);
 box({0,0,1.334},{2.59,7.89,.172},{0xa25534,5});
 for(int j=0;j<20;j++){
  V p={0,-3.68f-j*.27f,1.34f-.016f*j};box(p,{1.92,.263,.096},{j%3?0xb36a48:0x8e493c,5});
  if(j%6==0)for(int side:{-1,1}){
    V b=p+X*(1.01f*side);
    line(b-Z*1.45,b+Z*.49,.091,marine);orb(b+Z*.52,.105,warm);
    if(j<18)bow(b+Z*.38,b-Y*.81-Z*.12,b-Y*1.62+Z*.285,.027,{0xe2b06f,5},9);
   }
 }
 // Tiny broken spray marks around the seaward rocks of the island.
 for(int j=0;j<28;j++){
   V r=radial(j*2.399f); V v=cr(r,Z);
   F progress=fmodf(t*.849f+.312f*j,1.f);
   for(int l=0;l<4;l++){
    F f=progress;
    V c=r*(5.843-.887*f)+v*(.49f*sinf(j)-.07f*l+.039f*f)+Z*(.018+(1.45-.241*l)*f*(1-f));
    line(c,c+r*(.066*(1-f))+Z*(.093*(2*f-1)),.022*(1-f*f),{0xbadaff,12});
   }
 }
 for(int j=0;j<21;j++){
  V p=radial(j*2.4f)*(12.6+23*rnd())+Z*(.08+.09*sin(t*2.3+j));
  // Clear the marked channel between the tower and the boat.
  if(p.y < -7.5f && p.y > -21.65f && p.x > -4.11f && p.x < 8.04f)
     p.x-=13.46f;
  if((p.x>6.f&&p.y<4.f)||p.y< -22.f)continue;
  cyl(p,p+Z*.383,.315,.186,enamel,8);line(p,p+Z*.822,.032,brass);orb(p+Z*.831,.083,warm);
 }
}
#include <array>
#include "cutter.h"
// Solve for the sea crossing in the same frame as the rolling hull.
// Keep the spray in world space once it detaches.
static V waterEdge(F x,F side,F t){
 const F roll=.041f*sinf(2.34f*t+.461f)+.012f*sinf(4.71f*t);
 const F pitch=.024f*cosf(3.7f*t+.18f)+.009f*sinf(1.74f*t);
 F r=cosf(roll),s=sinf(roll),a=cosf(pitch),b=sinf(pitch);
 V q={.346f+.177f*sinf(t*1.62f),-19.f,1.568f+.073f*sinf(3.7f*t)};
 F d=-1.59f;
 V w;
 for(int j=0;j<4;j++){
   F slide=(-d-.5f)/1.296f;
   F y=side*breadth(x)*(.967f-.083f*min(slide,1.f)-.403f*max(0.f,slide-1.f)*1.296f/.595f);
   F h=s*y+r*d;
   w=q+V{a*x+b*h,r*y-s*d,a*h-b*x};
   d+=seaLevel(w.x,w.y,t)-w.z;
 }
 return w;
}
static void waterKick(F t){
 Mat ice={0xcaf5ff,53},white={0xfffbf4,53},light={0x78c8ee,53};
 for(int side:{-1,1}){
   // The heel of the hull meets a moving crest before dead bottom.
   F frequency=3.7f/(2*piA);
   F now=t*frequency+.519f-.116f*(1-side);
   F dt=(now-floorf(now))/frequency;
   if(dt>1.38f)continue;
   for(int part=0;part<2;part++){
     F at=dt-.131f*part;
     if(at<0||at>1.11f)continue;
     F center=-2.97f+1.06f*part+.603f*at;
     F gain=sm(0,.326f,at)*(1.f-sm(.286f,1.078f,at))*(1-.41f*part);
     F reach=1.01f+.716f*at;
     V last[6]={};
     for(int j=0;j<=92;j++){
       F u=j/46.f-1.f;
       F scallop=.647f+.207f*cosf(9.f*u-4.7f*at)+.184f*cosf(24.f*u+.871f+6.2f*at)+.086f*cosf(38.f*u-9.f*at);
       F strength=sq(1.f-u*u)*gain;
       F x=max(-3.374f,center+reach*u);
       strength*=sm(-3.374f,-3.185f,x);
       F fluke=.24f*sq(sat(1.f-13.f*fabsf(u+.19f-.177f*at)))+.38f*sq(sat(1.f-18.f*fabsf(u-.235f+.087f*at)));
       F ht=.213f*strength*(scallop+fluke+.115f*sinf(37.f*u+3.5f*at));
       V o=waterEdge(x,side,t);
       F toss=(.088f+.217f*at+.064f*scallop)*strength;
       V out=Y*side-X*(.61f-.171f*u);
       V tip=o+Z*ht+out*toss+X*(ht*(-.178f+.157f*sinf(u*7.f)));
       V lip=tip+out*(ht*(.233f+.21f*scallop))-Z*(ht*(.145f+.094f*cosf(23.f*u-5.f*at)));
       V base=o+out*(toss+.512f*strength);
       base.z=seaLevel(base.x,base.y,t)-.037f;
       V column[]={o-Y*(.051f*side)-Z*.041f,o+Z*(ht*.584f)+out*(toss*.427f),tip,lip,
          lerp(lip,base,.449f)-Z*(ht*.317f),base};
       if(j>0){
         for(int k=1;k<6;k++)quad(last[k-1],column[k-1],column[k],last[k],k<2?light:k<4?white:k==4?ice:light);
         F w=.022f*strength;
         if(w>.001f)line(last[2],tip,w,white);
         if(j%3==1&&w>.001f){
           F size=w*(.72f+.566f*scallop);
           V bead=lip+out*(.044f*strength)-Z*(strength*(.051f+.032f*sinf(37.f*u)));
           ball(bead,{size*.94f,size,size*.71f},white);
         }
       }
       copy(column,column+6,last);
     }
     for(int j=0;j<24;j++){
       F a=j*2.398f+.352f*part;
       F delay=.087f+.133f*(1+cosf(3.29f*j+.037f));
       F f=at-delay;
       if(f<0||f>.873f)continue;
       V ori=waterEdge(-2.78f+1.046f*part+.511f*sinf(a),side,t-f);
       F speed=(2.44f+.853f*cosf(a*5.19f))*(1-.145f*part);
       V pos=ori+V{.29f+.836f*sinf(a),side*(1.253f+.449f*cosf(a)),speed}*f+Z*(.014f-4.905f*f*f);
       F height=pos.z-seaLevel(pos.x,pos.y,t);
       F size=(.021f+.011f*cosf(a*2.82f))*sm(.0f,.078f,f)*sm(-.009f,.104f,height);
       if(size>.001f)ball(pos,{size,size,size*(1.f+.318f*fabsf(speed-9.81f*f))},j%4?white:ice);
     }
   }
 }
}
void skiff(V q,F t){
 waterKick(t);
 const auto keel=verts.size();
 cutter(q);
 V pole=q+X*3.716-Y*.216+Z*.316;
 steering(mate(q),t);rig(pole,q,t);
 for(int i=0;i<3;i++)cyl(pole+Z*(.016+i*.063),pole+Z*(.079+i*.063),.226-i*.037,.222-i*.037,i==1?brass:marine,16);
 line(pole,pole+Z*1.955,.136,{0xb36d38,5});
 for(F z:{.35f,1.044f,1.525f})line(pole+Z*z,pole+Z*(z+.061),.149,marine);
 line(pole-X*.132+Y*.012+Z*.201,pole-X*.132+Y*.012+Z*1.956,.014,{0xe7af57,5});
 orb(pole+Z*1.992,.076,brass);
 // Cord under tension, with two lashings and an undulating woven pennant.
 for(int side:{-1,1}){
   V top=pole+Z*(1.493+side*.043),base=pin(q,side>0?3.96:3.47,side);
   line(top,base,.013,marine);
   for(int i=0;i<3;i++)line(lerp(base,top,.06+.036*i),lerp(base,top,.079+.036*i),.023,brass);
   line(top-Z*.031,top+Z*.031,.068,marine);
 }
 auto flag=[&](F x,F y){
   return pole+X*(.917*x)+Y*(.127*x*sinf(9*t-x*8))+Z*(1.75+.213*(1-x)*y+.071*x*sinf(8*t-x*5.12));
 };
 for(int i=0;i<16;i++){
   F a=i/16.f,b=a+.0625;
   quad(flag(a,-1),flag(b,-1),flag(b,1),flag(a,1),i==2?plaster:enamel);
   for(int h:{-1,1})line(flag(a,h),flag(b,h),.009,marine);
 }
 // Brass and glass storm lantern, five cage ribs and a swing handle.
 V wick=q-X*3.28+Y*.773+Z*.983;
 line(q-X*3.28+Y*.773,wick-Z*.167,.042,marine);
 cyl(wick-Z*.191,wick-Z*.146,.17,.19,marine,12);
 cyl(wick-Z*.148,wick+Z*.153,.154,.129,{0xffb441,11},8);
 cyl(wick+Z*.151,wick+Z*.238,.198,.084,marine,12);
 cyl(wick+Z*.229,wick+Z*.282,.068,.068,brass,10);
 loop(wick+Z*.27,X*.083,Z*.095,.012,marine,18);
 for(int i=0;i<5;i++){
   V r=radial(1.257*i+.159);
   line(wick+r*.157-Z*.151,wick+r*.136+Z*.159,.013,marine);
 }
 for(int j:{-1,1})loop(wick+Z*(.147*j),X*.159,Y*.159,.014,brass,16);
 // A coopered keg is lashed inboard near the coil of rope.
 V c=q+X*2.18-Y*1.513+Z*.339;
 for(int j=0;j<14;j++){
   V r=radial(2*piA*j/14),u=radial(2*piA*(j+1)/14);
   for(int h=0;h<6;h++){
    F a=h*.104,b=a+.104,ra=.199+.047*sinf(a*5.03),rb=.199+.047*sinf(b*5.03);
    quad(c+r*ra+Z*a,c+u*ra+Z*a,c+u*rb+Z*b,c+r*rb+Z*b,{j%3?0xa7582c:0xd07737,5});
    line(c+r*ra+Z*a,c+r*rb+Z*b,.006,marine);
   }
 }
 for(int j=0;j<3;j++){
   F h=.085+.223*j,r=.199+.047*sinf(h*5.03);
   cyl(c+Z*(h-.022),c+Z*(h+.024),r+.011,r+.011,marine,18);
   loop(c+Z*(h+.017),X*(r+.016),Y*(r+.016),.005,brass,20);
 }
 cyl(c+Z*.613,c+Z*.625,.199,.2,{0xd08644,5},16);
 loop(c+Z*.631,X*.199,Y*.199,.013,marine,16);
 for(int i=-1;i<=1;i++)line(c+V{.084f*i,-.171f,.63},c+V{.084f*i,.171f,.63},.005,marine);
 Mat hemp={0xfcc67c,5};
 V crown=c+Z*.659;
 line(crown-X*.178,crown+X*.178,.016,hemp);
 for(int side:{-1,1}){
  V arm=X*side;
  V tie=c+arm*.428-Y*.198;
  bow(crown+arm*.178,crown+arm*.225,c+Z*.598+arm*.231-Y*.016,.016,hemp,8);
  line(c+Z*.598+arm*.231-Y*.016,tie,.016,hemp);
  cyl(tie-Z*.025,tie+Z*.027,.035,.04,marine,10);
  loop(tie+Z*.034,arm*.026,Z*.036,.006,brass,14);
 }

 loop(q-Y*2.814+X*.727+Z*.138,X*.313,Z*.313,.081,enamel,36);
 for(int j=0;j<4;j++){V u=(X*cosf(j*1.571)+Z*sinf(j*1.571));V a=q-Y*2.814+X*.727+Z*.138+u*.313;line(a-cr(u,Y)*.063,a+cr(u,Y)*.063,.09,plaster);}
 for(int i=0;i<5;i++){
   F angle=.664*i+1.46;
   V a=q-Y*2.884+X*.727+Z*.138;
   auto point=[&](F angle){return a+X*(.367*cosf(angle))+Z*(.367*sinf(angle));};
   bow(point(angle-.23),point(angle)+Z*.035,point(angle+.434),.012,{0xf0cc85,5},10);
 }

 F wave=.66*hit(.01,.64,1.749)+move(t,15.56,16.78);
 V foot=mate(q);
 V n=cr(horizon(),Z),u=horizon();
 F shade=ramp(.29,.73)*(1-ramp(2.57,2.96))+ramp(11.32,12.17)*(1-ramp(13.11,13.71));
 F nod=hit(3.31,3.46,3.59)+hit(3.72,3.83,3.98),raise=hit(16.14,16.54,18.24);
 F gaze=.058+.68*ramp(.072,.471)-.872*ramp(2.74,3.19)+.689*ramp(11.59,12.42)-.7*ramp(13.14,13.72);
 F tilt=.01+.138*shade-.144*nod+.064*sin(t*3.09);
 string face=t<.12?"flat":t<1.918?"doubt":t<3.01?"gasp":t<3.93?"smile":t<11.9?"wink":t<13.27?"gasp":t<16.?"smile":"proud";
 deckhand(t,foot,face,tilt,gaze,nod,shade,raise);
 // Transform hull, lantern, mast, pennant, and sailor as one articulated
 // assembly. Waterline ribbons and droplets stay in the sea's frame.
 F roll=.041f*sinf(2.34f*t+.461f)+.012f*sinf(4.71f*t);
 F pitch=.024f*cosf(3.7f*t+.18f)+.009f*sinf(1.74f*t);
 F r=cosf(roll),s=sinf(roll),a=cosf(pitch),b=sinf(pitch);
 auto waveFrame=[&](V v){
    F z=s*v.y+r*v.z;
    return V{a*v.x+b*z,r*v.y-s*v.z,a*z-b*v.x};
 };
 for(auto i=keel;i<verts.size();++i){
   auto& m=verts[i];m.p=q+waveFrame(m.p-q);m.n=waveFrame(m.n);
 }

}
// The keeper has a navy wool cap and the same brass badge as the deckhand.
void harbourCap(V H,V R,V U,V N,F sz,F twitch){
 H=H+U*(.008f*sz);
 auto rod=[&](F q){return N*cosf(q)+R*sinf(q);};
 auto curl=[&](F q){return .029f*cosf(q)-.007f*sinf(2*q);};
 const int s=64;
 auto at=[&](F a,F v){
   F q=1.571f*v;
   return H+sz*(U*(.232f+.201f*sinf(q)+curl(a)*(1-v))+rod(a)*(.329f*cosf(q))-R*(.033f*v)+N*(.007*v*v));
 };
 auto yarn=[&](F a,F v){
   V dir=norm(rod(a)*cosf(v*1.57f)+U*(1.58f*sinf(v*1.57f)));
   verts.push_back({at(a,v),dir,0xa22e5888u,2,0,0});
 };
 for(int j=0;j<s;j++){
   F a=j*(2*piA/s),b=(j+1)*(2*piA/s);
   for(int i=0;i<14;i++){
     F l=i/14.f,h=(i+1)/14.f;
     yarn(a,l);yarn(b,l);yarn(b,h);yarn(b,h);yarn(a,h);yarn(a,l);
     if(j%4==0&&i>1&&i<12)line(at(a,l),at(a,h),sz*.0053,{0x192942,1});
   }
   auto hem=[&](F a,F h,F x){return H+sz*(U*(h+curl(a))+rod(a)*x);};
   V p=hem(a,.18,.349),q=hem(b,.18,.349),r=hem(b,.24,.346),u=hem(a,.24,.346);
   quad(p,q,r,u,{int(0xa235608cu),2});
   quad(p,q,hem(b,.182,.276),hem(a,.182,.276),{int(0xa21a3658u),2});
   quad(u,r,hem(b,.24,.31),hem(a,.24,.31),{int(0xa24a83acu),2});
   line(p,q,.0115*sz,ink);line(u,r,.010*sz,ink);
 }
 V bob=at(0,1)+U*(.018*sz)+R*(twitch*sz);
 porcelain(bob,.061f*sz,0xffefcc,12);
 sprite("cast_brooch",H+(N*.363+U*.241)*sz,R,U,sz,sz,0,.525,.3375);
}
// White jaw with a pair of silver whiskers, moving with the breath.
void snowyChin(V H,V A,V B,V N,F s,F breath){
 auto loc=[&](F q,F v){
   F az=sin(q);
   F edge=.067f+.154f*sq(sinf(2.22f*az))-.27f*sq(sq(az));
   F b=edge+(1.571f-edge)*v;
   V D=N*cosf(q)+A*sinf(q);
   F lock=sm(.0f,.61f,v);
   V n=D*cosf(b)-B*sinf(b);
   V pos=H+(n*(.332f+.003f*lock+.002f*sinf(v*piA))-B*(v*(.018f+.043f*breath)))*s;
   return Vertex{pos,n,0xa1fffcf6u,2,0,0};
 };
 for(int j=0;j<72;j++){
   F l=2*piA*j/72,r=2*piA*(j+1)/72;
   for(int i=0;i<16;i++){
     F a=i/16.f,b=(i+1)/16.f;
     auto p=loc(l,a),q=loc(r,a),u=loc(r,b),v=loc(l,b);
     for(auto x:{p,q,u,u,v,p})verts.push_back(x);

   }
 }
 Expression lip(H-B*(.008f*breath),A,B,N,s,.353);
 lip.offsetX=.001;F h=9.f+21.f*breath,w=13.f+6.f*breath;
 F y=61.f+6.f*breath;
 int base=verts.size();
 lip.mark(0,y,w+3.7,h+4.1,.98,1.05,-.074,0x261925,.007);
 lip.mark(.3,y,w,h,1.03,1.1,.02,0x522539,.012);
 lip.mark(0,y+.51*h,w*.85,h*.34,-.14*h,.13,.26,0xd37571,.016);
 // Two tapered strokes over the lip. The ends trail each snore.
 for(int sign:{-1,1}){
   F x=sign*31.f, slope=sign*(5.6f+2.3f*breath);
   lip.mark(x,23,34.5f,11.4f,-4.5f,slope,-.1f,0x382d36,.008);
   lip.mark(x,23,30.5f,8.1f,-4.5f,slope,-.1f,0x918b88,.012);
   lip.mark(x-sign*5,21,20.3f,1.62f,-2.8f,.75f*slope,.4f,0xe5d7be,.016);
 }
 // Carry the lip contour, lining and tongue on the actual moving surface.
 for(int j=base;j<int(verts.size());++j){
   auto &m=verts[j];
   F q=m.u*3.18f;
   F l=(m.v*2.85f-.067f-.154f*sq(sinf(2.22f*sinf(q))))/(1.504f-.154f*sq(sinf(2.22f*sinf(q))));
   auto bead=loc(q,l);
   F gap=(m.color==0xbc261925u||m.color==0xbc382d36u)?.0035f:((m.color==0xbc522539u||m.color==0xbc918b88u)?.0075f:.0115f);
   m.p=bead.p+bead.n*s*gap;m.n=bead.n;
 }
}
// The breathing cycle loads the shoulders, then catches and releases.
// Successive impulses travel down from the neck to the cuff and ankle.
F nodOff(F t){
 return move(t,18.961,19.331)-.21f*move(t,19.331,19.535)+.126f*move(t,19.533,19.764);
}
void keeper(F t){
 F nod=nodOff(t),wake=hit(18.37,18.93,19.329);
 F snore=hit(18.21,18.645,19.08)+hit(19.42,19.855,20.29);
 F air=.19f+.745f*snore-.114f*hit(19.17,19.32,19.58)+.197f*hit(20.364,20.848,21.48);
 F chest=.23f+.642f*(hit(18.223,18.762,19.184)+hit(19.446,19.962,20.54))+.124f*hit(20.53,21.,21.51);
 F drag=nodOff(t-.074);
 F turn=.061f+.081f*nod;
 V right=alongDeck(turn),front=faceDeck(turn);
 V pelvis={-.046,-.193,.655};
 V collar=pelvis+V{-.026f+.136f*drag,-.002f-.121f*drag,.648f+.067f*chest-.082f*drag};
 V top=norm(collar-pelvis);
 V side=norm(cr(top,front));
 V ahead=norm(cr(top,side))*(-1);
 // Map the keeper's own double-breasted button panel onto a rounded coat.
 int at=verts.size();
 tailored("kit",pelvis+ahead*.115,collar+ahead*.115,side,ahead,1.105f,0,-turn);
 for(int i=at;i<int(verts.size());i++){
   auto &v=verts[i];
   v.kind=100+tex.at("cast_pipbody");
   v.u=.5f+.207f*sinf(2*piA*(v.u-.5f));v.v=.075f+v.v*.8f;
 }
 for(int sign:{-1,1}){
   F s=sign;
   V thigh=pelvis+X*(s*.126)+V{.005,-.139,.024};
   V knee=sign<0?V{-.377,-.694,.657}:V{.275,-.692,.673};
   V heel=sign<0?V{-.496,-.992,.022}:V{.183,-.807,.022};
   V toe=heel+(sign<0?V{-.117,-.056,.003}:V{.116,-.073,.003});
   if(sign<0)toe.z+=.045*hit(19.345,19.511,19.706);
   penJoint(thigh,knee,heel,.021,ink,X*s,.37,s);
   line(heel,toe,.021,ink);orb(heel,.021,ink);orb(toe,.021,ink);
   V root=lerp(pelvis,collar,.782)+side*(.136*s);
   V elbow={s*.569f,-.14f,.893};
   V cuff={s*.593f,-.481f,.887};
   V hand=cuff+V{s*(.031f-.026f*nodOff(t-.162f)),-.163f,-.187f+.036f*hit(19.28,19.431,19.66)};
   penJoint(root,elbow,cuff,.021,ink,Z,.34,s);
   penJoint(cuff,cuff-Y*.105-Z*.04,hand,.02,ink,-Y,.26,.46f*s);
   orb(cuff,.02,ink);orb(hand,.039,ink);
 }
 F roll=.212f-.61f*nod+.049f*wake+.049f*chest;
 F tilt=.257f-.446f*nod+.188f*chest-.103f*move(t,20.065,20.739);
 F yaw=-.119f+.389f*nod-.027f*chest;
 V A=alongDeck(yaw),N=faceDeck(yaw);
 V B=Z*cosf(tilt)-N*sinf(tilt);
 N=N*cosf(tilt)+Z*sinf(tilt);
 V R=A*cosf(roll)+B*sinf(roll),U=B*cosf(roll)-A*sinf(roll);
 V H=collar+V{-.063f+.167f*nod+.028f*move(t,20.22,20.802),-.094f-.167f*nod,.307f-.082f*nod+.012f*chest};
 F s=1.089f;
 porcelain(H,.332f*s,0xfffcf6,32,R,U,N);
 snowyChin(H,R,U,N,s,air);
 Expression e(H,R,U,N,s,.332);
 e.offsetX=0;
 for(int sign:{-1,1}){
   F x=sign*39.f;
   e.mark(x,-12.f,24.f,4.55,8.9,sign*(-2.8f+.87f*air),-.16f);
   e.mark(x,-39.f-air*5,21.7,5.64,-5.7,sign*4.7,.41f);
 }
 F lag=.128f*(nodOff(t-.096)-nod)+.008f*sin(t*12);
 harbourCap(H,R*cosf(lag)+U*sinf(lag),U*cosf(lag)-R*sinf(lag),N,s,.12f*(nodOff(t-.155)-nod));
}

void sleepCabin(F t){
 // A warm pool of lamp light under the same blue sky.
 skybox();
 const Mat pine{0xa55335,5},tar{0x542836,5},felt{0xad3938,30};
 // Reclaimed larch. Avoid stepped seams pointing to the keeper's head.
 for(int j=0;j<21;j++){
   box({-5+j*.497f,0,-.1},{.497,12,.2},{0xab6743,65});
 }
 for(int j=0;j<14;j++){
   V c={0,1.982f,j*.313f+.16f};
   box(c,{10,.142,.314},{j<3?0x22585c:(j%3?0xbe7244:0xdd884c),60});
 }
 box({0,.35,4.203},{12,14,.19},{0x60394a,61});
 for(int i=-3;i<=3;i++){
   V b={i*1.276f,0,4.086};
   box(b,{.133,8,.138},tar);box(b-Z*.065,{.159,8,.026},pine);
 }
 box({0,1.793,4.03},{12,.265,.177},tar);
 box({0,1.824,3.905},{12,.211,.071},pine);
 for(int i:{-1,1})box({i*2.83f,1.86f,2},{.243,.311,5},tar);
 box({0,1.828,.948},{10,.21,.116},tar);
 box({0,1.807,.988},{10,.191,.032},pine);
 box({0,1.831,.096},{10,.2,.189},tar);
 box({0,1.813,.193},{10,.194,.037},pine);
 V window={1.046,1.75,2.189};
 cyl(window+Y*.06,window-Y*.12,1.08,1.09,tar);
 cyl(window-Y*.12,window-Y*.14,1.f,1.f,{0x194589,42});
 loop(window-Y*.149,X*1.055,Z*1.055,.081,brass);
 loop(window-Y*.217,X*1.104,Z*1.104,.015,tar);
 loop(window-Y*.217,X*.985,Z*.985,.017,tar);
 for(int i=0;i<12;i++){
  F a=2*piA*i/12;orb(window-Y*.235+X*(1.045*cos(a))+Z*(1.045*sin(a)),.032,tar);
 }
 line(window-X-Y*.19,window+X-Y*.19,.042,tar);line(window+Z-Y*.19,window-Z-Y*.19,.042,tar);
 // Four different levels: boxed logbooks, nautical almanacs, tied tide
 // tables and a carved schooner. Spines sit at different depths.
 V shelf={-1.408,1.39,.392};
 const Mat goldLeaf={0xf3bf76,63},leather={0x593235,62};
 for(int sign:{-1,1}){
   V s=shelf+X*(.744*sign);
   box(s+Z*.936,{.105,.575,2.643},leather);
   box(s+Z*.933-Y*.288,{.048,.026,2.514},pine);
 }
 box(shelf+Y*.274+Z*1.047,{1.413,.072,2.36},{0x371c2c,62});
 for(int j=0;j<4;j++){
   V p=shelf+Z*(.7*j);
   box(p,{1.597,.595,.104},pine);box(p-Y*.301-Z*.026,{1.604,.041,.061},leather);
   line(p-Y*.309+Z*.031-X*.765,p-Y*.312+Z*.028+X*.77,.0085,{0xe7975d,63});
   if(j==3)continue;
   const int palette[]={0x284450,0x96362d,0xb37c38,0x54695a,0x653449,0x344a62,0xc86438};
   auto volume=[&](F x,F h,F w,F angle,int b){
     V up=Z*cosf(angle)+X*sinf(angle),right=X*cosf(angle)-Z*sinf(angle);
     V root=p+X*x+Y*(.015+.082*rnd())+Z*(.054+.5*w*fabs(sinf(angle)));
     V center=root+up*(.5*h);
     Mat m={palette[b%7],63};
     box(center,{w-.003f,.397,h-.014f},{0xa88565,63},right,Y,up);
     for(int side:{-1,1})box(center+right*((w*.5-.006)*side),{.012,.421,h},m,right,Y,up);
     V face=root-Y*.211;
     box(face+up*(.5*h),{w,.061,h},m,right,Y,up,.009);
     for(int i=0;i<3;i++){
       F where=(i==0?.09:i==1?.799:.884);
       if(i==1&&b%3==1)continue;
       box(face+up*(where*h)-Y*.031,{w-.004f,.008,i?.01f:.021f},goldLeaf,right,Y,up);
     }
     if(b%3==1){
       box(face+up*(.571*h)-Y*.032,{.77f*w,.006,.168f*h},goldLeaf,right,Y,up);
       for(int i=0;i<2;i++)box(face+up*((.545+.046*i)*h)-Y*.036,{.489f*w,.006,.006},leather,right,Y,up);
     }
   };
   if(j==1){
      for(int i=0;i<3;i++){
        V z=p+V{.36f-.028f*i,-.004f+.046f*i,.119f+.132f*i};
        box(z,{.551,.441,.127},{palette[1+i],63});
        box(z-Y*.227,{.211,.014,.052},goldLeaf);
      }
      for(int i=0;i<4;i++)volume(-.593+i*.158,.441+.096*rnd(),.154,0,i+1);
   }else{
     if(j==2){
       volume(-.6,.517,.161,0,6);volume(-.44,.459,.149,0,2);
       volume(-.27,.56,.184,0,5);volume(-.105,.486,.129,0,1);
       volume(.024,.374,.119,0,4);
       volume(.197,.524,.166,-.102,3);
       volume(.577,.483,.155,-.446,1);
     }else for(int i=0;i<7;i++)volume(-.581+i*.19,.356+.186*rnd(),.176,0,i);
   }
 }
 V keel=shelf+V{.323,-.098,2.159};
 box(keel+Z*.031,{.63,.174,.062},leather);
 for(int i:{-1,1})box(keel+Z*.075+X*(.173*i),{.044,.105,.042},goldLeaf);
 V prow=keel+X*.376+Z*.214,stern=keel-X*.343+Z*.248;
 V mast=keel+Z*.802-X*.059,foot=keel-X*.059+Z*.213;
 for(int i=0;i<12;i++){
   F x=F(i)/12,t=F(i+1)/12;
   auto hull=[&](F u){return lerp(stern,prow,u)-Z*(.142*sin(u*piA));};
   quad(hull(x),hull(t),lerp(stern,prow,t),lerp(stern,prow,x),{0xa33924,63});
   line(hull(x),hull(t),.01,leather);
 }
 line(stern,prow,.016,goldLeaf);
 line(mast,foot,.014,leather);
 line(mast,prow,.005,leather);line(mast,stern,.004,leather);
 for(int i:{-1,1}){
   V p=foot+X*(i*.018)+Z*.074,peak=mast-Z*(i<0?.071:.143)+X*(i*.018);
   V tip=p+X*(i<0?-.26:.317)+Z*(i<0?.027:-.018);
   for(int j=0;j<9;j++){
     auto edge=[&](F u){return lerp(peak,tip,u)-V{F(i*.038),.051,0}*sin(piA*u);};
     V a=edge(j/9.f),b=edge((j+1)/9.f);
     tri(p,a,b,{i<0?0xfcd591:0xffeac6,63});
     line(a,b,.005,leather);
   }
   line(p,tip,.006,leather);
 }
 tri(mast,mast-Z*.085,mast-X*.188-Z*.028,{0xcc462f,63});
 // A brass cleat and two dogs securing the porthole to its frame.
 for(int i:{-1,1}){
   V pin=window+X*(1.052*i)-Y*.257;
   box(pin,{.154,.116,.159},tar);
   cyl(pin-Y*.054,pin-Y*.12,.051,.041,brass);
   line(pin-Z*.102-Y*.108,pin+Z*.108-Y*.108,.021,brass);
 }
 // Padded corners close the space where three rolled seams meet.
 auto pad=[&](V center,V size,F r){
   box(center,size,felt,X,Y,Z,r);
   for(int i:{-1,1})for(int j:{-1,1})for(int k:{-1,1})
      orb(center+(size*.5f-W*r)*V{F(i),F(j),F(k)},r,felt);
 };
 const Mat welt{0x822f2a,5};
 for(int side:{1,-1}){
   F x=F(side)*.609;
   pad({x,0,.599},{.222,1.03,.54},.09);
   for(F y:{-.347f,.348f})line({.54f*side,y,.43},{.59f*side,y,0},.071,tar);
   loop({x,-.51,.652},X*.084,Z*.169,.009,welt,26);
 }
 pad({0,.4,1.107},{1.434,.395,1.585},.153);
 pad({0,0,.431},{1.379,1.04,.33},.105);
 line({-.53,-.519,.454},{.53,-.519,.454},.009,welt);
 for(int side:{-1,1}){
   line({side*.57f,.202,1.73},{side*.57f,.202,.896},.0085,welt);
   for(int j=0;j<3;j++)orb({side*.451f,.201f,1.617f-.267f*j},.026,welt);
 }
 V lamp={-1.214,-.17,.61};
 cyl(lamp-Z*.609,lamp,.274,.094,tar);cyl(lamp,lamp+Z*.062,.461,.461,pine);
 line(lamp,lamp+Z*.64,.036,brass);cyl(lamp+Z*.56,lamp+Z*.93,.319,.172,warm);
 loop(lamp+Z*.55,.32*X,.32*Y,.025,brass);
 loop(lamp+Z*.92,.175*X,.175*Y,.015,tar);
 for(int j=0;j<14;j++){
  F a=j*piA*2/14;
  V L=X*cosf(a)+Y*sinf(a);
  line(lamp+Z*.565+L*.323,lamp+Z*.92+L*.175,.006,{0xffcc84,2});
 }
 cyl(lamp+Z*.078,lamp+Z*.114,.171,.118,brass);
 ball(lamp+Z*.247,{.095,.095,.169},brass);
 loop(lamp+Z*.04,X*.463,Y*.463,.022,tar);
 for(int j=0;j<2;j++)orb(lamp+Z*(.474+.043*j),.054,tar);
 // A small, battered side table. The china sits on its own coaster.
 V table={1.253,-.575,.611};
 for(int j=0;j<3;j++){
    V d=radial(j*piA*2/3+.444f);
    V a=table+d*.288f,b=table-Z*.611f+d*.376f;
    cyl(b,a,.028,.054,tar,10);
    cyl(lerp(b,a,.12),lerp(b,a,.165),.041,.041,brass,10);
    cyl(lerp(b,a,.736),lerp(b,a,.834),.061,.048,pine,12);
    line(lerp(a,b,.593),table-Z*.362,.019,tar);
 }
 cyl(table-Z*.061,table,.399,.438,tar);cyl(table,table+Z*.07,.514,.526,pine);
 loop(table+Z*.029,X*.527,Y*.527,.012,tar);
 loop(table+Z*.062,X*.515,Y*.515,.008,{0xe59a50,63});
 cyl(table+Z*.071,table+Z*.089,.204,.201,{0x663429,62});
 cyl(table+Z*.09,table+Z*.103,.119,.116,brass);
 cyl(table+Z*.103,table+Z*.417,.129,.163,{0xffedd3,64});
 cyl(table+Z*.418,table+Z*.42,.147,.147,tar);
 loop(table+Z*.418,X*.159,Y*.159,.011,{0x304864,63},40);
 loop(table+Z*.26+X*.169,X*.098,Z*.114,.027,{0xffedd3,64});
 // Wisps over the forgotten mug echo the sleeping pose.
 for(int i=0;i<2;i++){
    F age=fmodf((t-17.8)*.754+i*.53,1.f);
    for(int j=1;j<=8;j++){
      auto curl=[&](F r){return table+Z*(.428+age*.273+.189*r)+X*(.044*sinf(4.69*r+age*5.13)+.092*age-.041);};
      F r=j*.125f;
      line(curl(r-.125),curl(r),.009*sinf(piA*age)*(.51+.51*sinf(piA*r)),{0xfaddab,2});
    }
 }
 keeper(t);
}
void beam(F t){
 V boat={.346f+.177f*sin(t*1.62f),-19.f,1.568f+.073f*sin(3.7f*t)};
 V foot=mate(boat)+X*(.463*ramp(.47,1.133))-Y*(.152*ramp(.542,1.159));
 if(t<3.01){
  // Track the head turn, settle on the beacon before it first sweeps past.
  F swing=.824*move(t,.536,1.511)+.176*move(t,1.49,2.51);
  F pull=.763*move(t,.494,1.473)+.197*swing+.04*linear(.24,2.964);
  V a=lerp(foot+Z*1.39+X*(.797f*(1-move(t,.353,1.264))),boat+V{.586,0,1.79},pull);
  a=a-Z*(.347*hit(.45,1.034,1.936))+X*(.11*swing+.122*hit(.43,.812,1.251));
  a+=Z*(.163*hit(1.181,1.818,2.306));
  F aboard=1.f-move(t,.214,1.402);
  F sweep=move(t,.204,1.468);
  a=lerp(a,foot+V{.14f,-1.154f,2.593f},aboard);
  a=a-Z*(.21*hit(.6,1.05,1.64));
  // Start at the working side of the wheel. Follow the hand until
  // the skipper looks up, then clear the mast with the original crane.
  F free=move(t,.296,1.264);
  F glance=move(t,-.24,.704);
  V framing=foot+V{-.08f,-.353f-.132f*glance,1.463f+.081f*glance};
  a=lerp(framing,a,free);
  F az=.872-.348*pull-.398*swing-.067*move(t,1.181,1.831)-2.136*(1-sweep);
  F up=.239-.094*aboard-.369*pull+.142*hit(.46,1.345,2.4)+.54*hit(.313,.71,1.19);
  cutcam(a,grow(2.855+.33*glance,grow(4.96,8.38,pull)-.296*aboard,free),
    az-.125*(1-move(t,.175,.719)),up-.121*(1-move(t,.216,.724)),
    grow(1.455+.288*glance,grow(3.54,5.629,pull)+.731*aboard,free),
    .0026-.001*aboard,.05,.022*sin(t*3.52)-.032*aboard,18);
 }else if(t<4.38){
  F blink=hit(3.34,3.42,3.57)+hit(3.72,3.81,3.94);
  F step=.501*move(t,3.02,3.425)+.499*move(t,3.633,3.79)-.22*move(t,3.898,4.337);
  cutcam(foot+Z*(1.735-.083*blink+.043*step),2.38-.472*step,-2.923-.142*linear(3,4.38),.048,1.786-.495*step-.023*blink,.009,.085,-.017*sin(3*t),8);
 }else if(t<5.43){
  F run=move(t,4.36,5.47);
  cutcam(Z*(3.38+6.50*run),grow(7.36,4.28,run),-.649+.628*run,-.178+.225*run,grow(4.47,2.52,run),.006,.027,.083*sin(piA*run),12);
 }else if(t<6.86){
  F dolly=move(t,5.48,6.99);
  cutcam(bulb,2.56-1.26*dolly,-.215+.414*dolly,.686+.68*dolly,1.982-.552*dolly,.003,.03,0,4);
 }else if(t<8.56){
  F open=move(t,6.91,8.58);
  cutcam(bulb,3.55+2.75*open,-.19+1.56*open,1.42-.275*open,2.219+2.54*open,.002,.06,0,6);
 }else if(t<11.03){
  F fly=move(t,8.45,10.96);
  cutcam(lerp(Z*9.659,{0,-4.87,4.189},fly),grow(7.69,36.36,fly),1.185-1.607*fly,.424+.609*fly,grow(4.67,26.93,fly),.003,.07,.089*sin(piA*fly),33);
 }else if(t<12.693){
  // Use the top of the wave as a focus cue. Keep the ship's port
  // rail as the shared edge between the aerial and the waterline.
  F glide=move(t,10.969,12.163), lift=move(t,11.328,12.18);
  F land=move(t,11.632,12.683);
  V b=boat+V{-2.837f+2.267f*glide,2.284f+.208f*glide,-1.31f};
  b.z=.176f+.055f*sin(5.4f*t)+.38f*glide;
  V a=lerp(b,foot+Z*.884,lift);
  V lo=boat+V{-5.277f+3.639f*glide,5.193f+.586f*glide,-.393f};
  V cam=lerp(lo,foot+V{.232,7.657,3.378},lift);
  F field=1.654+1.963*move(t,11.216,11.845)+.5*land;
  lens(a,cam,field,.0027-.0015*lift,.085,-.043*(1-lift)+.051*sin(piA*lift),0,18);
 }else if(t<13.99){
  F closer=.77*move(t,12.773,13.473)+.23*linear(12.69,13.99);
  cutcam(foot+Z*(.884+.671*closer),8.058-4.161*closer,-3.17+.61*closer,.315-.226*closer,4.117-1.884*closer,.0012+.0028*closer,.073,-.011*closer,10);
 }else if(t<16.13){
  F drift=move(t,14,16.17);
  // The observer's eyes ride above the bulwark throughout both flashes.
  // Do not start at water height and pass through the bow.
  F settle=move(t,14.045,14.862);
  F tilt=-.208f+.039f*settle+.052f*drift+.0039f*sinf(3.7f*t);
  cutcam(Z*(7.07f+.117f*(1-settle)),18.48-.81*drift,.012+.044*drift,tilt,9.51-1.41*drift,.005,.056,.016*sin(t*3),19);
 }else if(t<17.817){
  F run=move(t,16.37,17.388), rush=move(t,17.151,17.912);
  V focus=lerp(lerp(foot+Z*1.17,{-1,-3.1,4.04},run),bulb,rush);
  cutcam(focus,grow(grow(6.43,26.98,run),3.75,rush),.147-.727*run+.35*rush,.153+.401*run-.538*rush,grow(grow(5.344,21.7,run),2.64,rush),.003,.06,-.028*sin(t*3),30);
 }else{
  // A match on the beacon and moon, then let the sleeper fill the frame.
  F back=move(t,17.826,18.545),push=.92*move(t,18.997,19.784)+.08*linear(18.69,20.9);
  V wide=lerp({1.457,1.59,2.61},{-.021,-.189,1.438},back);
  F nod=nodOff(t-.081);
  V chin={-.006f+.031f*nod,-.532f,1.594f-.201f*nod};
  cutcam(lerp(wide,chin,push),grow(grow(2.55,5.226,back),2.336,push),-.454f+.1*back+.575*push,-.038+.231*back-.094*push,grow(grow(.765,3.45,back),1.382,push),.009,.12,.007*sin(t*4)-.021*hit(19.129,19.421,19.898),8);
  // A small, warm, raking key on the open side of the room.
  V lampDir=norm(V{-.73,-.54,.718}),perp=norm(cr(lampDir,Z));
  cam.light=vec(lampDir,0);cam.lr=vec(perp*.209f,0);
  cam.lu=vec(cr(perp,lampDir)*.209f,0);cam.ctl.w=.0057f;
  sleepCabin(t);return;
 }
 ocean(t); lighthouse(t);skiff(boat,t);
}
