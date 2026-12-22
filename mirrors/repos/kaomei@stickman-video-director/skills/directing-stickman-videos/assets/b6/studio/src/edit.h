void cutcam(V focus,F dist,F azimuth,F elevation,F field,F blur=.014,F beam=.8,F roll=0,F span=10){
 V outward={sinf(azimuth)*cosf(elevation),-cosf(azimuth)*cosf(elevation),sinf(elevation)};
 lens(focus,focus+outward*dist,field,blur,beam,roll,0,span);
}
void streetReveal(V focus,F dist,F azimuth,F elevation,F field,F blur=.014,F beam=.8,F roll=0,F span=10){
 // The original jump to a high angle made the skyline race up the frame.
 // Lengthen the lens as we boom. Let the two curb lines open behind the rope.
 if(timeS>=1.39f && timeS<2.88f){
   F rise=sm(1.636f,2.793f,timeS);
   dist+=6.37f*rise;
   azimuth-=.116f*rise;
   elevation-=.199f*rise;
   focus+=V{-.221f,-.59f,.02f}*rise;
   field+=.97f*rise;
 }
 cutcam(focus,dist,azimuth,elevation,field,blur,beam,roll,span);
}
void build(F t){
 F stride=sin(19*t),jolt=shake(t-2.3,6)+shake(t-3.39,7)+shake(t-21.85,6);
 F effort=hit(1.52,2.39,3.63)+(.49f*hit(20.09,20.59,22.63)+.59f*hit(20.97,21.939,22.74));
 F jam=hit(1.47,2.21,3.48)+hit(20.53,21.78,22.94);
 F stagger=effort*stride;
 F pull=ramp(26.34,27.25),back=ramp(24.812,25.418),close=ramp(27.96,29.16);
 F slide=-.919f*back+4.22f*close; if(t>=22.27&&t<23.84)slide=-.455+.581*ramp(22.28,23.1);
 F tilt=.51+.155*jam+.018*stagger;
 if(t>=23.84)tilt=.64+.88*hit(24.725,25.351,27.87)-.224*close;
 if(t>3.3&&t<20.46)tilt=.38-.21*ramp(5.99,7.13);
 F lid=0;
 if(t>=8.4&&t<20.46)lid=3.2*ramp(8.43,9.41);
 if(t>=22.27&&t<23.84)lid=3.2;
 if(t>=11&&t<14.75) slide=-5.86f+4.435f*linear(11,14.75);
 if(t>=14.75&&t<17.5) slide=-1.425f+2.369f*ramp(14.57,17.596);
 if(t>=17.5&&t<20.46) slide=-.97f+.97*ramp(18.378,19.41);
 if(t>=25.39&&t<27.75)lid=3.2;
 F mark=ramp(14.75,14.88)*(1-ramp(17.365,17.49));
 if(t<1.39){
  // Start tight on the invitation and pull back to show the pony taking the carrot.
  F q=.977f*ramp(.555,1.087)+.023f*linear(0,1.39);
  F offer=hit(.293,.567,.865);
  F track=hit(.644,.935,1.279);
  V center={2.192f+.330f*q+.167f*offer+.026f*track,-.29f,4.085f-.221f*q-.043f*offer-.058f*track};
  F detail=1-ramp(.423,.849);
  center+=V{-.452,-.355,-.27}*detail;
  cutcam(center,17.4f-4.75f*detail-3.157f*q-.663f*offer,-.076-.104*q+.014*offer,-.166-.016*q-.011*offer,7.33-1.597*detail-.19*q-.173*offer+.09*track,.0029+.0022*(1-q),.44,-.015*track+.01*offer);
 }else if(t<2.88){
  // Rise over the harness. Keep the vanishing point between the rows of shops.
  F q=.34f*linear(1.482,2.98)+.66f*ramp(1.886,3.386)-.0082f*hit(1.894,2.365,2.59)+.009f*hit(2.414,2.636,2.88), thump=hit(1.417,1.94,2.535);
  // Lift before the pull, anticipating the strain in the harness.
  F catchup=hit(1.545,1.921,2.226);
  // Small dolly in on first impact, withdraw when the load catches.
  F preload=hit(1.556,1.878,2.172);
  F check=hit(1.78,2.143,2.647);
  F early=hit(1.372,1.649,1.902);
  F crane=.203f*linear(1.42,2.837)+.797f*ramp(1.865,2.927);
  // The view pans into the long axis of the street as the crane rises.
  F steer=.0302f*ramp(2.036,2.511)+.0153f*ramp(2.344,2.911)+.004f*ramp(2.534,2.856);
  F center=-.022f*ramp(2.141,2.748)+.183f*hit(1.795,2.325,2.92);
  F lead=.144f*ramp(2.057,2.567)-.034f*ramp(2.578,2.88);
  streetReveal({5.103f-center-.198f*q-.042f*catchup-.291f*crane+.015f*hit(2.13,2.359,2.61)-.019f*ramp(2.538,2.899)-.051f*early-.125f*preload-.223f*check,.1f+.226f*q+3.856f*crane-.214f*preload,4.387f-lead-.299f*q+.073f*thump+.142f*catchup+.267f*preload+.015f*early+.094f*check+1.51f+1.323f*crane-.547f*ramp(2.095,2.789)-.292f*ramp(2.303,2.949)+.055f*hit(2.068,2.361,2.588)-.441f*ramp(1.921,2.939)+0.112f*ramp(2.016,2.907)+.039f*ramp(2.27,2.703)+.237f*hit(1.787,2.363,2.973)+.178f*ramp(2.037,2.933)+.047f*hit(2.064,2.354,2.815)+.132f*ramp(2.31,2.722)},17.04+1.27*q-.3*preload+.31*check-.42*thump-3.865*crane,.136+.002*q-.034*crane+steer+.038f*hit(1.698,2.267,2.934),.188+.211*q-.025*thump+.224*crane,13.259-.299*q-.159*thump+.554+.916*crane-.824*preload+.414*check,.00136,.37,.013*jolt-.008f*sin(q*piA),15);
 }else if(t<4.41){
  // Finish the push on the blink. Leave the reaction clear of camera motion.
  F q=ramp(2.91,3.39),r=ramp(3.36,3.79);
  cutcam({8.72f-.336f*r,-.641f,3.282f+.052f*r+.041f*jolt},8.7-3.99*q,.218-.311*q,.123-.044*q,6.36-3.05*q+.097*jolt,.007+.011*q,.57,.059*jolt);
 }else if(t<6.23){
  F q=ramp(4.39,5.49);cutcam({1.22f,-2.54f+1.549f*q,.254f},8.-4.8*q,-.76+.831*q,.812-.36*q,5.283-3.39*q-.09*(t-5.3),.018,.49,-.08+.142*q,5);
 }else if(t<7.22){
  // Keep the eyes, the pointing hand and its target in frame before cutting in.
  F q=ramp(6.731,6.977),r=ramp(6.244,6.597);
  cutcam({1.813f+.086f*q,1.074f,1.989f+.061f*r-.093f*q},14.04-.74*r+.69*q,-.19-.043*q,.13+.033*q,6.46-.52*r+.225*q,.003,.48);
 }else if(t<11){
  F q=.16f*linear(7.215,9.21)+.84f*ramp(7.33,9.131),r=.15f*linear(9.15,11)+.85f*ramp(9.486,10.775);
  cutcam({1.416f,-.271f+.27f*q,.42f},6.512-1.048*q,-.493-1.094*q,.734+.79*q,4.97-1.433*q-.586*r,.018,.32,-.08*(1-q),6);
 }else if(t<14.75){
  // First allow the magnifier and both sets of eyes to settle. Transfer focus
  // to the two rows before rounding the corner above the separating wedge.
  F q=linear(11,14.75),p=.46f*ramp(11.593,12.216)+.54f*ramp(12.281,13.465);
  F rise=ramp(11.649,12.433), face=1-rise, read=ramp(11.048,11.593);
  F spin=.54f*ramp(12.016,12.823)+.46f*ramp(13.338,14.786);
  F dist=4.814f-1.716f*p;
  F h=3.073f-.319f*read+.123f*hit(11.59,11.83,12.208);
  V lookAt={slide+2.996f-1.603f*p,.049f-.125f*p-.133f*read*face,.31f+.219f*face};
  F el=.166f+.639f*rise+.255f*spin;
  F width=face*h+rise*(3.371f-.973f*spin);
  cutcam(lookAt,dist,1.518-2.239*spin,el,width,.018+.008*face,.39,.019-.107*spin-.036*hit(11.69,12.21,12.67),7);
  cam.fw.w+=(4.284+.901*q)*(1-ramp(11.551,11.844));
 }else if(t<17.5){
  F q=.35f*linear(14.75,18)+.65f*ramp(15.05,17.616);
  cutcam({.947f-.211f*q,.416f-.374f*q,.297f},3.1-1.33*q,-1.46-.686*q,1.396-.512*q,2.25-.911*q,.017,.22,.05,4);
 }else if(t<20.46){
  // Let the pony catch the mistake before the tailor. Follow his finger
  // down to the loop, then fly along the thread as the jaws close.
  F dip=.35f*ramp(18.221,18.753)+.65f*ramp(18.364,18.978);
  F run=ramp(18.849,19.403),peek=sm(17.536f,17.939f,t)*(1.f-sm(18.153f,18.6f,t));
  F brake=linear(19.395,20.46),stop=shake(t-19.394,13.3);
  V face={2.336f-.144f*peek,2.436f,3.033f+.245f*peek};
  V loop={1.28f,-2.373f,.184f},pin={1.158f,-.243f,.304f};
  V look=lerp(lerp(face,loop,dip),pin,run);
  cutcam(look,15.144f-1.135f*peek-11.724f*dip-1.483f*run,
   .065f-.062f*peek-.245f*dip-.478f*run-.122f*brake,
   .129f-.028f*peek+.301f*dip+.53f*run-.063f*brake,
   9.1f-1.804f*peek-6.55f*dip-1.08f*run-.131f*brake-.063f*stop,
   .002f+.013f*dip+.004f*run,.432f-.285f*dip,
   -.014f*peek+.044f*sinf(piA*dip)-.035f*sinf(piA*run)-.008f*stop,12-8*dip);
 }else if(t<22.27){
  // Contact -> reveal -> follow the taut line. Both moves keep the axis on the same side of the harness.
  F up=ramp(20.728,21.081),track=ramp(21.915,22.135),st=hit(20.48,20.73,21.064);
  V toe={7.194f+.29f*jam,-.354f,.469f-.089f*st};
  V wide={5.49f,-.08f,3.32f+.057f*stagger};
  V buckle={1.33f+2.52f*cosf(tilt),0,.824f+2.52f*sinf(tilt)};
  V target=lerp(lerp(toe,wide,up),buckle-V{.316f,.02f,.362f},track);
  cutcam(target,4.21f+14.01f*up-14.562f*track,.124f-.082f*st-.196f*up-.242f*track,.113f+.05f*up+.277f*track,
     2.144f-.293f*st+9.406f*up-9.688f*track-.118f*jolt,.009f-.007f*up+.012f*track,.53f,.022f*st-.036f*sinf(up*piA)+.019f*sinf(track*piA)+.012f*jolt,14);
 }else if(t<23.84){
  F q=ramp(22.27,23.19);cutcam({1.264f+.007f*stride,-.344f,.297f},2.592-.783*q,.789+.329*q,.916-.41*q,1.74-.596*q-.021*linear(23.02,23.84),.023,.26,-.056*jolt,3);
 }else if(t<25.39){
  F q=ramp(24.417,25.304);
  F begin=1-ramp(23.728,24.614);
  F leanIn=hit(23.909,24.524,25.038);
  F peek=hit(24.337,24.693,25.312);
  cutcam({2.25f-1.554f*q+.244f*begin+.419f*peek,-1.616f+1.762f*q,3.3f-1.014f*q-1.19f*hit(24.651,24.993,25.317)},17.82-12.565*q+1.693*begin,.012-.894*q+.146*begin-.495*peek,.154+.343*q-.048*begin+.041*leanIn,9.13-6.224*q+.742*begin-.437*leanIn,.002+.013*q,.67-.4*q,.026*q);
 }else if(t<27.75){
  F q=ramp(26.29,27.55);cutcam({1.372f-.267f*q,-.667f-2.461f*q,.372f+.705f*q},4.56+.869*q,.105+.26*q+.101*linear(25.39,27.75),1.364-.447*q,3.12+.387*q+.116*(1-ramp(25.39,26.48)),.015,.34);
 }else if(t>=28.3333&&t<29.1333){
  F q=linear(28.3333,29.1333);
  V finger={slide+1.235f+2.52f*cosf(tilt),-.28f,1.01f+2.52f*sinf(tilt)};
  cutcam(finger,4.8f+.56f*q,.818f-.86f*q,.459f+.023f*q,2.304f+.452f*q,.019f,1.031f,-.096f+.153f*q,6.82f);
 }else if(t<30.045){
  F q=ramp(27.899,29.475);
  F turn=linear(27.71,30.045);
  F settle=ramp(29.119,29.951);
  cutcam({1.281f+4.103f*q,-1.41f,3.28f+.428f*q},16.48+3.71*q-2.31*settle,-.075+.241*turn,.189-.039*q-.048*settle,8.36+2.23*q-1.189*settle,.002,.55,.014*hit(28,28.37,29.3));
 }else{
  F q=ramp(30.922,31.405),r=ramp(32.273,32.69);
  F surprise=ramp(31.909,32.126)*(1-r),follow=hit(31.882,32.164,32.475);
  V bill={3.414,-2.168,2.929},reaction={2.398,-2.28,4.874};
  V target=lerp(lerp({4.819,-2.168,3.533},bill,q),{5.136,-2.168,3.547},r);
  target=lerp(target,reaction,surprise)+Z*(.473*follow);
  F span=10.41-5.436*q+4.48*r-1.15*surprise+.51*follow;
  cutcam(target,17.92-10.35*q+11.42*r-1.25*surprise,-.109+.089*q+.121*r-.125*surprise,.115-.032*q+.047*r-.061*surprise,span,.002+.008*(q-r),.53,-.038*shake(t-31.369,6)-.054*surprise+.033*hit(32.106,32.39,32.731));
 }
 workshop();zipper(slide,tilt,lid,mark);
 if(t<9.265||(t>=17.5&&t<27.75))threadLoop(slide,pull,jam);
 // A short ink accent at contact, timed to the dry clicks in the sound mix.
 auto accentTick=[&](V center,F when,F size,F angle,int color){
   F age=t-when;if(age<-.032f||age>.246f)return;
   F e=hit(when-.032f,when+.043f,when+.246f);
   V eye=center-fwd*(size*1.64f);
   for(int i=-1;i<=1;i++){
     F a=angle+.52f*i;
     V u=screenR*cosf(a)+screenU*sinf(a),v=cr(fwd,u);
     F l=size*(.72f+.48f*e+.86f*sm(0,.235f,age));
     V S=eye+u*l;
     V H=S+u*(size*(1.34f-.5f*abs(i))*e);
     V M=lerp(S,H,.65f);
     F r=size*.162f*e;
     if(r<.00001)continue;
     tri(S,M-v*r,H,{0x40202b,12});tri(S,M+v*r,H,{0x40202b,12});
     V P=lerp(S,H,.263f)-fwd*.003f;
     V Q=lerp(S,H,.895f)-fwd*.003f;
     V R=M-fwd*.003f;
     tri(P,R-v*(r*.56f),Q,{color,12});tri(P,R+v*(r*.56f),Q,{color,12});
   }
 };
 if(t>21.91&&t<22.26)accentTick(grip+Z*.132f,22.039f,.151f,1.26f,0xffe65c);
 if(t>16.97&&t<17.32)accentTick(rail(.75f-slide,-.143f,.403f,1)+X*slide,17.04f,.127f,1.12f,0xc4ffdd);
 if(t>19.33&&t<19.71)accentTick(tip+Z*.133f,19.399f,.117f,1.84f,0xffe65c);
 if(t>26.765&&t<27.10)accentTick(tip,26.837f,.224f,.31f,0xffef9e);
 if(t>=9.32&&t<11){
   trail(9.32,10.41,slide,1,0);trail(9.32,10.41,slide,-1,.003);
 }
 if(t<1.39){
   F r=ramp(.423,1.294);pony({7.338-.897f*r,-.399,.081},-1,0,.45*sin(t*5),-.093-.239*r+.062*hit(.921,1.104,1.381),"normal",false,.221*r+.253*hit(.864,1.072,1.273));
   tailor({1.323,-.639,.081},.017+.119*r,.006+.095*r,t<.402?"smug":t<.469?"blink":"grin",{},{},0);
 }else if(t<4.41||t>=20.46&&t<22.27){
   F d=ramp(3.327,3.789)*(1-ramp(4.31,5));
   F brace=hit(1.651,2.079,2.327)+hit(20.63,20.941,21.298)+hit(21.242,21.686,22.08);
   F hop=hit(2.216,2.48,2.916)+hit(21.782,22.055,22.43);
   tailor({1.092,1.813,.084},.117+.147*brace-.208*hop+.047*stagger,.03+.036*stagger+.092*hop,t<1.78?"joy":t<2.39?"wince":t>20?"worry":"shock",{},grip,1);
   pony({6.38f+.34f*jam,-.328,.081},1,effort,stagger,-.056f+.179f*effort-.45f*d,t>3.351&&t<4.41?"dumb":jam>.37?"strain":"cross",true,d);
   splash(ponyHead+V{1.079,-.16,.796},hit(3.33,3.489,3.927));
 }else if(t>=6.23&&t<7.22){
   F r=ramp(6.64,6.921);
   tailor({.824,1.813,.084},.231-.181*r,.093-.326*r,t<6.552?"peer":t<6.644?"blink":"idea",{},grip,1);
   splash({2.563,1.69,5.677},hit(6.66,6.749,6.984));
 }else if(t>=11&&t<13.4){
   // The view down the two rails. They duck behind the seam to inspect it.
   F nod=ramp(11.038,11.479),look=ramp(11.469,11.756);
   V center={-7.48f,-1.086f+.091f*nod,1.934f-.487f*nod+.153f*look};
   F bank=.08f+.104f*nod;
   V R=Y*cosf(bank)-Z*sinf(bank),U=cr(X,R);
   seam::waistcoat(center-V{.34,.486,1.393},R,U,X,.307f,.713f,1.07f);
   Expression loupe=seam::portrait(center,R,U,X,2.526,.094f+.168f*look,-.054f-.112f*nod,0,0,0);
   V handle=seam::magnifier(loupe,look,t);
   V ponyhead={-7.13f,1.681f-.402f*ramp(11.112,11.608),2.257f-.691f*ramp(11.112,11.608)-.093f*look};
   
   arm(center+V{-.275f,-.792f,-.846f},{-6.531f,-1.898f,.316f},handle,.063f);
   V post=ponyhead+V{-.217,.933,-1.796};
   bay::loft({{post,.641,.437},{lerp(post,ponyhead,.54f)+Y*.186,.494,.39},{ponyhead+Y*.236,.338,.317}},X,bay::honey,181,.029);
   bay::head(ponyhead,-Y,X,-.105-.076*nod,.066+.237*look,t<11.397?"normal":"watch",0,0);
  }else if(t>=17.5&&t<19.1){
   F dip=ramp(17.601,17.904),nod=hit(17.811,17.999,18.213),jerk=hit(17.949,18.088,18.279);
   pony({6.021f,1.151f,.081f},-1,0,.214f*sinf(t*5),-.062f-.411f*dip+.081f*nod,t<17.641?"bored":"watch",false,.685f*dip+.148f*nod);
   tailor({.605f,3.278f,.084f},.073f-.132f*jerk+.196f*ramp(18.074,18.35),-.061f+.179f*ramp(17.718,17.939),t<17.77?"smug":t<17.978?"worry":"shock",{},{},5);
   splash({2.044f,2.425f,5.704f},hit(17.922,18.093,18.342));
  }else if(t>=23.84&&t<30.045){
   F step=sin(4*piA*close)*(1-sm(.86,1,close));
   F lean=.08+.042*hit(23.83,24.318,25.11)-.152*back+.297*close;
   V h1=lerp({3.572,-3.32,2.27},looseEnd+Z*.067,ramp(24.4,25.316));
   if(t>=25.39&&t<27.75){
    arm({-1.25,-6.61,1.73},{-.34,-4.43,1.21},h1,.059);return;
   }
   F reach=t>=27.75?1.637*(1-close):-.361;
   // The fingertip presses the outside face when reversing the slider,
   // then hooks the inner edge to zip up. Follow the rotating metal.
   V axis=X*cosf(tilt)+Z*sinf(tilt),normal=cr(-Y,axis);
   V finger=t<25.39?grip-normal*.163f-Y*.196f:grip-axis*.182f-Y*.174f;
   V wrist=t<25.39?finger-normal*.208f+axis*.302f-Y*.168f:finger-axis*.184f+normal*.343f-Y*.146f;
   tailor({2.39f-.439f*back+2.482f*close-reach,-2.78,.081},lean,.052f-.13f*close,t<24.00?"think":t<24.28?"notice":t<24.92?"focus":t<28.09?"wince":t<29.17?"smug":"joy",h1,wrist,2,1.06f*sin(4*piA*close+.62)*sin(close*piA),step,finger);
 }else if(t>=30.045){
   F q=ramp(30.804,31.437),r=ramp(31.638,32.043);
   V a={2.706,-2.124,.082};
   pony({7.584f-.772f*q,-2.026,.089},-1,0,0,-.016f-.151f*q,t<31.414?"bored":"proud",false,q*.09,q);
   tailor(a,.117-.214*r,.1f+.09f*r,t<31.19?"joy":t<31.598?"peer":t<31.76?"blink":"gulp",{},{3.96f-.374f*r,-2.21f,2.918f},3);
   splash({1.464,-2.015,5.339},hit(31.82,32.27,32.817),-1);
   accentTick({1.546,-2.344,5.32},32.119,.166,2.412,0xffef86);
 }
}
