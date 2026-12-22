// Garden store. Continuous block courses turn the corner, interlocked at the quoins.
void potting(F t){
 const size_t first=verts.size();
 unsigned keep=seed;seed=121264;
 V u=norm(V{1,-.742,0}),v=cr(Z,u),o={.919,3.55,-.032};
 auto pt=[&](F a,F b,F h){return o+u*a+v*b+Z*(h*1.113f);};
 auto bx=[&](F x,F y,F z,F l,F w,F h,Mat m){
  auto start=verts.size();
  box(pt(x,y,z),{l,w,h*1.113f},m,u,v,Z);
  if(m.kind==87){
    // Edge coordinates are local to each face, including the return.
    // Both triangles of a face receive the same continuous wash.
    constexpr int U[]={0,1,1,0,1,0},Vv[]={0,0,1,0,1,1};
    for(auto i=start;i<verts.size();++i){
      int j=(i-start)%6,plane=(i-start)/12;
      verts[i].u=plane==2?Vv[j]:U[j];
      verts[i].v=plane==2?U[j]:Vv[j];
    }
  }
 };
 Mat join={0x382d2d,2},oak={0x874a29,5},light={0xd38a45,5},shadow={0x462e28,5};
 bx(-3,.016f+2.184f,3.07,5.964,4.358,6.177,join);
 const int tint[]={0xd9cbb0,0xe3d7c3,0xe9e2ce,0xccbba6,0xe6d9be,0xe2d1b5,0xd9cdb2};
 // The mason changes courses at the lintel. Both faces share every joint.
 F base=0;
 for(int r=0;r<14;r++){
  F hi=(r+1)*(6.16f/14.f)+(r==13?0.f:.043f*sinf(2.136f*r+.669f));
  F h=hi-base,z=.5f*(hi+base);
  base=hi;
  F w=r%2?.504f:.936f,d=r%2?.978f:.438f;
  bx(-.5f*w,.5f*d,z,w,d,h-.011f,{tint[int(7*rnd())],87});
  for(int side=0;side<2;side++){
    F end=side?4.37f:6.f;
    for(F q=side?d:w;q<end-.001f;){
      F n=q+.597f+.398f*rnd();if(n>end-.318f)n=end;
      F s=.5f*(n+q),b=.011f*rnd(),l=n-q-.008f;
      Mat block={tint[int(7*rnd())],87};
      if(side)bx(-.052f+b,s,z,.118,l,h-.010f,block);
      else bx(-s,.052f-b,z,l,.118,h-.010f,block);
      q=n;
    }
  }
 }
 // Deep-set planked door and a ring of radial stones. The arch sits proud
 // of the wall so the right reveal and the return catch separate light.
 const F center=-4.296f,spring=1.984f;
 auto arch=[&](F a,F r,F y){return pt(center+r*cosf(a),y,spring+r*sinf(a)*.898f);};
 Mat joint={0x312429,2},wood={0x6a3924,5};
 bx(center,-.047,spring*.5,1.79,.045,spring,joint);
 for(int i=0;i<24;i++)tri(pt(center,-.07,spring),arch(i*piA/24,.90,-.07),arch((i+1)*piA/24,.90,-.07),joint);
 for(int j=0;j<9;j++){
   F x=(j-4)*.184f;
   auto head=[&](F q){return spring+.898f*sqrtf(.838f*.838f-q*q);};
   F l=x-.086f,r=x+.086f;
   quad(pt(center+l,-.079,.07),pt(center+r,-.079,.07),pt(center+r,-.079,head(r)),pt(center+l,-.079,head(l)),{j%3?0x683920:0x764129,5});
 }
 for(int sign:{-1,1}){
   for(int j=0;j<5;j++)bx(center+sign*1.039,-.111,(j+.5)*spring/5,.343,.26,spring/5-.014,{tint[(j+sign+4)%7],87});
   bx(center+sign*1.039,-.124,spring,.397,.295,.088,{0xac9782,87});
 }
 for(int j=0;j<13;j++){
    F a=j*piA/13+.006,b=(j+1)*piA/13-.006,r=j==6?1.328f:1.218f;
    F y=j==6?-.31f:-.237f;
    Mat archstone={tint[(j+3)%7],2};
    quad(arch(a,.86,y),arch(a,r,y),arch(b,r,y),arch(b,.86,y),archstone);
    quad(arch(a,.86,y),arch(b,.86,y),arch(b,.86,-.045),arch(a,.86,-.045),{0x867164,2});
    quad(arch(a,r,y),arch(b,r,y),arch(b,r,-.035),arch(a,r,-.035),archstone);
    line(arch(a,.86,y),arch(a,r,y),.011,joint);
 }
 for(F h:{.49f,1.663f})bx(center-.457,-.109,h,.786,.055,.073,joint);
 bx(center,-.325,.047,2.15,.697,.163,{0xad927a,87});
 orb(pt(center+.592,-.131,1.01),.083,gold);
 o=o+Z*(1.4f*1.113f);
 bx(-3,2.184,4.753,6.19,4.57,.176,shadow);
 for(int i=0;i<13;i++)bx(-.49f*i,-.021,4.697,.097,.398,.126,oak);
 bx(-3,-.198,4.814,6.56,.128,.182,oak);
 bx(.21,2.184,4.818,.129,4.778,.177,oak);
 // Close both rakes and the high end up to the underside of the pantiles.
 auto rake=[](F y){return 4.91f+.66f*(y+.31f)/4.96f;};
 for(F side:{.143f,-6.067f}){
   for(int i=0;i<17;i++){
      F a=-.115f+.273f*i,b=a+.273f;
      quad(pt(side,a,4.779),pt(side,b,4.779),pt(side,b,rake(b)),pt(side,a,rake(a)),i%2?shadow:oak);
      line(pt(side,a,4.786),pt(side,a,rake(a)),.009,shadow);
   }
   line(pt(side,-.228,rake(-.228)-.084),pt(side,4.594,rake(4.594)-.084),.059,shadow);
 }
 bx(-3,4.395,5.109,6.28,.115,.699,shadow);
 for(int i=0;i<34;i++){
    F x=.185f-.193f*i;
    Mat tile={i%3==0?0xbd5132:0xd0693b,2};
    cyl(pt(x,-.31,4.91),pt(x,4.65,5.57),.119,.112,tile,8);
 }

 // A lapis nursery pennant with a stitched seedling emblem.
 o=o-Z*(.602f*1.113f);
 F fx=-2.366f;
 cyl(pt(fx-.416,-.135,4.679),pt(fx+.416,-.135,4.679),.044,.044,shadow,9);
 auto cloth=[&](F x,F z,F dy){F loose=sat((4.676f-z)/1.627f),s=sinf(z*5.28f+1.77f*x-t*3.479f);
   return pt(fx+x*1.14f+.049f*loose*s,-.166f-loose*(.088f-.073f*s)+dy,z+.031f*s*loose);};
 for(int i=0;i<10;i++){
   F a=4.671f-.147f*i, b=a-.147f;
   for(int m:{-1,1}){
     F n=.313f*m,c=.278f*m;
     quad(cloth(n,a,0),cloth(0,a,0),cloth(0,b,0),cloth(n,b,0),{0x1b4798,2});
     quad(cloth(c,a,-.01),cloth(.91*c,a,-.01),cloth(.91*c,b,-.01),cloth(c,b,-.01),{0xffbd55,2});
   }
 }
 tri(cloth(-.313,3.201,0),cloth(.313,3.201,0),cloth(0,3.015,0),{0x1b4798,2},-v,-v,-v);
 cyl(cloth(0,3.42,-.076),cloth(0,4.09,-.076),.017,.018,{0xffdd91,2},7);
 for(int i=0;i<3;i++){
   F z=3.558+.192f*i;F s=(i==1?-1:1);
   quad(cloth(0,z,-.076),cloth(.137f*s,z+.074,-.076),cloth(.19f*s,z+.269,-.076),cloth(.035f*s,z+.171,-.076),{0xffdf8e,2});
 }
 o=o+Z*1.625f;
 F wx=-1.005f;
 bx(wx,-.081,2.725,1.22,.156,1.297,shadow);
 bx(wx,-.174,2.728,.924,.063,1.092,{0x365770,2});
 for(int i:{-1,1}){
   bx(wx+i*.507,-.202,2.724,.082,.08,1.125,oak);
   bx(wx+i*.227,-.215,2.997,.421,.02,.461,{0x8dbcce,2});
   bx(wx,-.198,2.724+i*.569,1.077,.123,.089,oak);
 }
 bx(wx,-.228,2.725,.049,.064,1.099,light);
 bx(wx,-.228,2.725,1,.064,.055,light);
 bx(wx,-.139,2.044,1.376,.443,.121,{0xb39a78,87});
 // Clay pots and two clumps of herbs sit on the sill.
 for(int i:{-1,1}){
    F x=wx+i*.331f;
    cyl(pt(x,-.269,2.108),pt(x,-.269,2.319),.08,.129,{0xc75a32,2},10);
    cyl(pt(x,-.269,2.298),pt(x,-.269,2.339),.144,.144,{0xf5894a,2},10);
    for(int j=0;j<15;j++){
     F a=j*2.4f;V b=pt(x,-.268,2.33),f=u*cosf(a)+v*sinf(a),s=cr(Z,f)*.047f;
     V c=b+f*.094f+Z*(.12f+.071f*rnd()),e=c+f*.1f+Z*(.22f*rnd()-.109f);
     quad(b,c+s,e,c-s,{j%3==0?0x467732:0x81af33,9});
    }
 }
 // Fit the shed to a one-storey garden store. Transform the complete
 // masonry, sill pots and window around the grounded front corner.
 V origin={.919,3.55,0},site={-8.646,4.51,0};
 for(size_t i=first;i<verts.size();i++)verts[i].p=site+(verts[i].p-origin)*.596f;
 seed=keep;
}
