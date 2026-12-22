// Garden entrance at the edge of the path, seen obliquely on the approach.
void arbor(F t){
 unsigned keep=seed;seed=14247;
 // Fit the gate between orchard posts 2 and 4 and keep the crest below
 // the gardener's face, even as the camera lowers during the walk.
 V left={2.748f,3.82f+.12f*sinf(2*1.44f),0},right={5.376f,3.82f+.12f*sinf(4*1.44f),0};
 V u=norm(right-left),v=cr(Z,u),o=(left+right)*.5f-v*.057f;
 auto pt=[&](F a,F b,F c){return o+u*a+v*b+Z*c;};
 Mat oak={0xa46436,WOOD},pine={0xe3af6a,WOOD},bark={0x744425,WOOD};
 auto beam=[&](F x,F y,F z,F l,F w,F h,Mat wood){box(pt(x,y,z),{l,w,h},wood,u,v,Z);};
 for(int j:{-1,1}){
   F x=1.167f*j;
   beam(x,0,.495,.094,.088,.939,oak);
   beam(x,-.046,.493,.018,.007,.901,pine);
   beam(x,0,.945,.122,.115,.069,pine);
   for(float z:{.253f,.718f})orb(pt(x,-.054,z),.016,ink);
 }
 for(F z:{.197f,.713f}){
   beam(0,.044,z,2.36,.059,.096,oak);
   beam(0,.012,z+.042,2.33,.01,.012,pine);
   line(pt(-1.32,-.016,z),pt(-1.07,-.067,z),.021,{0x514247,4});
 }
 line(pt(-1.14,.021,.214),pt(1.148,.021,.7),.04,bark);
 for(int i=-5;i<=5;i++){
    F x=i*.197f;
    F z=.836f+.137f*x*x+.027f*sinf(i*9.521f);
    beam(x,-.013,.5f*(z+.091f),.128,.053,z-.091,{i%3?0xbc8250:0xc88c51,WOOD});
    beam(x-.054,-.042,.5f*(z+.102f),.011,.005,z-.104,pine);
    quad(pt(x-.064,-.039,z),pt(x,-.039,z+.071),pt(x+.064,-.039,z),pt(x,-.039,z-.03),pine);
    for(F h:{.197f,.713f})orb(pt(x,-.044,h),.012,bark);
 }
 beam(1.18,-.059,.756,.339,.025,.057,{0x453333,4});
 orb(pt(1.072,-.075,.757),.031,{0xf2ad5c,4});
 // Winding climbers follow both front posts. Leaves are tapered, folded and rooted.
 for(int j:{-1,1}){
  auto vine=[&](F s){
   F a=sm(.67f,1.113f,s);
   return pt((1.14f+.083f*cosf(s*14+j)-.617f*a)*j,-.066f+.044f*sinf(14*s+j),1.188f*s-.416f*a+.065f*cosf(21*s));
  };
  for(int k=1;k<=26;k++){
    V b=vine(k/26.f);
    line(vine((k-1)/26.f),b,.013,{0x43712b,2});
    for(int n=0;n<4;n++){
      F th=6.28*rnd()+.15f*sinf(3.32f*t+1.13*b.z+float(n));
      V d=u*cosf(th)+Z*sinf(th),r=cr(v,d);
      F l=.052+.086*rnd();
      V m=b+d*(l*.578f)-v*(.041*rnd()),e=b+d*l-v*.058f-Z*.037f;
      int leaf[]={0x468731,0x639a39,0x428b49,0xa2c837,0x487832};
      V axis=r*(l*.392f);
      quad(b,m+axis,e,m-v*.022f,{leaf[(k+2*n)%5],9});
      quad(b,m-axis,e,m-v*.022f,{leaf[(k+n+1)%5],9});
      if(n==0&&(k%7==3||(k>21&&k%4==1))){
       V f=m-v*.111;
       line(b,f,.006,{0x366e29,2});
       for(int h=0;h<5;h++){
        F a=1.2566*h;
        V g=u*cosf(a)+Z*sinf(a);
        V w=cr(v,g);
        quad(f,f+g*.052+w*.036,f+g*.078-v*.014,f+g*.052-w*.036,{k%7>=4?0xf15d39:0xf6901b,2});
       }
       orb(f-v*.008,.022,{0xffe37c,2});
      }
    }
  }
 }
 // A real spade with a small D grip left against the post.
 V A=pt(-1.595,-.211,.012),axis=norm(pt(-1.19,-.124,1.58)-A),side=norm(cr(v,axis));
 auto at=[&](F x,F z){return A+axis*z+side*x;};
 quad(A,at(.116,.094),at(.107,.318),at(-.107,.318),{0x91a8af,4});
 tri(A,at(-.107,.318),at(-.116,.094),{0x60728a,4});
 line(at(0,.19),at(0,.443),.034,{0x384550,4});
 line(at(0,.388),at(0,1.391),.027,pine);
 for(int j:{1,-1})line(at(0,1.387),at(.095*j,1.532),.019,bark);
 line(at(-.102,1.525),at(.102,1.525),.026,pine);
 seed=keep;
}
