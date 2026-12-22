V operator*(F f,V p){return p*f;}
// Long shot, two-plane cast and jointed limbs. World units in metres.
V horizon(){return norm(V{screenR.x,screenR.y,0});}
void pebbleFoot(V q,F sz){cyl(q,q+Z*.001,.064*sz,.064*sz,{0x76492d,2},9);}
#include "actors.h"
void card(string s,V pos,F h,F flip=1){sprite("cast_"+s,pos,horizon()*flip,Z,h,h,0,.5,1);}
void skybox(){
 V p=eye;
 for(int j=0;j<3;j++){
  V u=j==0?X:j==1?Y:Z,v=j==0?Y:j==1?Z:X,w=cr(u,v);
  for(int i:{-1,1}) box(p+w*(100*i),{203,203,.04},{0x79aff0,98},u,v,w);
 }
}
V v3(F x,F y,F z){return {x,y,z};}
void pebble(V c,V r,Mat m,int N=10,int K=5,F jitter=.15){
 vector<V> last(N+1);
 for(int i=0;i<=K;i++){
  F t=piA*i/K;V prev={};
  for(int j=0;j<=N;j++){
   F b=2*piA*j/N;
   F b2=b+.13f*sinf(5*t);
   V pt=V{cosf(b2)*sinf(t),sinf(b2)*sinf(t),cosf(t)};
   pt=c+pt*r*(1+jitter*(.43f*sinf(4*b+13*t)+.4f*cosf(3*b+7*t)));
   if(i&&j){tri(last[j-1],last[j],pt,m);tri(last[j-1],pt,prev,m);}
   if(j)last[j-1]=prev;
   prev=pt;
  }last[N]=prev;
 }
}
void cottage(V p,F size,int roof){
 Mat timber{0x84422b,5}, tile{roof,30};
 auto at=[&](F x,F y,F z){return p+V{x,y,z}*size;};
 box(at(0,0,1),V{3.2,3,2}*size,{0xffdea1,30});
 for(int j:{-1,1}){
  quad(at(-1.59,1.5*j,1.97),at(1.59,1.5*j,1.97),at(0,1.5*j,3.4),at(-.04,1.5*j,3.4),{0xffebbe,30});
  box(at(.918*j,0,2.65),V{2.39f,3.6f,.17f}*size,tile,norm(V{1,0,-.83f*j}),Y,norm(V{.83f*j,0,1}));
  for(int k=0;k<7;k++)line(at(.276*j*k,-1.84,3.54-.226*k),at(.276*j*k,1.84,3.54-.226*k),.035*size,timber);
  // Barge boards with separate, uneven strips of ridge tile.
  line(at(0,-1.823,3.519),at(j*1.855,-1.823,1.998),.082*size,timber);
  for(F x:{.41f,1.488f})box(at(x*j,-1.527,1.026),V{.102,.098,2.062}*size,timber);
  line(at(0,-1.544,2.077),at(1.63*j,-1.544,2.077),.079*size,timber);
  line(at(.86*j,-1.544,2.08),at(0,-1.544,3.32),.061*size,timber);
  for(int i:{-1,1}){
    box(at(j+i*.371,-1.582,1.211),V{.163,.084,.749}*size,{0x3e7871,2});
    box(at(j+i*.142,-1.56,1.348),V{.204,.016,.212}*size,{0x89bdd0,2});
  }
  box(at(j,-1.614,.763),V{.834,.248,.174}*size,timber);
  for(int i=0;i<7;i++)orb(at(j+i*.107-.32,-1.63,.884+.037*sinf(i*12.98)),.086*size,{i%2?0xc94d38:0x67853e,2});
  box(at(j, -1.505,1.2),V{.53,.09,.725}*size,{0x365b69,2});
  line(at(j,-1.57,.84),at(j,-1.57,1.57),.028*size,timber);
  line(at(j-.28,-1.57,1.2),at(j+.28,-1.57,1.2),.028*size,timber);
 }
 box(at(0,-1.51,.75),V{.665,.08,1.47}*size,timber);box(at(-.89,.45,2.92),V{.48,.61,1.54}*size,timber);
}
#include "meadow.h"
#include "trellis.h"
#include "potting.h"
#include "orchard.h"
void field(){
 skybox();seed=1058;
 // Keep a clean horizon behind the gardener. Below the crest, the lane drops into a cultivated valley.
 box({0,-28,-.28},{147,66,.546},{0x63ac3b,32});
 box({0,.06,-.105},{61,4.23,.21},{0xb78943,31});
 auto level=[](F x,F y){
  const F q=y-5;
  return -.007f-3.15f*sm(0,12,q)+sm(6,48,q)*(4.39f+.684f*sinf(x*.078+q*.135)+.903f*sinf(x*.097-q*.092)+.231f*sinf(q*.203f))
      +sm(20,50,q)*(.031f*q-.97f)
      +sm(21,58,q)*(3.438f+1.426f*sinf(.113f*x+.048f*q)-1.136f*cosf(.068f*x-.132f*q)+.511f*sinf(.243f*x+.052f*q))
      +sm(30,54,q)*(.37f*sinf(.66f*x+.41f*q)+.166f*sinf(1.19f*x-.371f*q));
 };
 auto hill=[&](F x,F y){return V{x,y,level(x,y)};};
 for(int y=5;y<82;y++)for(int x=-88;x<88;x++){
  quad(hill(x,y),hill(x+1,y),hill(x+1,y+1),hill(x,y+1),{0x68ad42,40});
 }
 for(int j=0;j<25;j++){
   F x=-74+6.14*j,y=72+7*rnd();
   pebble({x,y,-3.4},{9+7*rnd(),14,4.522f+2.773f*rnd()},{0x4ba48a,35},16,7,.18);
 }
 // Draw the ridge along a continuous crest, with individual saddles and
 // shoulders. Each row descends towards the viewer along the same spur.
 const F skyline[][2]={
  {-93,8},{-82,9},{-73,7},{-66,8},{-62,7.6},{-57,8.1},{-54,7.7},
  {-49,6.4},{-43,7.4},{-40,7.3},{-36,6.2},{-32,7.1},{-27,6.9},
  {-25,7.8},{-23,9.7},{-21.4,10.3},{-20,10.1},{-18.95,10.97},
  {-18,10.67},{-16.71,9.49},{-13.83,11.15},{-11,11.94},{-9.35,12.33},
  {-8,11.4},{-6.96,11.86},{-5.8,11.37},{-5.31,10.3},{-2.2,12.89},
  {-.86,13.48},{.03,13.38},{.8,12.64},{1.6,11.42},{2.43,11.61},
  {3.96,10.86},{5.28,9.25},{6.83,8.62},{10.31,11.7},{11.2,11.94},
  {12.8,10.8},{14.1,11.1},{17.3,8.5},{22,7.25},{32,6.91},
  {34.86,10.8},{36.29,11.39},{38.2,10.01},{40.4,11.73},{42.2,11.85},
  {43.11,11.17},{46,12.5},{48.3,13.3},{50.11,11.68},{53.5,9.73},
  {55,10.1},{56.7,8.81},{62.5,11.87},{64.9,12.64},{67,12.3},{73,8.1},{95,9.7}
 };
 auto crag=[&](F x,F fall){
    int j=1;while(x>skyline[j][0])j++;
    F q=(x-skyline[j-1][0])/(skyline[j][0]-skyline[j-1][0]);
    F top=skyline[j-1][1]+(skyline[j][1]-skyline[j-1][1])*(.68f*q+.32f*sm(0,1,q));
    top+=.124f*sinf(x*3.23f)+.076f*sinf(6.21f*x-.7f)+.059f*cosf(13.7f*x);
    top-=2.08f*(1.f-sm(-34,-21,x))+.98f*sm(29,35,x);
    F u=sm(0,9,fall);
    V point={x+fall*(.211f+.052f*cosf(.37f*x))-.413f*u*sinf(.63f*x+.5f*fall),
      79.f+1.64f*sinf(x*.307f)+.35f*cosf(1.12f*x)-.96f*fall-u*(1.4f*sinf(x*1.81f)+.38f*sinf(5.1f*x)),top-fall};
    return Vertex{point,{0,-1,0},0xa7aab1,35,x,fall};
 };
 const F folds[]={0,.37f,1.52f,3.1f,5.8f,8.5f,15.f};
 for(int i=0;i<1032;i++){
   F x=-91+i*.179f;
   for(int band=0;band<6;band++){
    F h=folds[band],r=folds[band+1];
    auto a=crag(x,h),b=crag(x+.179f,h),c=crag(x+.179f,r),d=crag(x,r);
    V face=norm(cr(d.p-a.p,b.p-a.p));
    for(auto v:{a,d,b,b,d,c}){v.n=face;verts.push_back(v);}
   }
 }
 // Group buildings at the sides. Their foundations meet the slope.
 for(V p:{V{-16,9.4,1.36},V{-9,12,.94},V{-5.8,10,1.04},V{15.3,10,1.23},V{17.7,15,.96},V{21,12,1.06},V{-11.9,22.2,.82},V{-7.93,23.6,.734}}){
   V base=hill(p.x,p.y);box(base-Z*.85,{3.16*p.z,2.98*p.z,1.73},{0xa25431,34});
   cottage(base,p.z,p.y>11?0xb03c25:0x347073);
 }
 for(int i=0;i<80;i++){
  F x=-34+71*rnd(),y=6.74+28*rnd(),h=1.89+3.95*rnd();
  if((x< -3.5||x>12.8||y>21.)&&abs(x-10.9)>1.9&&abs(x+6.37)>1.48)
   card("elm"+to_string(i%4),hill(x,y)-Z*.13,h*(y>18?.324f:1.f),i%3?1:-1);
 }
 for(int i=0;i<65;i++){
  F x=-29.f+58*rnd(),y=27+23*rnd();
  F h=.39+1.094*rnd();
  card("elm"+to_string(i%4),hill(x,y)-Z*.06,h,i%3?1:-1);
 }
 // windmill
 V a=hill(13.92,10.3);
 cyl(a-Z*2,a,1.55,1.52,{0x825739,34},16);
 cyl(a,a+Z*4.86,1.52,.95,{0xffedc3,34},16);cyl(a+Z*4.77,a+Z*6.38,1.3,.05,{0xdb4929,30},18);
 for(int i=0;i<3;i++){
   for(int j=-1;j<2;j++) {
    F phi=j*1.15;V r={sinf(phi),-cosf(phi),0},ac=cr(Z,r);V p=a+r*(1.555f-.161f*i)+Z*(.84f+1.42f*i);
    box(p,{.51,.09,.811},{0x5c362b,5},ac,r,Z);
    box(p+r*.058,{.37,.034,.67},{0x2d475f,2},ac,r,Z);
    line(p+r*.09-Z*.38,p+r*.09+Z*.38,.025,{0xffdda7,2});
    line(p+r*.09-ac*.216,p+r*.09+ac*.216,.023,{0xffdda7,2});
   }
 }
 // Sloping red roof, gallery and lintels on the flour mill
 for(int j=0;j<5;j++){
  F z=4.782+.293*j,r=1.334f-.229*j;
  cyl(a+Z*z,a+Z*(z+.071),r+.036,r-.007,{0x8e442c,30},24);
 }
 for(int i=0;i<24;i++){
  F k=i*piA/12;V r={cosf(k),sinf(k),0},v={cosf(k+.262f),sinf(k+.262f),0};
  V p=a+r*1.61+Z*3.11, b=a+v*1.61+Z*3.11;
  line(p,b,.063,{0x843922,5});line(p+Z*.337,b+Z*.337,.025,ink);line(p,p+Z*.337,.032,ink);
  if(i%2==0)line(p,a+r*1.13+Z*2.604,.046,{0x854525,5});
 }
 a+=V{0,-1.74,4.61};
 for(int i=0;i<4;i++){
  F g=.59*timeS+i*1.571-.24;V r=X*cosf(g)+Z*sinf(g),v=cr(Y,r);
  line(a,a+r*3.56,.062,{0x643322});box(a+r*2.52+v*.29,V{2.19,.55,.047},{0xffefcf,2},r,v,Y);
  for(int j=0;j<7;j++)line(a+r*(1.48+.345*j)-Y*.04,a+r*(1.48+.345*j)+v*.56-Y*.04,.018,{0xae7541});
 }orb(a-Y*.15,.21,{0xb44723});
 for(int j=-14;j<15;j++){
  if(j>=-1&&j<7)continue;
  V p=V{1.24f*j,4.6f,0};Mat rail{0xbe7546,5};
  box(p+Z*.525,{.14,.14,1.11},rail);
  cyl(p+Z*1.073,p+Z*1.18,.106,.046,{0xe8af6b,5},4);
  for(int j=0;j<2;j++)orb(p-Y*.082+Z*(.367+.41*j),.023,{0x633521,2});
  if(j%3==1)line(p+Z*.297+Y*.059,p+X*1.24+Z*.805+Y*.059,.047,rail);
  if(j!=-2)for(F h:{.35f,.77f})box(p+V{.62f,0,h},{1.27,.125,.13},rail);
 }
 orchard();
 meadow();
 // Break up the straight path boundary with low, irregular grass and sandy flecks.
 unsigned old=seed;seed=174;
 for(int side:{-1,1})for(int j=0;j<465;j++){
  F x=-12.f+.052f*j;F b=2.122f+.033f*sinf(x*3.6f)+.047f*cosf(x*1.2f);
  V q={x,side*(b+.13f*(rnd()-.59f)),.002};
  F h=.028f+.056f*rnd();
  if(side<0 && abs(x+1.10f)<1.52f) continue;
  V d={.052f+.096f*rnd(),0,0};
  tri(q-d,q+d,q+V{0,side*(-.03f-.082f*rnd()),.002f},{j%3?0x92b649:0xd4aa60,2});
  if(j%4==0){tri(q-X*.013f,q+X*.016f,q+V{.078f*cosf(j),.013f,h},{j%2?0x90af2c:0x638936,2});}
 }
 seed=old;
 for(int j=0;j<620;j++){
  V p={-10.f+20*rnd(),-2.06f+4.12f*rnd(),0};F d=.012+.053*rnd();
  pebble(p,V{1,.8,.21}*d,{j%3?0xbf894a:0xffdd8b,31},5,2);
 }
}
F move(F t,F a,F b){F x=sat((t-a)/(b-a));return x*x*x*(10+x*(6*x-15));}
F grow(F a,F b,F t){return a*powf(b/a,t);}
#include "snail.h"
void rock(F t){
 F intro=.728*move(t,3.96,4.703)+.272*linear(3.27,5.367),in=move(t,5.66,6.81),down=move(t,7.15,8.62);
 F s=linear(10.83,12.68);
 F travel=s<.14?s*s/.28:s<.86?s-.07:.86-(1-s)*(1-s)/.28;
 F try1=hit(9.41,9.94,10.42),walk=travel/.86,low=hit(12.7,13.13,13.62);
 F push=move(t,13.25,15.98);
 F rodA=.113f+.054f*(1-down)-.167f*push;
 // The short end touches the soil during the hat tip. Both hands lift the timber
 // before she slides it towards the fulcrum. Reuse the lever's section for the contact.
 F heel=1.f-move(t,4.186,5.175);
 rodA+=.135f*heel;
 F px=(1-in)*1.783;
 // Top of the fulcrum is the lower edge of the beam.
 V u={cosf(rodA),0,sinf(rodA)},v=cr(u,Y),pivot={0,0,.328f};
 V center=pivot+v*.081+u*px+Z*((1-down)*.055);
 F sole=(center-u*1.03f-v*.081f).z;
 center=center-Z*(heel*(sole-.002f));
 auto bar=[&](F r){return center+u*r+v*.081;};
 F fx=1.26+px+3.13*walk;
 F gait=ramp(10.85,11.08)*(1-ramp(12.39,12.68));
 F bob=sin(6*piA*walk),swing=cos(6*piA*walk)*gait;
 F stride=.229f*swing-.069f*gait;
 F set=move(t,8.04,8.99)*(1-move(t,10.88,11.18))+move(t,12.29,12.77);
 F recoil=hit(10.045,10.41,10.79),breath=hit(9.01,9.34,9.58);
 F sag=.042+.132*try1-.029*breath+.122f*move(t,8.165,8.88)*(1-try1)*(1-move(t,10.058,10.362))-.038*recoil+.042*low+.284*push;
 // The gardener stays on the near side of the lever even in the wide shots.
 F lane=move(t,10.93,11.48)*(1-move(t,12.01,12.56));
 V ground={fx,-.364f-.142f*lane,0};
 F hop=move(t,15.18,16.16);
 F roll=.022*shake(t-9.94,10)+.023*shake(t-13.15,8);
 F zoom=.204*linear(13.42,15.13)+.796*move(t,13.57,14.69);
 F out=move(t,16.28,17.89),home=move(t,19.77,20.86);
 V slug=trail(out-home);
 unsigned fieldSeed=seed;
 // A stone with a flat undercut. Co-rotate the foot and the top around the left edge.
 const int N=15;
 F angle=asinf((bar(-.922).z-(.328f+.162f*cosf(.113)-.922f*sinf(.113)))/2.368f)*float(t>=8.9);
 auto body=[&](F x,F y,F z){return V{-3.29f+cosf(angle)*(x+3.29f)-sinf(angle)*z,y,(x+3.29f)*sinf(angle)+z};};
 // Intersect a ray through each fist with the actual triangles of the right slope.
 V fists[2]={{-10,-.343f,1.146f},{-10,-.466f,.852f}};
 auto contact=[&](V a,V b,V c){
  if(t>=3.01) return;
  V v=b-a,w=c-a; F det=v.y*w.z-v.z*w.y;
  if(abs(det)<1e-7f)return;
  for(V &f:fists){
   V d=f-a;F i=(d.y*w.z-d.z*w.y)/det,j=(v.y*d.z-v.z*d.y)/det;
   if(i>=0 && j>=0 && i+j<=1)f.x=max(f.x,a.x+i*v.x+j*w.x+.022f);
  }
 };
 V last[N];seed=858;
 for(int g=0;g<=7;g++){
  V pp[N];
  for(int j=0;j<N;j++){
   F a=(j+.19*(g%2))*2*piA/N;
   F r=vector<F>{.64,.91,1,1.0,.96,.77,.49,.01}[g];
   F x=-2.082+1.578f*r*cosf(a)*(1+.095*rnd());
   F z=vector<F>{.00,.48,1,1.71,2.54,3.04,3.39,3.61}[g];
   if(g==0){x=-2.1+1.178*cosf(a);z=.385f*sat((x+2.54f)/1.42f);if(j==0)z=.385;}
   if(g==1)z=.515+.137*rnd();
   if(g>1)z+=.306*(rnd()-.5);
   pp[j]=body(x,1.41f*r*sinf(a),z);
  }
  for(int j=0;j<N;j++){
   int k=(j+1)%N;
   if(g==0)tri(body(-2.55,0,0),pp[j],pp[k],{0x756057,33});
   else{
    Mat m={g>=6&&j%3?0x99b356:0xbebbbb,33};
    contact(last[j],last[k],pp[k]);contact(last[j],pp[k],pp[j]);tri(last[j],last[k],pp[k],m);tri(last[j],pp[k],pp[j],m);
   }
  }
  copy(pp,pp+N,last);
 }
 seed=fieldSeed;
 V worker={.259,-.21,0};
 if(t<3.01){
  // Three beats: dip the hips, haul upwards, lose a few
  // chips, then let the viewer see the actual scale of the problem.
  if(t<1.267f){
   F load=.22f*linear(.16,1.27)+.78f*move(t,.381,1.19);
   F start=move(t,0,.35);
   F shift=hit(.033,.366,.844);
   V target=lerp({.186f,.012f,1.17f},{-.165f,-.156f,1.221f},load);
   target+=V{-.015f*start,.0f,-.093f*shift};
   cutcam(target,grow(5.25,3.462,load),.043+.091*load,.02+.036*load,
         grow(2.42,1.518,load)-.025*start,.00052+.0017*load,.82,-.021*shift,15);
  }else if(t<1.868f){
   F grit=hit(1.278,1.476,1.783);
   F drop=.23f*linear(1.26,1.8667)+.77f*move(t,1.26,1.929);
   V focus=lerp(fists[0],fists[1],.416+.217*drop)+X*(-.018)+Z*(-.119f-.006f*grit);
   cutcam(focus,1.39-.156*drop,.69+.191*drop,.042+.131*drop,.671-.085*drop,.003,.8,-.067+.118*drop+.012*shake(t-1.36,7),6);
  }else{
   F reveal=.21*linear(1.85,3.04)+.79*move(t,1.912,2.782);
   F catchUp=hit(1.923,2.319,2.903);
   V focus=lerp({.589f,-.124f,1.088f},{-.627f,0,1.38f},reveal)+X*(.184*catchUp);
   cutcam(focus,grow(5.6,8.4,reveal),.253-.082*reveal,.061+.141*reveal,
        grow(3.693,7.71,reveal),.00121+.00114*reveal,.82,.035*catchUp,15);
  }
 }else if(t<5.43){
  // Catch the fingertip at the brim. Keep the entire figure in the
  // establishing shot, then tilt with her wrist and exit along the timber.
  F tip=move(t,3.451,3.832)*(1-move(t,3.899,4.333));
  // Move with her wrist, then track down the shaft to the pivot.
  F arc=move(t,3.009,3.973),settle=move(t,4.366,5.39);
  F orbit=(arc-.18f)*(1-intro);
  F reach=move(t,3.876,4.289)*(1-move(t,4.301,4.939));
  F lead=move(t,4.847,5.541);
  V marker={fx+.497f-1.103f*intro-.031f*tip-1.189f*lead-.099f*arc,.1f-.586f*(1-intro),1.719f-.600f*intro+.324f*tip-.337f*reach-.241f*lead};
  // Ease into her raised hand while the face stays in the same third of the shot.
  F steady=1.f-move(t,3.47f,3.793f);
  F follow=move(t,3.068,3.4667)*(1.f-move(t,3.486,3.894));
  marker+=Z*(steady*(.117f+.015f*move(t,3.203f,3.476f))-.055f*follow)-X*(steady*(.006f+.046f*(1.f-move(t,3.178f,3.46f))));
  cutcam(marker,grow(4.62,7.3,intro)-.881f*tip,-.171-.121*intro-.07*orbit-.04*tip-.047*settle,.068+.201*intro+.073*reach,grow(2.791,6.74,intro)-1.198f*tip+.085f*steady-.382f*follow+.43f*lead,.00247,.18,-.018*tip+.021*reach);
 }else if(t<7.19){
  cutcam({-.948f+1.66f*(1-in),0,.462f-.137f*in},2.14+.37*in,-.088+.504*in,.653-.436*in,1.038-.186*in,.010,.58);
 }else if(t<8.97){
  cutcam({0,0,.314f},2.54-.36*down,-.12+.691*down,.669-.343*down,1.33-.416*down,.008,.53);
 }else if(t<10.89){
  // Once she releases the beam stay on the look, then cut wide into motion.
  F thought=.923f*move(t,10.074,10.431)+.077f*move(t,10.416,10.89);
  F glance=move(t,10.426,10.867);
  cutcam({1.013f-.109f*try1+.235f*thought+.138f*glance,-.447f,.966f+.619f*thought-.227f*try1},4.1-.63*try1-.83*thought,-.461+.055*linear(8.97,10.89)-.082*try1+.202*thought,.166-.058*thought,3.14-.41*try1-1.78*thought,.006,.71,roll);
 }else if(t<13.42){
  // Hold the frame on the first step, let her cross the middle, then pan
  // past the stop and tighten on the second attempt.
  F cross=move(t,11.04,12.48),stop=move(t,12.42,12.92);
  F follow=.547f-1.02f*cross+.271f*stop-.126f*hit(11.014,11.30,11.71);
  F aim=move(t,12.37,13.24);
  cutcam({fx+follow,-.39f,.678f+.073f*aim},4.47-.95*aim,-.314+.266*cross-.379*aim,.233+.084*aim,2.73-.167*hit(11.02,11.93,12.55)-.283*aim,.0038,.49,roll);
 }else if(t<15.13){
  cutcam(lerp({4.212f,-.39f,.751f},{.552f,0,2.24f},zoom),grow(3.59,12.92,zoom),-.417+.713*zoom,.317-.035*zoom,grow(2.45,11.18,zoom),.004-.0022*zoom,.94,-.085f*sin(piA*zoom),17);
 }else if(t<16.37){
  cutcam({-1.26f,0,.368f},2.89-1.13*hop,.685-.405*hop,.064,2.22-.98*hop,.003,.6,.02*shake(t-15.68,7));
 }else if(t<19.48){
  F close=move(t,17.72,18.82); F reveal=move(t,16.81,17.51);
  cutcam(slug+Z*(.112f+.008f*out-.012f*close)+X*(.014f+.003f*out),1.23f-.603f*close,-.219+.362*reveal+.051*close,.016+.264f*reveal,.773-.309*close,.0027,.56,.047*shake(t-18.71,8));
 }else{
  F back=move(t,20.30,21.9);
  cutcam(lerp({-1.135f,-1.256f,.139f},{.485f,0,1.29f},back),grow(2.01,13.42,back),.013-.336*back,.176+.132*back,grow(.969,10.89,back),.004,.94,.04*sin(back*piA),17);
 }
 field();
 potting(t);
 arbor(t);
 villagers(t);
 // Ground accents are tight where feet and stones meet.
 // Gulls bank on the turn, alternating a quick downstroke and a glide.
 for(int i=0;i<5;i++){
  F ph=t*1.21f+i*.29f;
  V ctr=V{-12+fmodf(3.41f*t+i*.92f,28.f),17.f+.65f*i,.48f*i+6.6f+.58f*sin(ph)};
  F tilt=.476f+.33f*sinf(.48f*t+.31f*i);
  V cross=X*cosf(tilt)+Y*sinf(tilt);
  V flight=X*sinf(tilt)-Y*cosf(tilt);
  F flap=sin(t*6.4+i*2.82f)*sm(-.57f,.22f,cosf(t*2.38f+.75f*i));
  V bank=cross*cosf(.3f*ph)+Z*(.16f*sinf(ph));
  ball(ctr,{.071,.115,.063},{0xfbf3df,2});
  for(int j:{1,-1}){
   V r=bank*j;
   V hinge=ctr+r*.243+Z*(.077+.123*flap);
   V wing=ctr+r*.501+Z*(-.03+.266*flap)-flight*.046;
   quad(ctr-flight*.079,ctr+flight*.044,hinge+flight*.071,hinge-flight*.073,{0xfffbef,2});
   tri(hinge+flight*.071,hinge-flight*.073,wing,{0x625a67,2});
   tri(ctr,hinge+flight*.035,hinge-flight*.054,{0xb0bdcb,2});
  }
 }
 if(t<3.01){
  F brace=hit(0,.409,.865),press=move(t,.418,.987);
  F power=press*(1-move(t,1.971,2.195));
  F jig=power*.011*sin(t*45);
  F recoil=hit(2.036,2.294,2.641);
  F plant=hit(2.219,2.401,2.724);
  F caught=hit(2.493,2.662,2.934);
  F step=move(t,2.12,2.645);
  worker.x+=.472f*step+.035f*recoil;
  // A little shale falls from each contact with staggered ballistic trajectories.
  seed=371;
  for(int i=0;i<23;i++){
    F dt=t-(1.266f+.365f*rnd()),vel=.246+.532*rnd(),up=.63f*rnd()+.107f,dy=rnd()-.551;
    F r=.004f+.013f*rnd();
    if(dt<=0||dt>.621)continue;
    V pos=fists[i%2]+V{.002f+vel*dt,-.069f+dy*dt,-.064f+up*dt-4.905f*dt*dt};
    if(pos.z>r)pebble(pos,{r,r*.66f,r*1.28f},{i%3==0?0xffd89a:0xae8d70,2},5,3,.167);
  }
  // Dry flecks accent the first push, then separate and fall under gravity.
  for(int k=0;k<2;k++)for(int j=0;j<7;j++){
    F start=1.273f+k*.144f+.028f*(j%3);
    F u=(t-start)/.303f;
    if(u<=0||u>=1)continue;
    F az=.422f+j*.912f+k*.194f;
    V ray=norm(V{.324f,cosf(az),sinf(az)});
    V base=fists[k]+X*.023f+ray*(.062f+.135f*u)-Z*(.081f*u*u);
    F age=sinf(u*piA);
    V w=norm(cr(ray,fwd))*(.006f*age);
    tri(base-w,base+w,base+ray*(age*(.043+.024*(j%3))),{0xffebb5,2});
  }
  hero("bruno",t<.349?"sly":t<2.067?"strain":"gasp",worker,1.09,
       -.203-.065*brace-.072*power+jig+.073*press+.382*recoil-.092*caught,
       .119+.18*brace-.081*press+.111*plant+.047*caught,
       .135,fists[0],fists[1],.056-.046*brace+.121*power+.085*recoil-.029*plant,0,-1);

 }else{
  pebble({0,0,.019},{.332,.361,.309},{0x888395,33},12,6,0);
  box(center+u*1.835,{5.73,.26,.162},{0xdc8743,5},u,Y,v);
  for(int side:{-1,1})for(int edge:{-1,1}){
   V p=center+Y*(side*.13)+v*(edge*.081);
   line(p-u*1.03,p+u*4.7,.008,{0x411c22,1});
  }
  for(int k=0;k<6;k++){
   seed=758+k;
   line(center-u*1.012-Y*.131+v*(.127*rnd()-.06),center+u*(1.2+3.32*rnd())-Y*.131+v*(.127*rnd()-.06),.0046,{0x874023,2});
  }
  for(int j=0;j<3;j++){
   F h=4.57f-j*.064;box(bar(h)-v*.081,{.036,.269,.171},{0xbb3526,2},u,Y,v);
  }
  // She works beside the end rather than reaching over her far hip.
  // The palms clear the apron and load a point between the two feet and the rock.
  F firstGrip=move(t,8.12,8.94)*(1.f-move(t,10.92,11.17));
  F seat=move(t,12.13,12.454);
  V grip=bar(fx-px-.115f-.244f*firstGrip-.38f*seat)-Y*.109f;
  F step=ramp(10.89,11.163)*(1-ramp(12.35,12.694));
  // Clear the sloping top with both hands between release and the next grip.
  auto carry=[&](F dx,F dy){
   V p=ground+X*dx-Y*dy;
   F top=bar((p.x-bar(0).x)/u.x).z;
   p.z=.809f+.195f*swing*swing+dx*.215f;
   F h=top+.163f+.04f*swing*swing-p.z;
   p.z+=.5f*(h+sqrtf(h*h+.0016f));
   return p;
  };
  V hand1=lerp(grip-u*(.186f+.036f*seat)+Z*.024+Z*(.075*hit(10.9,11.077,11.24)+.061*hit(12.23,12.52,12.673)),carry(.121f+.46f*swing,.114f),step);
  // On the failed attempt she lets go with both hands. Her left fist
  // parks on her hip while she sizes up the distance with her eyes.
  F freeHand=move(t,10.048,10.387)*(1-move(t,10.917,11.136));
  V facing=horizon(),nearSide=cr(facing,Z);
  hand1=lerp(hand1,ground-facing*.236f+Z*.912f+nearSide*.019f,freeHand);
  V hand2=lerp(grip+u*(.182f-.038f*seat-.070f*firstGrip)+Z*.024+Z*(.075*hit(10.88,11.022,11.16)+.073*hit(12.22,12.439,12.635)),carry(.133f-.46f*swing,-.064f),step);
  string emotion=(t>3.604&&t<3.917)?"tip":t<4.2?"smile":t<8.9?"sly":t<10.13?"strain":t<10.95?"gasp":t<12.973?"smile":t<15.48?"strain":t<19.5?"proud":"flat";
  F lean=-.046f+.09f*hit(3.433,3.776,4.165)-.145f*firstGrip-.075f*seat+.108f*breath-.424f*try1+.148f*recoil+.229f*step+.121f*hit(10.88,11.092,11.44)-.084f*hit(12.34,12.563,12.78)+.091f*hit(12.68,12.874,13.032)-.218f*low-.391f*push-.10f*hit(13.23,13.55,14.12);
  F cock=.049*hit(3.98,4.21,4.58)-.068f*breath+.072f*try1-.204f*recoil-.059f*step+.032f*bob*step+.06f*push;
  if(t>=10.544f&&t<10.95f)emotion="sly";
  if(t>11.23f&&t<12.53f)emotion="sly";
  if(t>=8.9f&&t<9.434f)emotion="sly";

  hero("fay",emotion,ground,1.04,lean,sag+step*(.039-.095*bob*bob)-.063*hit(12.724,12.9,13.06)+.09*hit(12.931,13.09,13.37),stride+.079f*set,hand1,hand2,cock,bob*step,-1,-9,0,walk);
 }
 if(t>=15.13)snail(slug,t,out-home);
}
#include "sea.h"
void world(int s,F t){if(s==1)rock(t);else beam(t);}
