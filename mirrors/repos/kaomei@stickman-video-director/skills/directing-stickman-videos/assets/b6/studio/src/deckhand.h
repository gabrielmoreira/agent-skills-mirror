// The sailor has his own deck-space blocking. Zero points south, pi faces the beacon.
V alongDeck(F a){return X*cosf(a)+Y*sinf(a);}
V faceDeck(F a){return X*sinf(a)-Y*cosf(a);}
// A fully rounded inked form for the skull and the bobble on his knitted cap.
void porcelain(V ctr,F r,int col,int k=32,V side=X,V up=Z,V face=-Y){
 auto at=[&](int i,int j){
   F h=piA*(F(j)/k-.5f),b=piA*i/k;
   V dir={cosf(b)*cosf(h),sinf(b)*cosf(h),sinf(h)};
   V n=side*dir.x+up*dir.z+face*dir.y;
   // Lock the entire front mask to the sphere. Taper the chin behind it.
   F u=std::clamp((.634f-dir.y)*2.47f,0.f,1.f);
   F m=(k==36?u*u*(3-2*u):0.f);
   F jaw=sm(.11f,.99f,-dir.z);
   F edge=1+m*(.039f*sq(dir.x)-.082f*jaw*jaw+.023f*dir.x*dir.z+.012f*dir.x+.018f*dir.y*dir.z-.013f*dir.z);
   V offset=side*(-.048f*jaw*m)+face*(.046f*jaw*m);
   verts.push_back({ctr+(n*edge+offset)*r,n,0xa1000000u|unsigned(col),2,0,0});
 };
 for(int j=0;j<k;++j)for(int i=0;i<2*k;++i){
   at(i,j);at(i+1,j);at(i+1,j+1);at(i+1,j+1);at(i,j+1);at(i,j);
 }
}
void woolCap(V H,V R,V U,V N,F sz,F twitch){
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
   verts.push_back({at(a,v),dir,0xa2ef3939u,2,0,0});
 };
 for(int j=0;j<s;j++){
   F a=j*(2*piA/s),b=(j+1)*(2*piA/s);
   for(int i=0;i<14;i++){
     F l=i/14.f,h=(i+1)/14.f;
     yarn(a,l);yarn(b,l);yarn(b,h);yarn(b,h);yarn(a,h);yarn(a,l);
     if(j%4==0&&i>1&&i<12)line(at(a,l),at(a,h),sz*.0058,{0x93202b,1});
   }
   // A few uneven curls peek out below the back of the cap.
   if(j>=14&&j<50){
    auto root=[&](F az,F z){z+=.008f;return H+sz*(U*(z-.008f)+rod(az)*sqrtf(.358*.358-z*z));};
    auto end=[&](F az){return .097f+.019f*cosf(11*az)+.013f*sinf(21*az);};
    V x=root(a,end(a)),y=root(b,end(b));
    quad(x,y,root(b,.192),root(a,.192),{int(0xa2925035u),2});
    line(x,y,.006*sz,ink);
    if(j==14)line(x,root(a,.161),.006*sz,ink);
    if(j==49)line(y,root(b,.161),.006*sz,ink);
   }
   auto hem=[&](F a,F h,F x){return H+sz*(U*(h+curl(a))+rod(a)*x);};
   V p=hem(a,.18,.349),q=hem(b,.18,.349),r=hem(b,.24,.346),u=hem(a,.24,.346);
   quad(p,q,r,u,{int(0xa2ee3838u),2});
   quad(p,q,hem(b,.182,.276),hem(a,.182,.276),{int(0xa2a5252fu),2});
   quad(u,r,hem(b,.24,.31),hem(a,.24,.31),{int(0xa2ff6653u),2});
   line(p,q,.0115*sz,ink);line(u,r,.010*sz,ink);
 }
 V bob=at(0,1)+U*(.018*sz)+R*(twitch*sz);
 porcelain(bob,.061f*sz,0xffefcc,12);
 sprite("cast_brooch",H+(N*.363+U*.241)*sz,R,U,sz,sz,0,.525,.3375);
}
void deckhand(F t,V foot,string face,F tilt,F glance,F nod,F shade,F wave){
 const F sz=1.105f;
 const F g=ramp(.274,.829),h=ramp(.339,1.019),p=ramp(.455,1.146);
 F angular=-piA+.003f;
 F body=-1.085f+(angular+1.085f)*h+.089f*hit(.74,1.03,1.28)-.118f*shade;
 F hips=-1.026f+(angular+1.026f)*p;
 // Kit answers the light with two blinks under one brisk salute.
 F salute=ramp(3.076,3.358)*(1-ramp(3.954,4.32));
 F answer=ramp(3.013,3.268)*(1-ramp(4.016,4.362));
 F startle=hit(12.158,12.31,12.634)+hit(12.799,12.973,13.435);
 // The two glints drive a short recoil, then a delayed shift of weight.
 F brace=.72f*hit(12.154,12.365,12.708)+hit(12.786,13.041,13.61);
 F guard=ramp(12.109,12.388)*(1-ramp(13.222,13.637));
 F blink=hit(3.12,3.47,3.95);
 F roll=.123*(1-ramp(.04,.375))+.037*sinf(t*3.13)-.066*shade+.065*hit(.3,.58,1.03)-.057*wave-.077*answer+.114*startle;
 F hang=.046*hit(.22,.44,.83)+.027*hit(.79,1.,1.27);
 F chin=-1.137f+.33f*(1-ramp(.045,.28))+(angular+1.137f)*g+.087*hit(.5,.8,1.07)+.08*glance-.109*answer+.127*startle;
 F pitch=.328f*(1-g)-.511f*(1-ramp(.035,.29))+.195*g+.104f*hit(3.426,3.575,3.723)+.089f*hit(3.82,3.963,4.214)-.142*blink+.011*shade-.067*nod+.107*startle+.055*sinf(t*3.72);
 V u=alongDeck(body),n=faceDeck(body);
 // Plant the forward foot before lifting the heel of the trailing foot.
 const V stride={.463f,-.152f,0};
 V hip=foot+X*(.463*ramp(.47,1.133))-Y*(.152*ramp(.542,1.159)+.117*(1-ramp(.542,1.159)))+Z*((.672-hang-.049*nod+.013*sin(4.7*t))*sz)+alongDeck(hips)*(sz*.064*sin(p*piA*2));
 hip+=(alongDeck(hips)*.088-Z*.07-faceDeck(hips)*.041)*(sz*brace);
 V spine=Z*cosf(roll)+u*sinf(roll),axis=u*cosf(roll)-Z*sinf(roll);
 V neck=hip+norm(spine+n*(.103*nod-.101*startle))*(.614*sz);
 for(int side:{-1,1}){
   F progress=side>0?ramp(.341,.73):ramp(.736,1.158),step=4*progress*(1-progress);
   F toeAz=-1.029+(angular+1.029)*progress;
   V toe=foot+stride*progress-Y*(.117*(1-progress))+(alongDeck(toeAz)*(.146*side)+Z*(.0292+.112*step)+faceDeck(toeAz)*(.076*step*side))*sz;
   V thigh=hip+alongDeck(hips)*(.081f*side*sz);
   V k=lerp(thigh,toe,.495)+faceDeck(hips)*sz*(.043+.104*step+.043*nod)+alongDeck(hips)*(.023*side*sz);
   k+=(faceDeck(hips)*.075+alongDeck(hips)*(side>0?.112:-.088))*(brace*sz);
   V end=toe+(alongDeck(toeAz)*(.05*side)+faceDeck(toeAz)*.039)*sz;
   F w=.0165*sz;
   V touch=lerp(toe,end,.47f);
   touch.z=foot.z+.016f;
   if(step<.67f)ball(touch,{.062f*(1-1.41f*step),.034f*(1-1.41f*step),.0024f},{0x844825,5});
   penJoint(thigh,k,toe,w,ink,alongDeck(hips)*side,.39f);orb(toe,w,ink);line(toe,end,w,ink);orb(end,w,ink);
 }
 tailored("kit",hip+n*.09,neck+n*.09,axis,n,sz*.892,0,hips-body);
 V right=alongDeck(chin),front=faceDeck(chin);
 V A=right*cosf(tilt)+Z*sinf(tilt),top=Z*cosf(tilt)-right*sinf(tilt);
 V N=front*cosf(pitch)+top*sinf(pitch),B=top*cosf(pitch)-front*sinf(pitch);
 const F head=sz*.796f;
 V H=neck+(Z*.262+right*(.038*roll)-A*(.049*tilt)+front*.042)*sz;
 porcelain(H,.332f*head,0xfffcf9,36,A,B,N);
 woolCap(H,A,B,N,head,.032f*shake(t-.74f,6)+.015f*sin(t*4.8)+.053f*shake(t-3.454f,9)+.068f*shake(t-3.856f,8));
 // The sailor answers with two brisk flashes. His smile outlasts the lids.
 Expression sailor(H,A,B,N,head,.332f,0,-.077f+.066f*shade);
 F lids=shut(t,.1167f,.056f)+shut(t,3.383f,.071f)+shut(t,3.77f,.081f)+shut(t,13.025f,.081f);
 F joy=hit(3.31,3.52,3.76)+hit(3.704,3.927,4.47);
 F brow=hit(.086,.25,.47)+hit(3.006,3.137,3.312)+hit(3.368,3.532,3.736)+hit(3.721,3.94,4.194)+hit(12.408,12.521,12.97);
 F dart=.55f*(1-ramp(.035,.193))-.969f*hit(.102,.273,.541)-.61f*hit(2.962,3.12,3.339)+.61f*hit(12.225,12.44,12.749)-.827f*hit(12.771,12.965,13.323);
 string lookMood=t>=3.01&&t<3.93?"sly":face;
 sailor.eyes(lookMood,1-lids,std::clamp(glance+dart,-1.f,1.f),-.477f-.46f*brow,3.f*brow-3*lids+4.8f*startle,4.2f*joy+2*shade,joy);
 sailor.mouth(lookMood,.18+joy*.798+.24f*nod+.64*startle,.4+.5*brow+.46*startle,4*joy-2.f*glance);
 for(int s:{-1,1}){
    V a=lerp(hip,neck,.812)+axis*(.149*sz*s)+n*.032;
    V wrist=hip+sz*(u*(s*(.303+.039*nod+.043*hang))+n*(.142+.094*s*sinf(h*piA))+Z*(-.052+.076*shade));
    V el=lerp(a,wrist,.55)+u*(.055*sz*s)-n*.065;
    if(s>0){
      wrist+=u*(.073*shade)+n*(-.159*shade);
      el+=u*(.092*shade)+n*(-.105*shade);
    }
    if(s<0){
      F contact=ramp(.385,.819)*(1-ramp(2.505,2.977))+ramp(11.335,12.141)*(1-ramp(13.1,13.663));
      V visor=H+head*(A*(-.349)+B*.164+N*.079);
      wrist=lerp(wrist,visor,contact);
      wrist=lerp(wrist,neck+sz*(u*(-.533+.152*sin(t*12))+Z*(.39+.065*cos(t*12))+n*.174),wave);
      el=lerp(el,neck+sz*(u*(-.552)+n*.109-Z*.054),contact);
      el=lerp(el,neck+sz*(u*(-.437)+n*.107-Z*.071),wave);
    }
    if(s>0){
      F held=1-ramp(.271,.524);
      V grip=holdWheel(foot,t);
      wrist=lerp(wrist,grip,held)+Z*(.215*hit(.269,.39,.649))+X*(.058*hit(.304,.503,.77))+Y*(.166*hit(.265,.388,.504))+(Y*.196-X*.108+Z*.083)*hit(.459,.632,.849)+(-X*.237+Z*.174+Y*.103)*hit(.265,.436,.601);
      el=lerp(el,lerp(a,grip,.49)+V{-.121f,.099f,-.158f},held)-X*(.197*hit(.278,.419,.573))+(X*.053-Y*.111)*hit(.44,.61,.819);
    }
    if(s<0 && salute>0){
      // A curved sweep keeps the wrist outside the cheek on the return.
      V brim=H+head*(-A*.327+B*.208+N*.149);
      F arc=4*salute*(1-salute),flick=hit(3.949,4.063,4.223);
      wrist=lerp(wrist,brim,salute)+sz*((-u*.211+n*.159)*arc+(-u*.083+Z*.19)*flick);
      el=lerp(el,neck+sz*(-u*.502-Z*.018+n*.059),salute)-u*(.042*arc*sz);
    }
    if(s>0){
      wrist=lerp(wrist,hip+sz*(axis*.186+n*.173+Z*.128),answer);
      el=lerp(el,hip+sz*(u*.416+n*.115+Z*.264),answer);
      wrist=lerp(wrist,neck+sz*(u*(.107+.064*startle)+n*.264-Z*(.219-.107*startle)),guard);
      el=lerp(el,neck+sz*(u*(.327+.083*startle+.053*brace)+n*.112-Z*.381),guard);
    }
    F w=sz*.0155f;
    if(s>0&&t<.523){
      F hold=1-ramp(.271,.524);
      // Lower thumb follows the rotating spindle and opens as he releases.
      V pad=wrist+steeringDirection(t,1)*(.031*hold);
      orb(wrist,.047*hold,ink);orb(pad,.036*hold,ink);
      V thumb=wrist+X*(.023*hold)+steeringDirection(t,3)*(.047*hold);
      if(hold>.0001)line(wrist,thumb,.022*hold,ink);
      orb(thumb,.023*hold,ink);
    }
    penJoint(a,el,wrist,w,ink,u*s,1.09f);orb(wrist,sz*.019f*1.61,ink);
 }
}
