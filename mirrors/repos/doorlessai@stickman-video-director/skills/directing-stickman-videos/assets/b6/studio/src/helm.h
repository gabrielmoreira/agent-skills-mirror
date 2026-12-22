// A port-side grip, evaluated in deck space before the hull transform.
// One angle drives the handles, trunnels and the sailor's fingers.
F turnWheel(F t){
 return -.145f+.319f*sm(-.15f,.29f,t)-.078f*sm(.27f,.68f,t)
        +.026f*sinf(2.1f*t+.27f);
}
V steeringHub(V foot){return foot+V{-.165f,-1.035f,.899f};}
V steeringDirection(F t,int j){
 F phase=turnWheel(t)+(j+.5f)*piA*.25f;
 return Y*cosf(phase)+Z*sinf(phase);
}
V holdWheel(V foot,F t){return steeringHub(foot)+steeringDirection(t,1)*.597f-X*.058f;}
void steering(V foot,F t){
 Mat oak={0x9c4422,5},cedar={0xd47c34,5},rim={0x562234,5},cap={0xffc557,3},dark={0x263149,4};
 V h=steeringHub(foot),p=h-X*.148f-Z*.883f;
 box(p+Z*.037,{.346,.277,.079},dark);
 cyl(p+Z*.054,p+Z*.89,.108,.074,oak,12);
 for(F z:{.072f,.137f,.763f,.836f})cyl(p+Z*z,p+Z*(z+.03),.119-.032*z,.119-.032*z,cap,12);
 cyl(h-X*.067,h-X*.216,.116,.105,rim,20);
 cyl(h-X*.077,h+X*.077,.099,.099,cap,16);
 cyl(h-X*.094,h+X*.094,.069,.069,dark,8);
 cyl(h-X*.108,h+X*.108,.037,.037,cap,8);
 for(int j=0;j<8;j++){
  V a=steeringDirection(t,j),b=steeringDirection(t,j+2);
  line(h+a*.075,h+a*.554,.023,cedar);
  cyl(h+a*.205,h+a*.318,.036,.019,oak,9);
  line(h+a*.154,h+a*.185,.031,cap);
  line(h+a*.514,h+a*.57,.031,cap);
  line(h+a*.572,h+a*.632,.025,oak);orb(h+a*.631,.029,cedar);
  for(int m:{-1,1})orb(h+X*(m*.042)+a*.51,.016,cap);
 }
 loop(h,Y*.509,Z*.509,.047,rim,48);
 for(int j:{-1,1}){
   loop(h+X*(j*.021),Y*.51,Z*.51,.029,cedar,48);
   loop(h+X*(j*.036),Y*.489,Z*.489,.008,cap,48);
 }
}
// Pin all four lines and the lower shrouds to the actual curved rail.
static F breadth(F x);
static F sheer(F x);
static V pin(V q,F x,F side){return q+V{x,side*breadth(x),sheer(x)};}
void rig(V pole,V q,F t){
 const Mat spar={0x91442d,5},bronze={0xcb803c,3},cord={0x402637,2};
 line(pole+Z*1.32,pole+Z*8.995,.151,spar);
 for(F z:{1.91f,2.682f,3.28f,4.685f,5.024f,6.223f,7.413f,8.392f})line(pole+Z*z,pole+Z*(z+.095),.163,cord);
 orb(pole+Z*8.995,.12,bronze);
 // Two cheek blocks carry the square yard and its lift.
 for(int side:{-1,1}){
    V at=pole-X*.118+Y*(side*.153)+Z*5.525;
    box(at,{.168,.117,.387},spar);
    box(at+Z*.144,{.181,.13,.081},bronze);
    orb(at-X*.088,.037,cord);
    line(at-Z*.154,pole+Z*5.126,.043,spar);
 }
 for(int i:{-1,1}){
   V a=pole+Z*(8.42+.048*i),b=pin(q,5.71f,i);
   line(a,b,.011,cord);
   for(int j=0;j<4;j++)line(lerp(b,a,.041+.009*j),lerp(b,a,.045+.009*j),.024,bronze);
 }
 // Two square sails are bent on paired yards. A gust arrives at the
 // topsail first. Every stitch, reef, and lift follows the same sailcloth.
 for(int tier=0;tier<2;tier++){
    F y0=tier?5.716f:3.785f, width=tier?2.81f:1.913f;
    F waist=tier?2.851f:1.59f;
    F phase=t*2.18f+.436f*tier;
    auto canvas=[&](F f,F v){
       F p=2*f-1;
       F y=p*width*(1-.099*v);
       F bulge=(.294f+.129f*sinf(phase-2.319f*p))*sinf(piA*v);
       F billow=.089f*sinf(4.3f*t+1.76f*v-4.12f*p)*sinf(piA*v)*p;
       F x=.196f+.143f*y+.149f*abs(y)+bulge+billow;
       F fall=(tier?.121f:.087f)*y+.042f*y*v+.07f*(1-p*p)*(v-1);
       F fold=.031f*sinf(f*15.71f-.72f*v+phase)*sinf(piA*v);
       return pole+V{x+fold,y+billow,y0+v*waist-fall};
    };
    const int n=tier?32:24;
    for(int i=0;i<n;i++){
      F a=F(i)/n,b=F(i+1)/n;
      Mat cotton={(i/4)%2==0?0xffefca:0xd92d30,47};
      for(int j=0;j<10;j++){
         F c=j*.1f,d=c+.1f;
         quad(canvas(a,c),canvas(b,c),canvas(b,d),canvas(a,d),cotton);
         F U[]={a,b,b,a,b,a},Vv[]={c,c,d,c,d,d};
         for(int m=0;m<6;m++){
            auto &pt=verts[verts.size()-6+m];
            pt.u=U[m];pt.v=Vv[m];
         }
         if(i==0||i==n-1)line(canvas(i==0?a:b,c),canvas(i==0?a:b,d),.012,cord);
      }
    }
    // Loose buntlines drape from the yard. Sample the cloth at every knot
    // so it cannot pull through a swelling panel during a gust.
    for(int side:{-1,1}){
       for(int s=0;s<2;s++){
          auto loop=[&](F a){
             F curve=4.f*a*(1.f-a),u=.5f+side*(.485f-(.215f+.213f*s)*a);
             F h=1.f-(.135f+.096f*s+.012f*sinf(phase))*curve-.026f*a;
             return canvas(u,h)-X*(.028f+.052f*curve);
          };
          for(int i=0;i<16;++i)line(loop(i/16.f),loop((i+1)/16.f),s?.010f:.008f,cord);
       }
    }
    for(int h=0;h<=1;h++){
      V centre=canvas(.5f,h);
      line(centre,pole+Z*(centre.z-pole.z),.08,bronze);
      for(int side:{-1,1}){
        V outer=canvas(.5f+side*.5f,h),dir=norm(outer-centre);
        V end=outer+dir*.23f;
        line(centre,end,.055f,spar);line(centre-X*.042,end-X*.042,.023,bronze);
        for(int j=1;j<5;j++){
           V hitch=lerp(centre,outer,.199f*j);
           line(hitch-dir*.023,hitch+dir*.021,.064,cord);
        }
        for(int j=0;j<3;j++)line(end-dir*(.162+.038*j),end-dir*(.137+.038*j),.061,cord);
        V point=lerp(centre,outer,.89);
        bow(centre,(centre+point)*.5f-Z*(.429+.084*sin(phase+.4*h))-X*.124,point,.009,cord,18);
        if(h==1)line(pole-X*.124+Z*(tier?8.934f:6.48f),outer,.01,cord);
        else if(!tier){
           V base=pin(q,5.92f,side);
           bow(outer,lerp(outer,base,.5)-Z*.126,base,.01,cord,14);
        }
      }
    }
 }
 line(pole-X*.122+Y*.012+Z*1.656,pole-X*.122+Y*.012+Z*8.426,.013,{0xffc679,5});
}
