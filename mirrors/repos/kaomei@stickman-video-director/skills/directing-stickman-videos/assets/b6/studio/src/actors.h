#include "wardrobe.h"
#include "straw.h"
// Articulated cast. Coordinate along the stage is separate from view-space yaw.
void hero(string who,string face,V foot,float size,float lean,float bend,float stride,V handL={},V handR={},F tilt=0,F phase=0,F flip=1,F look=-9,F gazeY=0,F walk=0,F blinkValue=0){
 V u=horizon(),n=cr(u,Z);
 auto L=[&](F x,F y){return foot+size*(u*x+Z*y);};
 bool girl=who=="fay",strong=who=="bruno",kit=who=="kit",pip=who=="pip";
 F brace=girl?sat((-lean-.06f)/.36f):0.f,t=timeS;
 F breath=.009*sinf(4.67*t+foot.x)+.012*abs(phase);
 // The gardener has a long straight silhouette. She folds at the knee to load the lever.
 F legExtra=freePose?(girl?.181f:0.f):girl?.181f+.126f*(1-ramp(4.04,5.27))-.13f*hit(9.26,9.97,10.48)-.167f*ramp(12.58,13.54):0;
 V hip=L(girl?lean*.063f+.061f*brace:lean*.136,.696+legExtra-bend+breath);
 V spine=Z*cosf(lean)+u*sinf(lean),axis=u*cosf(lean)-Z*sinf(lean);
 V neck=hip+size*spine*(girl?.639:.608);
 V head=neck+size*(Z*(.288*cosf(lean*.81))+u*(.30*sinf(lean*.81)));
 F angle=-lean*.59+tilt;
 if(look< -5){
   if(strong){
    look=-.68-.17*ramp(.42,.8)+1.59*ramp(2.577,2.798);
    gazeY=.35+.17*hit(.103,.404,.927)-.497*hit(.538,1.719,2.332)-.415*ramp(2.517,2.817);
   }
   if(girl){
    look=-.48-.33*ramp(3.53,4.18)+1.57*ramp(10.34,10.81)-1.43*ramp(12.36,12.708);
    gazeY=.24+.43*hit(4,5.8,10)-.51*hit(10.1,10.51,11.3)+.214*hit(11.077,11.31,11.543)-.237*hit(11.548,11.96,12.28)+.42*hit(12.21,13.2,15.23);
    angle+=-.11*hit(3.3,3.8,4.33)+.122*hit(9.21,9.91,10.35)+.153*hit(12,12.74,13.19);
   }
   if(kit){look=.44-.89*ramp(1.42,2.38)+.36*ramp(3.,3.23)+.62*ramp(12.1,13.63);gazeY=-.44;}
   if(pip)look=0;
 }
 F turn=girl&&!freePose?ramp(10.72,11.146)*(1-ramp(12.322,12.691)):0;
 F hinge=girl&&!freePose?ramp(10.68,10.83)*(1-ramp(12.68,12.83)):0;
 F w=(strong?.022:girl?.0153:.019)*size;
 for(int side:{-1,1}){
  F lift=.152*max(0.f,side*phase);
  V toe=L(.084*side+side*stride,.021+lift);
  // Each planted foot is fixed in the garden, even through the camera arc.
  F swing=0;
  // Do not let a camera turn carry her planted feet sideways.
  F planted=girl&&!freePose?ramp(8.17,8.87):0.f;
  if(planted>0){
   F x=side*.16952f,lifted=0;
   F y=-.364f-.063f*side;
   const F lane[]={-.427f,-.506f,-.506f,-.506f,-.364f,-.364f};
   const F land[]={.725f,1.277f,1.84f,2.402f,2.96048f,3.29952f};
   for(int j=side<0?0:1;j<6;j+=2){
    F f=sat(walk*6-j);
    x+=(land[j]-x)*sm(.093f,1,f);
    y+=(lane[j]-.063f*side-y)*sm(0,1,f);
    lifted+=4*f*(1-f);
   }
   swing=lifted;
   lift=.216*lifted;
   toe=lerp(toe,V{1.26f+x,y,.02184f+size*lift},planted);
  }
  V h=hip+u*(side*size*.083)+n*(size*.031);
  V knee=lerp(toe,h,.51)+u*((side*bend*.594+.042*phase+lift*.48)*size);
  if(hinge>0){
   V center=lerp(toe,h,.52);
   F forward=.043+.218*swing;
   knee=lerp(knee,center+X*forward+Z*(.023*swing),hinge);
  }
  if(girl) knee+=u*((side*.047f-.04f)*brace*size);
  if(pip){toe=V{.238f*side,-.893f,.0225f};knee={.248f*side,-.916f,.651f};}
  if(!freePose&&strong&&t<3.01){
    // The planted foot stays on its world mark. The other catches his weight,
    // then the trailing foot comes through after the sole is down.
    F f=side>0?linear(2.072,2.382):linear(2.409,2.704);
    F arc=4*f*(1-f);
    lift=(side>0?.148:.093)*arc;
    toe=V{.259f+.218f*side*size+.472f*sm(0,1,f),-.21f+.009f*side*size,.021f*size+lift};
    V delta=h-toe;
    V forward=norm(cr(norm(delta),Y));
    F fold=sqrtf(max(.0003f,.365f*.365f-dot(delta,delta)*.25f));
    knee=lerp(toe,h,.503)+forward*(fold*(side<0?.91f:.54f)+.046f*arc)-Y*(side>0?.042f:.004f);
   }
  if((girl||strong)&&lift<.031){V q=toe;q.z=freePose?foot.z+.004:.004;pebbleFoot(q,size);}
  penJoint(h,knee,toe,w,ink,u*side,.53f,F(side));
  V out=toe+u*((.038*side+.032*flip)*size);
  if(!freePose&&strong&&t<3.01)out=toe-X*((side<0?.071:.051)*size)+Z*(lift*.121);
  if(planted>0)out=lerp(out,toe+X*((.038f*side-.032f)*size),planted);
  if(hinge>0)out=lerp(out,toe+X*.077-Z*(.025*swing),turn);
  line(toe,out,w,ink);orb(out,w,ink);
 }
 F chest=look*.282f,pelvis=look*.133f;
 if(girl&&!freePose){
   chest=look*.116f-.37f*ramp(3.74,4.384)+.442f*ramp(10.7,11.21)+1.046f*turn-.584f*ramp(12.28,12.82)+.167f*phase;
   pelvis=-.337f*ramp(3.8,4.83)+1.296f*turn-.146f*phase;
 }
 if(kit&&!freePose)chest+=.244f*hit(.29,1.11,2.95)+.209*hit(11.55,12.32,13.85);
 if(!freePose&&strong&&t<3.01){chest-=.49;pelvis-=.375;}
 if(girl||kit||strong)tailored(who,hip,neck,axis,n,size,chest,pelvis);
 else sprite("cast_"+who+"body",lerp(hip,neck,.48)+n*(.018*size),u,Z,(strong?1.003:.862-.091*turn)*size,(girl?.843:.809)*size,-lean);
 V R=u*cosf(angle)+Z*sinf(angle),U=Z*cosf(angle)-u*sinf(angle),H=head+n*(.105*size);
 // Lead with the eyes, then swivel hat and jaw, with a short overshoot.
 F yaw=look*(girl?.57f:kit?.72f:strong?.55f:.441f);
 if(girl&&!freePose)yaw+=.124f*turn+.048f*hit(10.79,11.09,11.38)-.077f*hit(12.53,12.72,13.);
 if(kit&&!freePose)yaw+=.254f*hit(.48,1.25,2.83)+.214f*hit(11.81,12.39,13.38);
 F pitch=-(kit?.112f:.244f)*gazeY;
 if(kit&&!freePose)pitch+=.022f*hit(11.92,12.55,13.11);
 if(pip)yaw=pitch=0;
 V N=norm(eye-H);
 R=norm(R-N*dot(R,N));U=cr(N,R);
 F hs=(girl?.972f:strong?.918f:1.01f)*size;
 V base=H-R*(.009*hs*sinf(yaw));
 for(int side:{-1,1}){
  V a=lerp(hip,neck,.807)+axis*(side*size*(strong?.197:.153))+n*(.045*size);
  V b=side<0?handL:handR;
  F salute=0;
  if(!freePose&&girl&&side>0&&t<4.314){
   salute=1.f-ramp(3.671,4.188);
   V edge=hatRim(H-N*(.111*hs),R*cosf(yaw)-N*sinf(yaw),N*cosf(yaw)+R*sinf(yaw),U,hs,phase,pitch,1.381,.986);
   b=lerp(b,edge+hs*(R*.006-U*.014),salute)
     +size*(u*.296+n*.192)*(4*salute*(1-salute));
  }
  if(!freePose&&kit&&side>0){
   F touch=ramp(.31,.736)*(1-ramp(2.56,2.943))+ramp(11.3,12.17)*(1-ramp(13.11,13.71));
   V visor=head+size*(u*(.282*cosf(angle)-.153*sinf(angle))+Z*(.282*sinf(angle)+.153*cosf(angle))+n*.159);
   b=lerp(b,visor,touch);
  }
  if(len(b)==0)b=hip+(u*(side*(.296-stride*.42))+Z*(-.069f+.14f*phase*side)+n*.083)*size;
  F dist=len(a-b)/size;
  V diff=dist>.01?norm(b-a):Z;
  V normal=norm(cr(diff,n)+u*.0001);
  if(dot(normal,u)*side<0)normal=-normal;
  V el=lerp(a,b,.49)+size*(normal*(.066+.181*sat((.65f-dist)/.37f))+Z*(-.022)+n*.021);
  if(girl)el=lerp(a,b,.46)+size*(u*(side*(.07f+.052f*brace))+Z*(.034f*brace)+n*.053);
  if(!freePose&&girl&&side<0)el+=Z*(.081f*brace*ramp(12.37,12.68));
  if(salute>0){
   // Conserve forearm length as the hand swings down. The elbow follows a
   // pole outside the torso and falls behind the hand at the halfway point.
   V pole=u*.94-Z*.84-n*.485;
   V axis=norm(pole-diff*dot(diff,pole));
   V elbow=lerp(a,b,.498)+axis*(size*sqrtf(max(.0031f,.421f*.421f-.25f*dist*dist)));
   el=lerp(el,elbow,sm(0,.314,salute));
  }
  if(turn>0){
    a+=turn*size*(u*(-side*.103)+n*(-side*.177));
    b+=n*(-side*.121f*turn*size);
  }
  if(turn>0)el=lerp(el,lerp(a,b,.48)+u*(side*.023-.135)+Z*(-.063)+n*(.023-.064*side),turn);
  if(!freePose&&girl&&side<0){
   F park=ramp(10.052,10.367)*(1-ramp(10.921,11.126));
   el=lerp(el,hip-u*.444f+Z*.266f+n*.086f,park);
  }
  if(!freePose&&girl&&side>0&&t>10.123&&t<11.213){
    // She keeps the other hand on the plank and considers the long end.
    F think=ramp(10.126,10.401)*(1-ramp(10.804,11.204));
    F swing=4*think*(1-think);
    V chin=H-N*(.111*hs)+norm(R*(.133+.061*look)-U*.217+N*.225)*(hs*.352);
    b=lerp(b,chin,think)+size*(u*.159+n*.203)*swing;
    el=lerp(el,neck+size*(axis*.434+n*.235-Z*.229),think)+u*(size*.099*swing);
  }
  if(!freePose&&girl&&side>0){
    // With her chest turned toward the pivot, fold the arm across the
    // near side of the apron. It comes back up to her cheek on release.
    F reach=ramp(8.26,8.9)*(1-ramp(10.127,10.32))+ramp(12.404,12.679);
    a=a-u*(.072f*reach);
    V wrap=lerp(a,b,.539f)+size*(n*.194f-Z*.026f-axis*(.106f-.058f*brace));
    el=lerp(el,wrap,reach);
  }
  if(kit&&side>0)el+=u*(size*.247*sat((b.z-foot.z-1.04)/.47));
  if(!freePose&&strong&&t<3.01){
    bool nearArm=side>0;
    F loose=nearArm?(.25f*linear(2.046,2.439)+.75f*ramp(2.046,2.439)):ramp(1.994,2.198);
    F shock=nearArm?hit(2.026,2.409,2.813):hit(1.99,2.214,2.715);
    F settle=hit(2.352,2.67,2.988);
    V start=lerp(hip,neck,nearArm?.611f+.112f*ramp(.492,1.14):.862f)+X*(nearArm?.102:-.142)+Y*(nearArm?-.115:.083);
    a=lerp(start,a,loose);
    V free=hip+u*(side*(.362+.356*shock+.076*settle))+Z*(-.141+.794*shock-.065*settle)+n*(nearArm?.223:.054);
    if(nearArm && loose>0 && loose<1){
      // Sweep the lower wrist around the shoulder. Passing it through
      // the base of the arm would cause the elbow to snap across the body.
      V from=b-a,to=free-a;
      F phi=atan2f(from.z,from.x),end=atan2f(to.z,to.x);
      F ang=phi+(end-phi)*loose;
      F radius=hypotf(from.x,from.z)*(1-loose)+hypotf(to.x,to.z)*loose-.128f*sinf(piA*loose);
      b=a+V{cosf(ang)*radius,from.y*(1-loose)+to.y*loose-.093f*sinf(piA*loose),sinf(ang)*radius};
    }else if(nearArm)b=lerp(b,free,loose);
    else b=lerp(b,free,loose)+Z*(.163*sin(piA*loose));
    V dir=norm(b-a);
    V pole=lerp(Y*.95f-Z*.512f,-1.f*Z+n*(nearArm?.81:.29)+u*(.27*side*loose),loose);
    V normal=norm(pole-dir*dot(dir,pole));
    if(nearArm){
      V radial=norm(cr(Y,dir));
      F swivel=piA*(.181+.636*loose+.22*hit(.486,1.132,2.346)*(1-loose));
      normal=radial*(-cosf(swivel))-cr(dir,radial)*sinf(swivel);
    }
    F span=len(a-b);
    F half=nearArm?.485f:.385f+.06f*loose;
    F d=sqrtf(max(.003f,half*half-.25f*span*span));
    el=lerp(a,b,.497)+normal*d;
    el+=Z*(.015*hit(.498,1.36,2.08)*sinf(t*51+side))+X*(.014*hit(.46,1.42,2.05)*cosf(t*38+side));
  }
  else if(strong)el+=n*(side>0?.162f:.044f)+u*(side>0?.073f:-.014f);
  penJoint(a,el,b,w,ink,u*side,.97f+.85f*salute,F(side*2));if(!freePose&&strong&&t<3.01){
   F pressure=hit(.51,1.56,2.16),dip=pressure*sinf(t*38+side);
   V grip=b+X*(w*(.27-.21*pressure));
   orb(grip,w*(2.345+.186*pressure),ink);
   // One short thumb and a folded palm. The wrist trembles but the palm stays planted.
   V thumb=grip+Z*(w*(2.30+.14*dip))+X*(w*.95)-Y*(w*.95);
   V joint=thumb-Z*(w*.56);
   line(grip-Y*w*1.48,joint,w*1.02,ink);
   orb(joint,w*1.02,ink);
   line(joint,thumb-X*w*1.16,w*.827,ink);
   orb(thumb-X*w*1.16,w*.827,ink);
   V palm=grip-X*w*.609;
   for(int j=-1;j<=1;j++)orb(palm+Y*(w*(j*1.25))+Z*(w*(-1.75+.119*j)),w*.889,ink);
  }else orb(b,w*1.57,ink);
 }
 if(girl){
   gardenerHead(H,R,U,N,hs,yaw,pitch,phase,face,look,gazeY);
   return;
 }
 sprite("cast_"+who+"head",base,R,U,hs,hs,0,.5,.55);
 if(kit||pip){
  F az=yaw+.075;
  sprite("cast_brooch",base+hs*(R*(.309*sinf(az))+U*(.223-.04*sq(sinf(az)))+N*.022),R,U,hs*cosf(az),hs,-az*.23,.525,.3375);
 }
 if(pip)inkShell("cast_facesleep",H,R,U,N,hs,0,0,.001f,-.008,0,.947,.942);
 else{
   Expression crowd(H,R,U,N,hs,.321f,yaw,pitch,.158f);
   F joy=face=="laugh"?.51f+.48f*sin(22*t+foot.x):0.f;
   F pressure=strong&&!freePose?hit(.147,.358,.61)+hit(2.18,2.289,2.475):0;
   crowd.eyes(face,1.f-max(blinkValue,strong&&!freePose?shut(t,.369,.043):0.f),look,gazeY,pressure*8+joy*6,3*look,pressure);
   crowd.mouth(face,.52+.4*joy,.172+.81*joy+.54*pressure,2.91*look);
 }
 // Two accents of strain. The drops grow out of the temple then arc away.
 if(!freePose&&strong&&t<3.01f)for(int k=0;k<4;k++){
   F dt=t-((k<2?.522f:1.828f)+.128f*(k%2));
   if(dt<=0||dt>=.439f)continue;
   F sign=k%2?-.54f:.53f;
   V pt=H+u*(.353f+.67f*dt)+Z*(.061f+sign*.14f+(.531f+sign)*dt-2.33f*dt*dt)+N*.082f;
   V dir=norm(u*.67f+Z*(.531f+sign-4.66f*dt));
   F r=.0224f*sm(0,.064f,dt)*(1.f-sm(.19f,.439f,dt));
   if(r<.0004f)continue;
   for(int j=0;j<2;j++){
     V center=pt+N*(j*.44f*r); F rad=r*(1-.213f*j);
     Mat m={j?0x9ddfed:0x29465a,12};
     orb(center,rad,m); cyl(center,center-dir*(2.37*rad),rad,.018f*rad,m,9);
   }
   orb(pt+N*r*1.15f+Z*r*.24f,.247f*r,{0xffffff,12});
 }
 if(strong)inkShell("cast_mustache",H,R,U,N,hs,yaw,pitch,.014f,-.016,.037,.851,.86);
}
void villagers(F t){
 V u=horizon(),n=cr(u,Z);
 for(int j=0;j<3;j++){
  F q=t-j*.118;
  if(!j&&t<3.01)continue;
  // On the cut to the mechanism the onlookers make room on either side.
  F space=ramp(6.07,7.15);
  V foot=j==0?V{-.23-.211*space,2.017,0}:j==1?V{1.811-1.193*space,1.836+.265*space,0}:V{5.063+1.429*ramp(5.5,7.18),1.896,0};
  F clear=(1.f-ramp(5.47,6.98));
  foot.x+=clear*(j==1?-.54f:(j==2?1.82f:0.f));
  // Keep a clear line of sight to the witnesses during each retreat.
  // All changes of mark happen between shots or behind the insert.
  if(j==1&&t<3.01f)foot.x+=t<1.867f?1.22f:.646f;
  if(t>=3.01f&&t<5.43f)foot.x+=(j==0?.698f:(j==1?.052f:2.31f));
  if(t>=13.42f&&t<15.13f&&j<2)foot.x+=.127f;
  if(t>=15.13f&&j<2)foot.x+=1.43f;
  F sz=j==0?1.09:j==1?.926:.858;
  F laugh=hit(9.72,10.24,12.23),chuckle=sin(q*(j==1?17:22))*laugh;
  F shade=hit(10.57,11.25,12.68);
  F surprise=hit(3.19,3.64,4.93);
  F pause=hit(11.38,11.91,12.54);
  F amaze=ramp(14.36,15.03),cheer=ramp(15.88,16.17);
  F react=hit(2.02,2.5,3.23)+hit(14.31,14.9,16.22);
  F stand=.038+.04*chuckle+.078*hit(2.39,2.73,3.13)+.079*hit(15.47,15.88,16.52);
  F lean=-.175*react+.095*sin(4+3*j)+.049*chuckle-.223*hit(19.7,21.7,22.81);
  lean-=.159*hit(9.19,9.89,10.45)*(j==1);
  lean+=.18*surprise*(j==1?1:-1)+.165*pause*(j==2?-1:1);
  F look=-.81+1.56*ramp(2.85,3.58)-1.52*ramp(4.1,5.39)+1.56*ramp(8.2,9.49)-1.58*ramp(14.31,14.85);
  F disbelief=ramp(9.894,10.178)*(1-ramp(10.921,11.491));
  F gasp=ramp(14.227f+.09f*j,14.552f+.09f*j)*(1-ramp(15.372,16.061));
  if(j==1)lean+=.126*disbelief+.085*hit(10.32,10.481,10.73);
  auto pose=[&](int side){
    V o=foot+sz*(u*(side*.316)+Z*(.66-stand)+n*.108);
    V p=foot+sz*(u*(side*.129)+Z*(1.15-stand)+n*.297);
    V high=foot+sz*(u*(side*.548)+Z*(1.68+.10*sin(q*13+side))+n*.178);
    V r=lerp(o,p,react*.91+(.55+.17*chuckle)*laugh);
    // Distinct reactions. One folds an arm to his waist, another covers a laugh.
    if(j==0&&side<0)r=lerp(r,foot+sz*(u*(-.156)+Z*1.416+n*.408),.83*shade);
    if(j==1&&side>0)r=lerp(r,foot+sz*(u*.204+Z*.838+n*.266),.84*(1-react));
    if(j==2&&side<0)r=lerp(r,foot+sz*(u*(-.037)+Z*1.414+n*.401),laugh);
    // The neighbour hides a chuckle, the strongman still has his arms folded.
    if(j==0){
      V folded=foot+sz*(u*(-.13*side)+Z*(.989+.053*side)+n*(.342+.041*side));
      r=lerp(r,folded,ramp(8.26,8.78)*(1-ramp(10.487,10.976)));
    }
    if(j==1){
      if(side<0) r=lerp(r,foot+sz*(u*(.061+lean)+Z*(1.392-stand)+n*.38),disbelief);
      if(side>0) r=lerp(r,foot+sz*(u*.136+Z*.856+n*.251),disbelief);
    }
    r=lerp(r,foot+sz*(u*(side*.319+lean)+Z*(1.422-stand)+n*.302),gasp*(j==1?1.f:.83f));
    return lerp(r,high,cheer*(1-ramp(18.67,19.68)));
  };
  string f=cheer>.43?(t<19.67?"proud":"gasp"):react>.42||amaze>.4?"gasp":laugh>.3?"laugh":q<1.7?"sly":q<3.67?"doubt":j==1?"flat":"smile";
  if(j==0&&t>8.678&&t<10.49)f="doubt";
  if(gasp>.39)f="gasp";
  if(j==0&&shade>.6)f="sly";
  if(j==2&&pause>.47)f="gasp";
  F blinkValue=shut(fmodf(q+.62,3.023f),.363,.073);
  hero(j==0?"bruno":j==1?"edd":"ivy",f,foot,sz,lean,stand,.045,pose(-1),pose(1),.055*sin(q*3)+.099*chuckle,0,-1,look,.28,0,blinkValue);
 }
}
