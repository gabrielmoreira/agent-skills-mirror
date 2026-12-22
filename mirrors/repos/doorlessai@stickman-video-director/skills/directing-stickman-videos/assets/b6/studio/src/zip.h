V rail(F s,F u,F h,F side) {
 F R=2.34f, a=std::clamp((s-.46f)/R,0.f,.58f),l=s-.46f-R*a;
 F t=sinf(a),c=cosf(a),r=R+.605f-u;
 return {.46f+r*t+l*c, side*(R+.605f-r*c+l*t),h};
}
// Object id in the spare byte. Coordinates stay on the painted surface while it moves.
void inking(int first,int id,V p={},V u=X,V v=Y,int kind=-1){
 for(int i=first;i<verts.size();i++){
  auto &g=verts[i];g.color=(g.color&0xffffffu)|((unsigned)id<<24);
  g.u=dot(g.p-p,u);g.v=dot(g.p-p,v);
  if(kind>=0)g.kind=kind;
 }
}
// Continuous pressed tooth. A curved, notched silhouette shared by all views.
// Two sides of the same profile are swept in strips so concavities remain intact.
void brassTooth(V p,V u,V t,int id,Mat dye,int serial) {
 struct Stop{F x,w;};
 Stop path[]={{-.218,.045},{-.213,.079},{-.196,.104},{-.161,.116},{-.064,.116},{-.036,.108},{-.023,.089},{-.014,.069},{.006,.061},{.176,.061},{.206,.069},{.226,.087},{.233,.133},{.249,.162},{.284,.184},{.332,.19},{.64,.188},{.676,.175},{.696,.147},{.703,.109}};
 int n=sizeof(path)/sizeof(*path),first=verts.size();
 auto pt=[&](int i,int side,int r){
    F x=path[i].x,w=path[i].w;
    F z[]={.131f,.149f,.342f,.384f,.395f};
    F bevel[]={.015f,.001f,0.f,.015f,.025f};
    F wobble=.0034f*sinf(4.42f*serial+x*14+side);
    F inv=.0015f*cosf(2.33f*serial+side+4*x);
    F b=bevel[r];
    return p+u*(x+inv+b*(x<-.125f?1.f:x>.574f?-1.f:0.f))+t*((w-b*(x<-.198f?.53f:1.f))*side+wobble)+Z*z[r];
 };
 Mat surface={dye.c,13},wall={dye.c,14},lip={dye.c,15};
 for(int j=1;j<n;j++){
  for(int r:{0,4})quad(pt(j-1,-1,r),pt(j,-1,r),pt(j,1,r),pt(j-1,1,r),r?surface:wall);
  for(int sign:{-1,1})for(int r=0;r<4;r++)quad(pt(j-1,sign,r),pt(j,sign,r),pt(j,sign,r+1),pt(j-1,sign,r+1),r<2?wall:lip);
 }
 for(int j:{0,n-1})for(int r=0;r<4;r++)quad(pt(j,-1,r),pt(j,1,r),pt(j,1,r+1),pt(j,-1,r+1),r<2?wall:lip);
 inking(first,id,p,u,t);
}
V grip;
void zipper(F travel,F tilt,F lid,F mark=0){
 int view=lid>2.9?2:0;int first=verts.size();

 for(float sign:{-1.f,1.f}){
  Mat baseMetal=sign>0?Mat{0xf5b550,GOLD}:Mat{0xe68c33,GOLD};
  for(int i=-40;i<=10;i++){
   F s=i*.5f+(sign>0?.25f:0)-travel;
   V u=norm(rail(s,1,0,sign)-rail(s,0,0,sign)), t=cr(u,Z)*sign;
   Mat metal=baseMetal;
   if(i==1&&sign>0&&mark>.12)metal=Mat{0x30b8b8,STEEL};
   brassTooth(rail(s,0,0,sign),u,t,4+(i+40)*2+(sign>0?1:0),metal,i);
  }
  { // Metal top stops and the finished edge of both tapes.
    int stop=verts.size(); F s=5.827f-travel;
    V u=norm(rail(s,.97,0,sign)-rail(s,0,0,sign)),v=cr(u,Z)*sign;
    box(rail(s,.561,.274,sign),{.583,.522,.386},gold,u,v,Z,.066);
    for(F a:{-.16f,0.f,.16f})box(rail(s,.561,.47,sign)+v*a,{.408,.044,.024},sun,u,v,Z,.01);
    inking(stop,sign>0?110:111,rail(s,0,0,sign),u,v);
   }
   for(int i=-161;i<51;i++){
   F s=i*.125f-travel;
   auto P=[&](F u,F z,int j=0){return rail(s+j*.125f,u,z,sign);};
   for(int k=0;k<4;k++){
    float a[]={.57f,.795f,1.36f,1.46f,1.495f},z[]={.226f,.228f,.213f,.21f,.174f};
    int st=verts.size();
    quad(P(a[k],z[k]),P(a[k+1],z[k+1]),P(a[k+1],z[k+1],1),P(a[k],z[k],1),{k==0?0x19364d:k>1?0x215576:0x236c87,WEB});
    for(int j=st;j<verts.size();++j){
     auto &g=verts[j]; g.kind=18;g.color|=unsigned(116+(sign>0?1:0))<<24;
     g.u=i*.125f+((j-st==2||j-st==4||j-st==5)?.125f:0);
     g.v=(j-st==1||j-st==2||j-st==4)?a[k+1]:a[k];
    }
   }
   quad(P(1.495,.174),P(1.495,.028),P(1.495,.028,1),P(1.495,.174,1),{0x15324f});
   line(P(.69,.258),P(.69,.258,1),.065,{0x214864,WEB});
   line(P(1.40,.204),P(1.40,.204,1),.024,{0x173651});
   if(i==50){quad(P(.57,.224,1),P(1.495,.177,1),P(1.495,.035,1),P(.57,.067,1),{0x102744});line(P(.57,.216,1),P(1.495,.174,1),.037,{0x19364d,WEB});}
   if(!(i%2)&&i<50){
     const F wob=.011*sinf(i*7.11f),e=.158f+.012*cosf(i*1.884f);
     V A=P(1.22+wob,.228),B=rail(s+e,1.22-.32*wob,.228,sign);
     V M=lerp(A,B,.5f)+Z*.013f;
     Mat thread={0xffdfa1,19};
     bow(A,M,B,.015,thread,4);orb(A,.015,thread);orb(B,.015,thread);
     orb(A-Z*.014,.021,{0x223553,7});orb(B-Z*.014,.021,{0x223553,7});
   }
  }
 }
 // Base plate, flanged side pieces with tape slots, centre wedge, removable lid.
 Mat accent{0x7d3b21,GOLD},steel{0x60718a,STEEL},bronze{0xce7730,GOLD};
 auto edge=[](F x){F t=x-.55f;return .788f+(t>0?(t<1.25f?.255f*t*t:.3975f+.6375f*(t-1.25f)):0);};
 auto skin=[&](F z,F h,Mat m,F extra){
  for(int i=0;i<45;i++){
   F x=.15f+i*.06f,y=x+.06f;
   F a=edge(x)+extra,b=edge(y)+extra;
   if(i<4)a-=.011f*sq(4-i);if(i<3)b-=.011f*sq(3-i);
   if(i>41)a-=.016f*sq(i-41);if(i>40)b-=.016f*sq(i-40);
   for(F sig:{-1.f,1.f}){
    V A{x,sig*a,z},B{y,sig*b,z},C{x,-sig*a,z},D{y,-sig*b,z};
    quad(A,B,B+Z*h,A+Z*h,m);line(A,B,.032,m);line(A+Z*h,B+Z*h,.034,m);
    if(sig==1){quad(A,B,D,C,m);quad(A+Z*h,B+Z*h,D+Z*h,C+Z*h,m);}
    if(i==0||i==44){V E=i?B:A,H=i?D:C;quad(E,H,H+Z*h,E+Z*h,m);line(E+Z*h,H+Z*h,.032,m);}
   }
  }
 };
 int plate=verts.size(); skin(.014f,.081f,steel,.15f);inking(plate,120);
 for(F sign:{-1.f,1.f}){
  int rimStart=verts.size();
  for(int i=0;i<36;i++){
   F x=.27f+i*.065f,y=x+.065f;
   auto pt=[&](F x,F d,F z){return V{x,sign*(edge(x)+d),z};};
   for(F z:{.134f,.393f}){
    if(view==2&&z>.3f){
     V L=pt(x,.037,.328),R=pt(y,.037,.328);
     V A=pt(x,.037,.548),B=pt(y,.037,.548);
     Mat rim={0xbc5134,GOLD},trim={0xf68e4a,STEEL};
     if(timeS>=12.91&&timeS<14.75&&abs(x-2.3+1.985*(timeS-12.91))<.542)trim={0xffb349,GLOW};
     quad(A,B,R,L,rim);quad(A,B,B+Y*(sign*.113),A+Y*(sign*.113),trim);
     quad(A+Y*(sign*.113),B+Y*(sign*.113),R+Y*(sign*.113),L+Y*(sign*.113),accent);
     line(A,B,.029,trim);line(A+Y*(sign*.113),B+Y*(sign*.113),.029,accent);
     if(i==0||i==35){V p=i?B:A,q=i?R:L;quad(p,q,q+Y*(sign*.113),p+Y*(sign*.113),accent);}
     continue;
    }
    V A=pt(x,.043,z),B=pt(y,.043,z);
    line(A,B,.069,bronze);
   }
  }
  inking(rimStart,sign>0?121:122);
 }
 int separator=verts.size();
 // Y-shaped guide inside the slider.
 V H{2.73,0,.281},D{2.093,0,.281};
 for(float sign:{-1.f,1.f}){
  V L{2.73f,sign*.393f,.281f};for(float dz:{-.183f,.18f})tri(D+Z*dz,H+Z*dz,L+Z*dz,chrome);
  quad(D-Z*.183f,D+Z*.18f,L+Z*.18f,L-Z*.183f,steel);
  line(D+Z*.18f,L+Z*.18f,.019,chrome);
 }
 // A solid entry wall is also visible during the low, head-on tracking shot.
 quad(H+V{0,-.393f,-.183f},H+V{0,.393f,-.183f},H+V{0,.393f,.18f},H+V{0,-.393f,.18f},steel);
 inking(separator,123);
 for(int k=first;k<verts.size();k++)verts[k].p.x+=travel;
 first=verts.size();
 skin(.456,.045,accent,.161); skin(.513,.122,gold,.135);skin(.641,.028,{0xf3bc59,20},.037);
 inking(first,126);
 // A warm engraved lip and a highlight with tapered breaks, in the plane of the lid.
 int detail=verts.size();
 for(float sig:{1.f,-1.f}){
  auto P=[&](float x,F off=.049f){return V{x,sig*(edge(x)-off),.672f};};
  for(int j=0;j<35;j++){
    float x=.421f+.063f*j;
    line(P(x),P(x+.063f),.0095f,{0x8d4824,27});
    if((j>1&&j<9)||(j>11&&j<14)||(j>20&&j<31))
      line(P(x,.088),P(x+.063f,.088),.014f,{0xffe8a0,27});
  }
 }
 inking(detail,126);
 int tabStart=verts.size();
 V base{1.33,0,.824},end=base+V{2.52f*cosf(tilt),0,2.52f*sinf(tilt)},dx=norm(end-base),dy=norm(cr(dx,Z)),dz=cr(dy,dx);
 box({1.42,0,.725},{1.28,.57,.14},bronze,X,Y,Z,.056);
 inking(tabStart,127);tabStart=verts.size();
 for(F sign:{-1.f,1.f}){
   V p=base+dy*(.277f*sign),q=end+dy*(.439f*sign),e=norm(q-p),a=norm(cr(e,dz));
   box((p+q)*.5f,{len(q-p)+.176f,.198,.163},gold,e,a,dz,.060);
   line(p+dz*.078f+dx*.18f,q+dz*.078f-dx*.1f,.024,sun);
 }
 box(base+dx*.472f,{.79,.66,.177},gold,dx,dy,dz,.066);
 for(int i=0;i<3;i++)line(base+dx*(.57f+i*.10f)+dz*.089f-dy*.222f,base+dx*(.57f+i*.10f)+dz*.089f+dy*.222f,.014,accent);
 box(end,{.23,1.02,.192},sun,dx,dy,dz,.074);
 inking(tabStart,128,base,dx,dy);tabStart=verts.size();
 box({1.35,0,.94},{.66,.348,.43},gold,X,Y,Z,.096);
 box({1.38,0,1.139},{.47,.328,.083},sun,X,Y,Z,.039);
 for(float sign:{-1.f,1.f}){V p=base+dy*.425f*sign; cyl(p,p+dy*.05f*sign,.12,.12,accent);cyl(p+dy*.05f*sign,p+dy*.074f*sign,.086,.086,sun);}

 inking(tabStart,129);
 grip=end+X*travel;
 // The disassembled cover must not hover in the street behind a wide view.
 if(lid>=3.19f){verts.resize(first);return;}
 for(int k=first;k<verts.size();k++)verts[k].p+=V{travel,lid*lid*1.85f,lid};
}
