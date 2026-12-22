bool freePose=false; F freeBlink=0;
void operator+=(V& a,V b){a=a+b;}
#include "zip.h"
#include "studio.h"
float ramp(F a,F b){return freePose?0:sm(a,b,timeS);}
F linear(F a,F b){return sat((timeS-a)/(b-a));}
F hit(F a,F b,F c){return ramp(a,b)*(1-ramp(b,c));}
F shake(F t,F x){return t<0?0:sin(t*44)*exp(-x*t);}
V cubic(V a,V b,V c,V d,F t){F s=1-t;return a*(s*s*s)+b*(3*t*s*s)+c*(3*t*t*s)+d*(t*t*t);}
#include "acting.h"
// Sweep one continuous cord along the seam. The local frame travels down the
// curve, so the dyed strands stay in place when it is pulled from the teeth.
struct Cotton {
 vector<V> path;
 vector<float> w;
 void add(V a,V b,V c,V d,float radius,int n=25){
  if(path.empty()){path.push_back(a);w.push_back(radius);}
  for(int i=1;i<=n;i++){
   V q=cubic(a,b,c,d,F(i)/n);
   if(len(path.back()-q)<.00009f)continue;
   path.push_back(q);w.push_back(radius);
  }
 }
 void paint(){
  V lastT=norm(path[1]-path[0]),U=norm(cr(lastT,Z));
  const int n=16;
  V L[n+1],N[n+1];
  F distance=0.f;
  Mat dye{0xf4312c,26};
  for(int i=0;i<path.size();i++){
   F prev=distance;
   if(i)distance+=len(path[i]-path[i-1]);
   V p=path[i];
   V T=norm(path[min(i+1,int(path.size())-1)]-path[max(i-1,0)]);
   U=norm(U-T*dot(U,T)); V B=cr(T,U);
   F r=w[i]*(.973f+.016f*sin(17.f*distance)+.02f*sin(28.f*distance));
   if(timeS>=8.41&&timeS<9.265)r*=1-sm(-.41f,.41f,(timeS-8.706f)*14.8f+p.y+p.x*.3f);
   V J{},K{},A{},E{};
   for(int j=0;j<=n;j++){
    F angle=2*piA*j/n;
    V normal=U*cosf(angle)+B*sinf(angle);
    V Q=p+normal*(r*(1.f+.029f*cosf(distance*81.f-angle*2.f)));
    V x=L[j],y=N[j];
    if(j&&i&&r>.0001){
     int start=verts.size();
     tri(A,x,Q,dye,E,y,normal);tri(A,Q,J,dye,E,normal,K);
     for(int k=0;k<6;k++){
       auto &v=verts[start+k]; v.color|=154u<<24;
       v.u=(k==2||k>=4)?distance:prev;
       v.v=(k==1||k==2||k==4)?angle:angle-2*piA/n;
     }
    }
    A=x;E=y;J=Q;K=normal;
    L[j]=Q;N[j]=normal;
   }
  }
 }
};
V looseEnd;V tip;
void threadLoop(F travel,F pull,F tight){
 Cotton yarn;
 auto T=[&](F s,F y,F z){return rail(s-travel,y,z,-1)+X*travel;};
 // Let the opposite tooth push the end of the thread, including on the curved rail.
 F theta=std::clamp((1.25f-travel-.46f)/2.34f,0.f,.58f);
 F opp=rail(1.25f-travel,-.199f,.28,1).y-.081f;
 F tipU=-.254f+max(0.f,(T(1.25,-.254,.284).y-opp)/cosf(theta));
 V A=T(1.25,tipU,.284),B=T(1.25,.584,.272),C=T(1.25,.962,.281);
 V pin=A+V{-.069f,-.006f,.012f};
 if(timeS>=22.27&&timeS<23.84){F compress=ramp(22.285,23.09); A.z+=.091*(1-compress);pin.z+=.084*(1-compress);B.z+=.094*(1-compress); }
 V D=V{1.28,-2.373,.184},E={.218,-3.355,.152},H={1.87,-3.81,.142};
 // Free the tip from the tooth space before lifting the entire loop off the tape.
 F slip=sm(0,.62,pull),air=sm(.3,1,pull);
 V move={-.117f*air,-2.264f*air,.968f*air};
 A=lerp(A,C+V{.092f,.167f,.111f},slip)+move;
 B=lerp(B,C+V{.034f,.069f,.054f},slip)+move;
 C=C+move;
 pin=lerp(pin,A+V{.116f,.12f,.068f},slip);
 tip=pin;
 // A little slack follows the hand after the pinch. The heavy tail stays on the cloth.
 F lag=sm(26.459,27.396,timeS);
 E+=V{-.424f,-.857f,.203f}*lag;
 H+=V{-.542f,-.554f,.016f}*sm(26.625,27.563,timeS);
 V g=norm(B-pin),h=norm(C-A);
 F pinch=hit(25.47,26.282,26.929);
 D+=V{-.556,-1.591,1.341}*pull+V{.105,-.183,.121}*pinch;looseEnd=D;
 // The silhouette tapers where the fibres emerge from the catch.
 V tangent=norm(norm(D-C)+norm(C-B));
 V hand=norm(norm(E-D)+norm(D-C));
 yarn.add(pin,pin+g*.042f,A-g*.022f,A,.038,9);
 yarn.add(A,A+g*len(B-A)*.29f,B-h*len(B-A)*.24f,B,.043,22);
 yarn.add(B,B+h*len(C-B)*.33f,C-tangent*len(C-B)*.25f,C,.044,15);
 F ch=min(.26f,len(C-D)*.26f);
 yarn.add(C,C+tangent*ch,D-hand*len(D-C)*(.349f-.107f*tight),D,.05);
 V ee=norm(V{.381,-.236,.03});
 yarn.add(D,D+hand*min(.53f,len(D-E)*.4f),E-ee*.47,E,.051,42);
 yarn.add(E,E+ee*.53,H+V{.141,.451,.011},H,.051,42);
 yarn.add(H,H+V{-.18,-.576,0},{-1.518,-4.895,.12},{-1.42,-6.347,.144},.05,50);
 yarn.paint();
 if(timeS<8.55||timeS>=17.5){
   int cap=verts.size();
   orb(pin,.035f,{0xe73132,26});
   inking(cap,154);
   V end=pin;
   F show=sm(.21f,.73f,pull);
   for(int j=-1;j<=1&&show>.001;j++){
    V out=end+V{.13f*show,(.047f*j+.069f)*show,show*(.07f+.019f*j)};
    bow(end,lerp(end,out,.62)+V{0,.041f*show*j,.047f},out,.015f*show,{j?0xc32131:0xff6d4d,26},9,.88);
   }
 }
}
void trail(F start,F end,F v,F side,F offset){
 // Draw the same Y followed by the tooth tips. The flared end is the direction of travel.
 F phase=sm(start,end,timeS);if(phase<=.01)return;
 auto point=[&](F s){return rail(s,0.,.566f+offset,side)+X*v;};
 F s=2.73-2.683*phase;
 int index=verts.size();
 Mat chalk{0x79f2df,25};
 V p=point(2.73);orb(p,.044f,chalk);
 for(int j=1;j<=40;j++){
   float x=2.73f+(s-2.73f)*j/40.f;V q=point(x);
   F width=.043f+.005f*sin(6.7f*x+.75f);
   line(p,q,width,chalk);p=q;
 }
 if(s<.54&&side>0){
   V dir=norm(point(s-.02)-p);
   V across=cr(dir,Z);
   F show=sm(.53f,.064f,s),L=.157f*show;
   V a=p+dir*L,b=p-dir*(L*.54f)+across*L*.94f,c=p-dir*(L*.54f)-across*L*.94f;
   tri(a+Z*.066f,b+Z*.066f,c+Z*.066f,chalk);
 }
 orb(p,.051,chalk);
 inking(index,159);
}
void arm(V a,V elbow,V hand,F r=.051,bool finger=false){
 penJoint(a,elbow,hand,r*1.331f,ink,screenR*(dot(elbow-a,screenR)>0?1.f:-1.f),.91);
 if(!finger){int first=int(verts.size());orb(hand,.104,ink);inking(first,230,hand);}
 else{orb(hand,.136,ink);line(hand,hand+V{.235,0,-.371f},.068,ink);orb(hand+V{.235,0,-.371},.068,ink);}
}
void splash(V p,F amp,int sign=1){
 if(amp<=.003)return;V U=screenR*sign;
 for(int i=0;i<3;i++){V d=U*cosf(-.21+i*.486)+screenU*sinf(-.21+i*.486);V q=p+d*(.19+.12f*amp);V v=q+d*amp*(.316f+.2f*(i==1));line(q,v,.054*amp,ink);line(q-fwd*.022,v-fwd*.022,.032*amp,{0xffde63,GLOW});}
}
#include "chestnut.h"
#include "couture.h"
V carrotAnchor;
void tailor(V anchor,F lean,F tilt,string expr,V hand1,V hand2,int state,F stride=0,F step=0,V contact={}){
 V R=norm(lerp(X,screenR,.72));V Fw=cr(R,Z);
 // The pocket turns first. The knees absorb the weight of the lean,
 // then the pencil bounces and the tailor seeks an explanation.
 F gather=state==0?hit(.078,.294,.585):0.f;
 F inspect=state==3?hit(31.025,31.584,31.846):0.f;
 F flinch=state==3?hit(31.644,31.919,32.361):0.f;
 F turn=state==3?ramp(32.449,32.813):0.f;
 lean+=-.111f*gather+.034f*inspect-.077f*flinch+.054f*turn;
 tilt+=.066f*gather+.098f*inspect-.095f*flinch+.097f*turn;
 V Vv=Z*cosf(lean)+R*sinf(lean),H=R*cosf(lean)-Z*sinf(lean);
 V hips=anchor+Z*(2.244f+.051f*sinf(6.22f*timeS)+(state==0?.402f:0.f)-.18f*abs(lean)+.055f*abs(step));
 hips+=R*(.074f*gather-.148f*inspect+.059f*flinch)-Z*(.114f*gather+.16f*inspect+.106f*turn);
 V chest=hips+Vv*1.04;
 V head=hips+Vv*(state==0?2.736f:2.714f)+Fw*.066;tilt+=.032f*sin(4.44f*timeS);

 // The camera can cross the tailor's eye line. Keep the far brow attached to the temple.
 F yaw=0,pitch=0;
 if(state==0){
  yaw=.464f*ramp(.151,.534)-.126f*ramp(.878,1.27);
  pitch=-.122f*ramp(.205,.64)+.055f*hit(.79,.92,1.28)+.021f*hit(.011,.154,.305);
 }else if(state==1){
  yaw=.324f-.21f*ramp(2.16,2.61)-.136f*hit(5.41,5.94,6.97)+.317f*ramp(20,20.73);
  pitch=-.065f-.185f*hit(2.23,2.67,7.08)-.32f*hit(6.12,6.445,6.827)-.041f*hit(6.57,6.84,7.02)-.303f*ramp(6.779,7.022)*(1-ramp(7.24,7.92));
 }else if(state==2){
  yaw=.221f-.504f*ramp(23.895,24.231)+.415f*ramp(27.94,29.155);
  pitch=-.018f-.234f*ramp(23.91,24.329)+.304f*ramp(28.84,29.536);
 }else if(state==5){
  yaw=.464f-.312f*ramp(17.837,18.103);
  pitch=-.042f-.296f*ramp(17.904,18.146)+.086f*hit(18.01,18.088,18.198);
  head+=Z*(.133f*hit(17.967,18.076,18.333));
 }else if(state==3){
  yaw=.418f-.49f*ramp(30.965,31.5)+.381f*ramp(31.805,32.417);
  pitch=.016f-.274f*ramp(30.747,31.41)+.246f*ramp(31.72,32.282)-.154f*ramp(32.523,32.904);
  head+=Z*(.232f*hit(31.69,31.897,32.285))-R*(.184f*hit(31.671,31.931,32.334));
  pitch+=.118f*hit(31.566,31.729,31.929);
  pitch+=.188f*hit(31.837,32.106,32.46);
  yaw+=.093f*turn-.342f*hit(31.817,32.09,32.452);
  pitch+=.191f*turn;
 }
 V inkR=R*cosf(-lean-tilt)+Z*sinf(-lean-tilt);
 V N=norm(eye-head);inkR=norm(inkR-N*dot(inkR,N));V inkU=cr(N,inkR);
 // As the lens orbits, leave room for the shirt collar behind the jaw.
 F sep=.314f*hit(24.708,24.977,25.221)+.71f*hit(6.974,7.2,7.46);
 F headScale=(state==0?2.279f:state==5?2.244f:state==3?2.355f:2.212f)*(1.f-sep/len(eye-head));
 head+=N*sep;

 // Tuck the pencil behind the temple. At the price reveal it springs free,
 // tracing a short ballistic arc before the tailor catches it again.
 F jump=0,spin=0;
 if(state==3){
  F j=linear(31.892,32.488),h=linear(32.488,32.65);
  jump=4*j*(1-j)+.149f*4*h*(1-h);
  spin=2*piA*sm(0,1,j)-.163f*sin(piA*h);
 }
 F wobble=.024f*sin(timeS*10.1)+.21f*shake(timeS-2.37,9)+.12f*shake(timeS-32.49,7);
 F swivel=.245f+.528f*yaw+.074f*hit(.194,.76,1.276)-.114f*hit(31.75,32.166,32.688);
 seam::waistcoat(chest,H,Vv,Fw,swivel,lean*2.631f);
 Expression stitch=seam::portrait(head,inkR,inkU,N,headScale,yaw,pitch,hit(31.779,32.012,32.261)+.45f*hit(6.61,6.847,7.121),jump,spin+wobble);
 if(state==0 || state==3 || (state==1 && timeS>=6.23 && timeS<7.22)){
   // He looks at the price before his chin drops. His pencil springs a beat later.
   F t=timeS;

   F op=1-shut(t,.39,.053)-shut(t,6.583,.094)-shut(t,31.548,.071)-shut(t,32.361,.058);
   F shrug=hit(.318,.512,.911),idea=hit(6.594,6.8,7.108),gulp=hit(31.607,31.84,32.309);
   F lift=hit(.087,.209,.403)+idea+gulp;
   F glance=-.41f+1.29f*ramp(.129,.239)-.39f*ramp(.41,.83)+.414f*hit(6.318,6.455,6.626)-1.183f*hit(32.105,32.333,32.605);
   string eyes=state==0?(t<.408?"dry":"sly"):state==1?t<6.62?"sly":"idea":t<30.46?"proud":t<31.611?"sly":t<32.598?"gasp":"doubt";
   string lips=state==0?t<.474?"sly":"grin":state==1?t<6.734?"flat":"idea":t<31.24?"grin":t<31.731?"flat":t<31.928?"gasp":t<32.60?"teeth":"caught";
   F lookAcross=state==3?ramp(32.4,32.53):0.f;
   glance+=.714f*lookAcross;
   stitch.eyes(eyes,op,glance,state==3?-.084f+.994f*ramp(30.847,31.368)-.943f*lookAcross:state==1?.964f-.982f*idea:-.46f,(state==0?5.5:9)*lift+4*shrug,4.8*shrug+3*gulp+1.9*lookAcross,idea+gulp,40.8f,1.087f);
   stitch.mouth(lips,.28+.72*shrug,.27f+.68f*gulp,3.46*glance);
 }else{
   bool strained=expr=="wince",worried=expr=="worry",happy=expr=="joy",surprise=expr=="notice"||expr=="shock";
   string eyes=strained?"strain":happy?"proud":surprise?"gasp":worried?"doubt":"sly";
   string lips=strained?"strain":happy?"grin":surprise?"gasp":worried?"doubt":expr=="smug"?"sly":"flat";
   F op=1-shut(timeS,17.882f,.057f)-shut(timeS,2.791f)-shut(timeS,21.567f)-shut(timeS,24.234f)-shut(timeS,28.683f);
   F glance=state==2?-.748f+1.45f*ramp(28.001,28.29):.82f;
   F lift=hit(2.335,2.453,2.716)+hit(24.006,24.121,24.341)+hit(17.946,18.088,18.35);
   if(state==5)glance=.901f-.632f*ramp(17.811,17.946);
   stitch.eyes(eyes,op,glance,state==5?.13f+.828f*ramp(17.781,17.926):.71f,8*lift,3*lift+4*worried,lift,38.5f,1.029f);
   stitch.mouth(lips,happy?.81:.37,.45f+lift*.44f,glance*3.3f);
 }
 for(F side:{-1.f,1.f}){
  V A=hips+H*(.288f*side)+Vv*.141f-Fw*.014;
  V B=anchor+R*((.516f+stride*.46f)*side)+Z*(.060f+max(0.f,side*step)*.36f);
  if(state==0){
    // Lock the boots to the near lip of the slider, clear of the tab hinge.
    B={anchor.x+.392f*side,anchor.y,.748f};
    ball(B+V{.117f,0,-.073f},{.247f,.086f,.007f},{0x824420,CEL});
  }
  if(state==5){
    B=anchor+X*(.491f*side)+Z*.072f;
    ball(B+V{.135f,0,-.071f},{.241f,.086f,.007f},{0x633b29,CEL});
  }
  if(state==2){
    F travel=-.919f*ramp(24.812,25.418)+4.22f*ramp(27.96,29.16);
    // The near ribbon curves away from the slider. Use its inverse
    // in plan so the sole rises only when it actually reaches the tape.
    F left=-14,right=13;
    for(int i=0;i<16;i++){
      F mid=(left+right)*.5f;
      if(rail(mid,1.495,0,-1).x+travel<B.x+.17f)left=mid;else right=mid;
    }
    V edge=rail(left,1.495,.21,-1);
    F deck=sm(-.08f,.043f,B.y-edge.y);
    B.z+=.012f+.146f*deck;
  }
  V joint=(A+B)*.5f+R*(.073f+.412f*abs(step)+.057f*side+.138f*abs(lean)+.175f*gather+.21f*inspect+.178f*turn);
  penJoint(A,joint,B,.069,ink,R*side,.54f);orb(B,.078,ink);line(B,B+R*.282f,.078,ink);
 }
 V a=chest-H*.567+Vv*.408+Fw*.163;
 V b=chest+H*.583+Vv*.426+Fw*.014;
 if(state==0){
  F offer=ramp(.505,.994)-.096f*ramp(1.099,1.346);
  hand1=chest+R*.326+Fw*.546+Z*.11;hand2=chest+R*(.993+.314*offer-.217*ramp(.947,1.13))+Fw*.158+Z*(.517-1.007*offer-.065*ramp(.963,1.165)-.171*ramp(.72,.978)-.157*ramp(.964,1.344)+.139*hit(.12,.373,.685)+.16*gather);
  F rot=1.211-.119*offer+.162*hit(.365,.597,.784);
  V tip=(R*cosf(rot)+Z*sinf(rot))*(1.29f*(.886f-.328f))+(Z*cosf(rot)-R*sinf(rot))*(1.328f*(.343f-.854f));
  hand2=lerp(hand2,carrotAnchor-tip+Fw*.019,ramp(.789,1.042));
  arm(a,chest+Fw*.456-R*.541-Z*.346,hand1);
  arm(b,chest+R*(1.028+.068*offer)-Z*(.231+.67*offer),hand2);
  sprite("carrot",hand2-Fw*.019,R,Z,1.29,1.328,rot,.328,.343);
 }else if(state==1){
  int beginArm=verts.size();
  F think=hit(6.074,6.465,6.87);
  arm(a,chest+Fw*(.186+.578*think)-R*(1.093-.475*think)-Z*(.294+.049*think),lerp(chest+Fw*.159-R*.68-Z*.47,stitch.H+norm(-inkU*.855f+inkR*.176f+N*.513f)*(stitch.size*stitch.r+.041f),think));
  for(int i=0;i<1080;i++)verts[beginArm+i].color|=233u<<24;
  // The traces, not the tailor, are attached to the tab. He conducts
  // the pull, then folds a hand to his chin and points down the channel.
  if(timeS>=6.23 && timeS<7.22){
    F idea=hit(6.548,6.748,7.017),point=ramp(6.762,7.022);
    V hinge=chest+R*(1.184f+.122f*idea-.357f*point)+Fw*.254f-Z*(.213f-.13f*idea+.434f*point);
    V palm=chest+R*(.686f+.703f*idea+.784f*point)+Fw*(.328f+.493f*point)+Z*(-.536f+1.14f*idea-.362f*point);
    arm(b,hinge,palm);
    F out=ramp(6.571,6.716);
    if(out>.041f){
      F ang=1.37f-2.668f*point;
      V tip=palm+(R*cosf(ang)+Z*sinf(ang)+Fw*(.529f*point))*(out*.361f);
      line(palm,tip,.061f,ink);orb(tip,.061f,ink);
    }
  }else{
    F wind=hit(1.37,1.673,1.922)+hit(20.35,20.61,20.876);
    F drive=hit(1.646,2.057,2.479)+hit(20.534,20.908,21.26)+hit(21.17,21.664,22.08);
    F startle=hit(2.236,2.466,3.313)+hit(21.78,22.04,22.492);
    F ang=.364f+1.034f*wind-.67f*drive+1.161f*startle;
    V hinge=b+R*(.465f+.014f*wind+.299f*drive+.109f*startle)+Fw*.155f+Z*(-.624f+.462f*wind+.251f*drive+.252f*startle);
    V palm=hinge+(R*cosf(ang)+Z*sinf(ang))*.833f+Fw*.109f;
    arm(b,hinge,palm);
    F signal=1-ramp(2.236,2.497);
    if(signal>.022f){
      V tip=palm+(R*cosf(ang)+Z*sinf(ang))*(signal*.326f);
      line(palm,tip,.057f,ink);orb(tip,.057f,ink);
    }
  }
 }else if(state==2){
  if(timeS<25.39){
    arm(b,lerp(b,hand1,.51)+R*.479+Fw*.329-Z*.092,hand1);
    // Look at the snag before taking hold. Free the elbow from the vest,
    // then let the palm lead the wrist across the corner of the slider.
    const F extend=ramp(24.316,24.724);
    V from=chest-R*.757+Fw*.249-Z*.418;
    V grip=lerp(from,hand2,extend)-R*(1.084*hit(24.315,24.522,24.723))+Z*(.236*hit(24.315,24.573,24.727));
    V joint=lerp(chest-R*1.234+Fw*.273-Z*.108,lerp(a,hand2,.51)-R*.191+Fw*.221-Z*.704,extend);
    V hinge=joint-R*(.235*hit(24.292,24.537,24.837))-Z*(.293*hit(24.31,24.587,24.84));
    penJoint(a,hinge,grip,.068,ink,-screenR,.71);
    int root=verts.size();orb(grip,.129,ink);inking(root,231,grip);
    F point=ramp(24.391,24.624);
    V end=grip+(contact-hand2)*point;
    if(point>.076f)line(grip,end,.068,ink);
    int pad=verts.size();orb(end,.068,ink);inking(pad,232,end);
    return;
  }
  if(timeS>=27.75) {
    hand1=chest+Fw*.174-R*.708-Z*.462;
    arm(a,chest+Fw*.319-R*1.146-Z*.221,hand1);
  }else arm(a,lerp(a,hand1,.47)+Fw*.469-Z*.26,hand1);
  penJoint(b,lerp(b,hand2,.52)+R*.34+Fw*.22-Z*.072,hand2,.052,ink,screenR,.91);
  int baseW=verts.size();orb(hand2,.136,ink);inking(baseW,231,hand2);
  line(hand2,contact,.068,ink);
  int pad=verts.size();orb(contact,.068,ink);inking(pad,232,contact);
 }else if(state==5){
  F point=ramp(17.938,18.231),fling=hit(17.88,18.012,18.179);
  arm(a,chest-R*1.29f+Fw*.237f-Z*.18f,chest-R*.674f+Fw*.321f-Z*.57f);
  V elbow=lerp(chest+R*1.17f+Fw*.223f-Z*.151f,chest+R*1.085f+Fw*.389f-Z*.321f,point);
  V palm=lerp(chest+R*1.458f+Fw*.236f+Z*(.548f+.133f*fling),chest+R*.826f+Fw*1.244f-Z*1.073f,point);
  arm(b,elbow,palm);
  V finger=norm(R*(.973f-1.218f*point)+Z*(.31f-1.268f*point)+Fw*(.083f+.623f*point));
  line(palm,palm+finger*.329f,.061f,ink);orb(palm+finger*.329f,.062f,ink);
 }else if(state==3){
  // An empty, expectant palm meets the bill. As the price registers,
  // bring the free hand to the cheek just after the pencil pops up.
  F offer=ramp(30.244,30.697)*(1-ramp(30.914,31.315));
  F recoil=ramp(31.888,32.167)*(1-ramp(32.763,33.148));
  F fling=hit(31.679,31.94,32.712);
  V wrist=chest+Fw*.159-R*(.677+.684*fling)+Z*(1.46*fling-.57);
  V elbow=lerp(chest+Fw*.237-R*1.194-Z*.294,chest+Fw*.218-R*1.324+Z*.061,fling);
  V cheek=stitch.H+norm(-inkR*.338-inkU*.21+N*.206)*(stitch.size*stitch.r+.062f);
  wrist=lerp(wrist,cheek,recoil)-R*(.365*4*recoil*(1-recoil));
  arm(a,lerp(elbow,chest-R*1.278+Z*.362+Fw*.306,recoil),wrist);
  V wait=chest+R*1.728+Fw*.157+Z*(.526+.173*hit(30.59,30.728,30.939));
  arm(b,lerp(chest+R*1.28-Z*.23,chest+R*1.059+Fw*.165-Z*.161,offer),lerp(hand2,wait,offer));
 }else if(state==4){
  arm(a,chest+Fw*.166-R*1.057-Z*.106,hand1);
  arm(b,chest+R*1.18-Z*.22,hand2,.053,true);
 }
}

V ponyHead;
void pony(V ground,int sign,F strain,F gait,F angle,string mood,bool hitch,F droop=0,F bill=0){
 V U=X*sign,base=ground+Z*(2.377f+.062f*abs(gait)-.194f*strain);
 V B=base+U*(.233f*strain);
 auto P=[&](F x,F z,F f=0){return B+U*x+Z*z+front*f;};
 V collar=P(1.137,.342);V n=collar+U*(.456f+strain*.505f)+Z*(.97f-.478f*strain-droop*.618f);
 V H=n+U*.424+Z*(.454f+.043f*sin(6.8f*timeS)+.071*sin(17*timeS)*strain);
 if(timeS>=30.045f){
   F nod=hit(30.517,30.872,31.224)-.59f*hit(31.248,31.574,32.19);
   H+=-Z*(.144f*nod)+U*(.113f*nod);angle-=.096f*nod;
 }
 H+=(front*.217f+U*.131f-Z*.112f)*hit(.651f,1.049f,1.832f);ponyHead=H;
 auto leg=[&](F x,F f,int direction,bool frontLeg){
  F sc=frontLeg?.87f:1.04f;f=f>0?.305f:-.305f;V top=P(x,-.438f,f);
  F phase=19.f*timeS+(direction<0?piA:0)+(frontLeg?.722f:0);
  F shift=sinf(phase)*strain;
  F rise=max(0.f,cosf(phase))*strain;
  // Stagger the tracks. The hoof returning forward clears the cloth before the other hoof slips.
  F spread=(f>0.f?-.14f:.18f)+.104f*strain*(f>0.f?-1.f:1.f);
  V foot=ground+U*(x+spread+.243f*shift-.49f*strain+(frontLeg?.126f:-.14f))+Z*(.313f*rise)+front*f;
  F bend=rise;
  if(timeS<1.39f){
    // Walk towards the carrot in four short beats. Hooves remain fixed
    // while grounded. Swing phases are staggered from hind to fore.
    F a=(frontLeg?.512f:.376f)+(f>0.f?.272f:0.f);
    F swing=sm(a,a+.304f,timeS);
    foot.x=7.338f-.897f*swing+sign*(x+spread+(frontLeg?.126f:-.14f));
    F raise=4.f*swing*(1.f-swing);
    foot.z+=.262f*raise;bend=raise;
    if(raise<.95f)ball(V{foot.x,foot.y,.079f},{.167f*sc*(1-.76f*raise),.095f,.005f},{0x162139,CEL});
  }
  if(hitch){
    // Local time since this one hoof met the cloth. Travel starts at contact, not at its current position.
    F cycle=fmodf(phase-.5f*piA+2.f*piA,2.f*piA)/19.f;
    F life=cycle/.251f;
    if(life<1 && strain>.06f){
      V stamp=ground+U*(x+spread-.247f*strain+(frontLeg?.126f:-.14f))+front*f;
      // Offset the lint from the heel so the first fragment never shows
      // through the painted upper surface of a planted hoof.
      stamp=stamp-U*.049f;
      for(int k=0;k<7;k++){
        F p=life-.023f*(k%3);if(p<=0)continue;
        F h=.117f+.236f*sq(sinf(k*2.41f+f*21));
        V c=stamp-U*(.171f+p*(.515f+.105f*k)*(.71f+strain))+front*(.071f+p*.237f*cosf(k*2.1f))+Z*(.023f+4*p*(1-p)*h*strain);
        F w=(1.f-p*p)*(.014f+.012f*(k%2))*sm(.06f,.51f,strain);
        V d=norm(-U+Z*(1.23f-2.46f*p))*w*(2.71f+k%3);
        if(w>.002f)line(c-d,c+d,w,{k%3==0?0xffdea2:k%3==1?0x89b5f2:0x5f8dd8,CEL});
      }
    }
  }
  if(hitch||(timeS>=17.5f&&timeS<19.1f)){
    F h=1.f-sm(0,.287f,rise);
    V at=V{foot.x,foot.y,.079f};
    if(h>.02f){
      V center=at-U*(.048f+.055f*strain);
      ball(center,{.154f*sc*h,.102f*h,.0045f},{0x162139,CEL});
    }
  }
  if(timeS>=30.045f){
    F a=30.795f+(frontLeg?.147f:0.f)+(f>0.f?.179f:0.f);
    F reach=sm(a,a+.308f,timeS);
    foot.x=7.584f-.772f*reach+sign*(x+spread+(frontLeg?.126f:-.14f));
    bend=4.f*reach*(1-reach);foot.z+=bend*.217f;
    if(bend<.98f)ball({foot.x,foot.y,.079f},{.17f*(1-bend),.089f,.006f},{0x14203a,CEL});
  }
  bay::tread(top,foot,U,bend,shift,strain,frontLeg,f>0,190+(frontLeg?2:0)+(f>0));
 };
 leg(-.826,-.067,1,false);leg(1.179,-.067,-1,true);
 V hook=bay::yoke(B,H,U,front,strain,droop);
 leg(-1.126,.061,-1,false);leg(.82,.061,1,true);
 if(timeS>1.018&&timeS<1.254)mood="happy";
 if(timeS>4.08&&timeS<4.42)mood="sad";
 F yaw=.086f+.183f*hit(3.172f,3.744f,4.448f)+.104f*hit(.561f,.913f,1.291f)+.18f*hit(30.334f,30.68f,31.516f)-.058f*strain;
 V bite=bay::head(H,U,front,angle,yaw,mood,strain,droop);carrotAnchor=bite;
 if(hitch){
   V a=grip+V{0,0,.029},b=hook;
   // The same pair of attachment points drives sag, a travelling tension wave and the whipping.
   V mid=lerp(a,b,.5)-Z*(.078f+.66f*(1.f-strain));
   auto point=[&](F u){
     F wave=.049f*strain*sinf(3*piA*u+timeS*28)*sinf(piA*u);
     return lerp(lerp(a,mid,u),lerp(mid,b,u),u)+Z*wave;
   };
   V prev=a;
   for(int i=1;i<=48;i++){
      F u=i/48.f;V q=point(u);
      line(prev,q,.079f,ink);
      line(prev+front*.042f,q+front*.042f,.055f,{0xfabe63});
      line(prev+front*.083f+Z*.022f,q+front*.083f+Z*.022f,.011f,{0xffe999});
      if(i%2==0)line(q+front*.094f-Z*.027f,q+front*.094f+Z*.031f-X*.034f,.0095f,{0xa45a32});
      prev=q;
   }
   for(int k=0;k<3;k++){
     V c=point(.088f+.024f*k);
     V axis=norm(point(.13f)-point(.06f));
     V side=norm(cr(axis,Z)),v=cr(axis,side);
     loop(c,side*.104f,v*.111f,.04f,ink);
     loop(c+front*.026f,side*.104f,v*.111f,.033f,{0xe69344});
   }
   loop(a,Y*.144f,Z*.186f,.038f,{0xd87137,GOLD});orb(a,.117,{0x973c22});
 }
 if(strain>.12||mood=="dumb"||mood=="sad"){
    F t=.5+.5*sin(timeS*4.3);F d=.38+.06*sin(timeS*16);
    if(strain>.51)for(int j=0;j<2;j++){
       F ph=fmodf(timeS*2.12+.532*j,1.);F w=.21*sqrtf(max(0.f,sin(ph*piA)))*sm(.51,.72,strain);
       if(w>.004)sprite("drop",H-U*(.86+1.07*ph)+Z*(.71+ph*(1.9-.29*j)-ph*ph*2.02)+front*.14,U,Z,w,w*1.27,-1.07-ph*1.23);
    }
    sprite("drop",H-U*.683+Z*(.386f-t*.571f)+front*.463,U,Z,d,d,-.25);
 }
 if(bill>.01){
   V muzzle=bite;
   // Paper wrapped around a moving horizontal cylinder, anchored at the teeth.
   V pivot=muzzle+front*.025;
   F angle=-.066+.164*shake(timeS-31.233,5);
   V r=X*cosf(angle)+Z*sinf(angle),down=X*sinf(angle)-Z*cosf(angle);
   F height=3.18f,pr=.147f,edge=height*(bill*1.178-.13);
   V normv=front;
   auto put=[&](F x,F y){
    F d=(y-.045f)*height,phi=max(0.f,(d-edge)/pr);
    V p=pivot+r*((x-.84f)*2.44)+down*(min(d,edge)+pr*sinf(phi))+front*(pr*(1-cosf(phi))+.31f*sin(6.3*d-24*timeS)*sq(y)*(1-bill));
    verts.push_back({p,normv,0xffffff,100+tex["bill"],x,y});};
   for(int j=0;j<64;++j){F v=j/64.f,w=(j+1)/64.f;if((v-.045f)*height>edge+pr*2.84)break;
    put(0,v);put(1,v);put(0,w);put(0,w);put(1,v);put(1,w);}
   if(edge<2.568f&&edge>-.16f){
    pr*=1.f-.99f*sm(2.39f,2.578f,edge);
    V a=pivot+down*edge+front*pr;
    cyl(a-r*1.946,a+r*.251,pr,pr,{0xffdea3,2});
    line(a-r*1.946+front*pr,a+r*.251+front*pr,.016,{0xbe8756,1});
   }
 }
}
#include "edit.h"
