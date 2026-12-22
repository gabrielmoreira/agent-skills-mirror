// Set measured in the same world units as the zipper. The needle bar and
// presser foot cast their own shadows, and remain in place as cameras change.
void pebble(V,V,Mat,int,int,F);
// A rising street, with a bend beyond the last awning. Every door, gutter
// and window shares the gradient so the curb stays attached under a pan.
#include "greenway.h"
void highStreet(){
 const bool dusk=timeS>=20.46f;
 auto mid=[](F y){return 2.87f+.244f*sinf(.26f*y-.971f)-.037f*(y-14);};
 auto road=[](F y){return -.186f+.117f*(y-6.2f)+.065f*sinf(.4f*y)+.022f*sm(12,20,y)*(y-14);};
 // The carriageway widens towards the shop. Keep carts, homes and
 // walkways rigid, moving their anchors with the widening curb.
 auto flare=[](F y){return 2.51f*(1.f-sm(20.5f,33.f,y));};
 auto point=[&](F y,F x,F z){
   F offset=x+max(-1.f,min(1.f,x/3.667f))*flare(y);
   return V{mid(y)+offset,y,road(y)+z};
 };
 for(int i=0;i<73;i++){
   F y=6.1f+i*.391f, yy=y+.391f;
   auto band=[&](F x,F w,F z,int hue){
     quad(point(y,x,z),point(y,x+w,z),point(yy,x+w,z),point(yy,x,z),{hue,80});
   };
   band(-6.13,12.26,0,0xe8ae58);
   for(int side:{1,-1}){
     band(3.696f*side,1.76f*side,.032,0xbe875a);
     band(3.756f*side,1.54f*side,.045,0xdec095);
     if(i%4!=2)band(3.806f*side,.077f*side,.059,0xffe2ac);
     // Wheel tracks are painted on the road itself at the van's true axle
     // width. Separate ribbons would slip laterally as the street widens.
     F x=side*(.12f+2.77f*fabsf(sinf(13.f*i+.387f*sin(i*7))*cos(i*12.f)));
     tri(point(y,x,.017),point(y,x+.073f,.017),point(yy,x+.12f,.017),{0xe1b164,80});
   }
 }
 // Painted facades with eaves, pitched tile roofs and striped cloth blinds.
 int plaster[]={0xffdb96,0xb75558,0xf0e6ce,0x89b3d2,0x956b84};
 int tiles[]={0x2e6284,0x96404c,0x3b5983,0xa1493c,0x56475b};
 for(int side:{1,-1})for(int j=0;j<5;j++){
   F y=11.83f+3.85f*j+(side>0?1.11f:0);
   F height=(5.06f+1.035f*cosf(j*3.9f+side*.6f))*(1.f-.076f*j);
   // A tall painted false front on the bookbinder and the milliner.
   const bool front=(side>0 ? j==0 || j==3 : j==1 || j==2 || j==4);
   height+=(front ? (side>0 ? 1.085f : .63f) : -.116f);
   F floor=road(y)-.164f;
   F x=mid(y)+side*(4.94f+flare(y)+.236f*sinf(j*2.08f+.832f*side));
   int k=(j+(side==1?1:3))%5;
   auto pt=[&](F u,F v,F z){return V{x+side*u,y+v,floor+z};};
   auto block=[&](F u,F v,F z,F a,F b,F c,int paint,int mode=81){
      box(pt(u,v,z),{a,b,c},{paint,mode});
   };
   int dark=0x49384c;
   block(1.87f,0,(height-1.f)*.5f,3.74f,3.82f,height+1,plaster[k]);
   block(1.865f,-1.922f,height-.151f,3.9f,.069f,.19f,dark);
   if(front){
     const int trim=k%2?0x244353:0x693939, stripe=0xffdf9b;
     block(1.87,0,height-.012,3.91,3.88,.22,tiles[k]);
     // Twin returns face the road. The sign moulding wraps around the corner.
     for(int i=0;i<3;i++){
       F e=height+.102+i*.234;
       F w=3.89f-(i?i*.982f:0.f);
       block(1.87,-1.846,e,w,.216,.238,plaster[k]);
       block(1.87,-1.887,e+.093,w+.043,.309,.081,trim);
       block(.051,0,e,.202,w,.238,plaster[k]);
       block(.012,0,e+.093,.257,w+.036,.081,trim);
     }
     for(int i=0;i<12;i++){
       F a=.11+i*.319;
       block(a,-2.001,height-.196,.129,.18,.181,trim);
       block(-.051,a-1.87,height-.208,.154,.118,.187,trim);
     }
     block(1.87,-1.982,height-.354,3.922,.184,.134,trim);
     block(1.87,-2.027,height-.326,3.94,.14,.039,stripe);
     block(1.87,-1.987,height*.313,3.923,.25,.174,trim);
     block(1.87,-2.134,height*.314,3.937,.082,.059,stripe);
     for(int side:{-1,1}){
       F u=1.87+1.809*side;
       block(u,-1.943,height*.5,.124,.101,height,trim);
       block(u,-1.974,height*.284,.214,.177,.194,stripe);
       block(u,-1.974,height*.921,.207,.188,.165,stripe);
       for(int h=0;h<6;h++)block(u,-1.996,.16+h*.267,.151,.137,.087,plaster[k]);
       block(1.87+.885*side,-1.969,height*.174,.826,.087,height*.205,trim);
       for(int j=0;j<3;j++)block(1.87+.885*side+(j-1)*.241,-2.021,height*.177,.211,.036,height*.169,dusk?0xffc55f:0x305b6a,dusk?11:81);
     }
     // A long transom sits behind the fabric awning.
     int panes=j==0?3:(j==3?2:4);
     F pitch=3.45f/panes;
     for(int j=0;j<panes;j++){
       F v=(j-.5f*(panes-1))*pitch;F z=height*.809;
       block(-.05,v,z,.141,pitch-.105,height*.168,trim);
       block(-.139,v,z,.061,pitch-.237,height*.144,dusk?(j%3==1?0x40506d:j%3==0?0xef9558:0xffc169):0x48616a,dusk&&j%3!=1?11:81);
       block(-.171,v,z,.049,.048,height*.153,stripe);
       block(-.171,v,z+.092,.05,pitch-.154,.047,stripe);
     }
     block(-.071,0,height*.707,.261,3.827,.139,trim);
     block(-.079,0,height*.72,.314,3.854,.057,stripe);
   }else{
   for(int edge:{1,-1}){
     F a=1.87f+edge*2.23f;
     quad(pt(a,-2.141,height-.065f),pt(a,2.129,height-.065f),pt(1.87,2.129,height+1.38),pt(1.87,-2.141,height+1.38),{tiles[k],82});
     line(pt(a,-2.141,height-.065f),pt(1.87,-2.141,height+1.38),.056,{dark,81});
     line(pt(a,-2.141,height-.082f),pt(a,2.129,height-.082f),.072,{dark,81});
     if(edge<0)tri(pt(-.262,-1.917,height-.099),pt(3.987,-1.917,height-.099),pt(1.87,-1.917,height+1.37),{plaster[k],81});
   }
   block(2.87f,.85,height+.996,.48,.455,1.72,0x955846);
   block(2.87f,.85,height+1.811,.58,.59,.14,0x73403c);
   }
   if(front||j==0)for(F a:{.871f+.156f*cosf(k*1.79f),2.72f+.151f*sinf(k*3.74f)}){
     bool bright=dusk&&(a<1.3f?j!=1:k!=2&&k!=4);
     // Cool, unoccupied upper room on the near shop. The other lamp is left on.
     if(j==0 && side>0 && a>1.3f)bright=false;
     // Two fanlights on the silk shop. Put the stone trim, shutters and
     // curtains in facade space, so the glass stays registered under a dolly.
     if(j==0 && side>0){
       F foot=height*.391f,spring=height*.724f;
       int tint=bright?0xffc269:(dusk?0x283455:0x36526a);
       int frame=0x723f3a,stone=0xffce84;
       F h=spring-foot;
       auto pane=[&](F u,F v,F z){return pt(a+u,v,z);};
       block(a,-1.947,foot+h*.5,1.188,.064,h+.105,dark);
       block(a,-1.998,foot+h*.5,.919,.05,h,tint,bright?11:81);
       auto arc=[&](F r,F angle,F y){return pane(r*cosf(angle),y,spring+r*sinf(angle));};
       for(int i=0;i<16;++i){
         F b=piA*i/16.f,c=piA*(i+1)/16.f;
         tri(pane(0,-2.018,spring),arc(.52,b,-2.018),arc(.52,c,-2.018),{tint,bright?11:81});
         quad(arc(.453,b,-2.03),arc(.598,b,-2.03),arc(.598,c,-2.03),arc(.453,c,-2.03),{dark,81});
         quad(arc(.511,b,-2.05),arc(.583,b,-2.05),arc(.583,c,-2.05),arc(.511,c,-2.05),{stone,81});
         if(i>0&&i%4==0)line(pane(0,-2.038,spring),arc(.46,b,-2.038),.023,{frame,81});
       }
       quad(pane(-.067,-2.063,spring+.423),pane(.065,-2.063,spring+.423),
            pane(.1,-2.063,spring+.637),pane(-.108,-2.063,spring+.637),{0xffdf95,81});
       for(int sign:{-1,1}){
         F s=sign;
         block(a+s*.541,-2.014,foot+.5*h,.084,.092,h,stone);
         F lip=(sign==1?.16f:.067f)+(a>1.3?.048f:0.f);
         F tie=foot+.364f*h;
         quad(pane(s*.457,-2.031,spring),pane(s*lip,-2.031,spring),pane(s*.348,-2.031,tie),
              pane(s*.457,-2.031,tie),{bright?0xcc5840:0x83354a,81});
         tri(pane(s*.457,-2.031,tie+.49),pane(s*.225,-2.031,foot),pane(s*.457,-2.031,foot),{bright?0xbb463a:0x823849,81});
         block(a+s*.409,-2.055,tie,.134,.036,.06,stone);
       }
       if(!dusk){
         F z=foot+(a<1.3?.544f:.416f)*h;
         V start=pane(-.29,-2.042,z-.144),end=pane(.251,-2.042,z+.19);
         quad(start,end,end+Z*.147,start+Z*.14,{0x769eae,81});
         line(start-Z*.084,end-Z*.099,.018,{0xc0d6c2,81});
       }
       block(a,-2.061,foot+.5*h,.065,.035,h,frame);
       block(a,-2.067,spring,1.218,.074,.084,stone);
       block(a,-2.062,foot+h*.425,.957,.045,.063,frame);
       block(a,-2.013,foot-.059,1.389,.29,.126,stone);
       block(a,-2.012,foot-.154,1.263,.218,.068,dark);
       continue;
     }
     block(a,-1.944,height*.61,.865,.063,height*.45,dark);
     block(a,-1.984,height*.61,.68,.042,height*.389,bright?(j%2?0xef9356:0xffcb73):(dusk?0x425070:0x49667a),bright?11:81);
     block(a,-2.013,height*.61,.065,.042,height*.423,0x875845);
     block(a,-2.013,height*.61,.764,.042,.077,0x875845);
     block(a,-1.99,height*.365,.996,.252,.097,0xffdb9a);
     // Broken reflections placed on the window pane in local coordinates.
     if(!bright){
       F dir=(k%2?1.f:-1.f);
       for(int q:{-1,1}){
         F z=height*(q>0?.713f:.506f);
         V lo=pt(a-.26f*dir,-2.011f,z-.022f),hi=pt(a-.103f*dir,-2.011f,z+.119f);
         quad(lo,hi,hi+X*(.089f*side*dir),lo+X*(.108f*side*dir),{0x92b8be,81});
       }
     }
     if(j==0||k==4){
       // Ink under the sill and a bracket shadow on the plaster.
       line(pt(a-.517,-2.065,height*.353),pt(a+.43,-2.066,height*.351),.023,{dark,81});
       for(F sign:{-1.f,1.f})
        line(pt(a+.36*sign,-1.95,height*.312),pt(a+.36*sign,-2.072,height*.358),.038,{0x864e3b,81});
     }
   }
   int bays=(j==0&&side==1)||j==3?2:3;
   const F span=3.552f/bays;
   for(int b=0;b<bays;b++){
     F v=-1.776f+(b+.5f)*span;
     block(-.03,v,height*.398,.106,.813*span,height*.699,dark);
     bool light=dusk&&(v>0?j%2:k%3);
     block(-.092,v,height*.481,.04,.64*span,height*.462,light?(k%2?0xffcd75:0xf6a854):0x22495c,light?11:81);
     if(b==0||bays==2)block(-.119,v,height*.5,.048,.069,height*.472,(k%2?0x774439:0x3d4b61));
     block(-.118,v,height*.597,.057,.684*span,.065,(k%2?0x774439:0x3d4b61));
     if(b==1 || j==2)block(-.118,v,height*.56,.054,.673*span,.047,0xffdfa8);
     if(!light){
        F u=height*.447;
        V low=pt(-.122,v-.27f*span,u), hi=pt(-.122,v+.19f*span,u+height*.092f);
        quad(low,hi,hi+Z*.164f,low+Z*.132f,{0x60859c,81});
        line(low+Z*.226,hi+Z*.239,.016,{0xb1c5c6,81});
     }
     block(-.128,v,height*.246,.264,span*.862,.123,(k%2?0x774439:0x3d4b61));

   }
   // Stepped cornices, an attic vent, different shutter widths and a
   // shadowed shop entrance on the nearer end wall.
   int wood=k%2?0x633f3a:0x30525b;
   block(.017,0,height-.29,.256,3.82,.174,wood);
   block(.012,0,height-.417,.18,3.82,.069,0xf3d9ac);
   block(1.89,-1.956,.29,3.701,.106,.391,wood);
   block(1.87,-1.983,.906,.631,.148,1.821,wood);
   block(1.87,-2.082,1.284,.452,.049,.665,dusk?0xffc66b:0x395461,dusk?11:81);
   block(1.87,-2.093,1.266,.46,.046,.045,0xe5b87c);
   block(1.87,-2.061,1.892,.877,.244,.114,0x663e39);
   if(front){
     block(1.87,-1.98,height+.256,1.06,.14,.321,dark);
     block(1.87,-2.066,height+.251,.961,.087,.227,0xe5b87c);
   }else if(k%2){
     block(1.87,-1.95,height+.422,.72,.103,.577,wood);
     for(int i=0;i<4;i++)block(1.87,-2.019,height+.242+i*.113,.65,.068,.047,0xe6b57c);
   }else{
     cyl(pt(1.87,-1.955,height+.384),pt(1.87,-2.03,height+.384),.334,.329,{wood,81},16);
     cyl(pt(1.87,-2.031,height+.384),pt(1.87,-2.051,height+.384),.244,.227,{dusk?0xffbf51:0x8bc4c2,dusk?11:81},16);
     block(1.87,-2.069,height+.384,.477,.03,.052,wood);
   }
   if(front||j==0)for(F a:{.871f+.156f*cosf(k*1.79f),2.72f+.151f*sinf(k*3.74f)}){
     if(j==0 && side>0)continue;
     if(j==0){
       // Short paint-worn louvres on the shop opposite.
       F blind=height*(a>1.3f?.705f:.617f);
       block(a,-2.059,(height*.803+blind)/2,.692,.043,height*.803-blind,0xd09259);
       block(a,-2.082,blind,.774,.049,.061,0xffdb94);
     }
     for(int sign:{-1,1}){
       F off=a+sign*.573f;
       block(off,-1.983,height*.61,.212,.062,height*.456,wood);
       for(int i=0;i<5;i++)block(off,-2.021,height*(.433f+.082f*i),.195,.032,.051,tiles[(k+2)%5]);
     }
     block(a,-2.006,height*.851,.985,.18,.098,wood);
     block(a,-2.041,height*.872,1.096,.163,.044,0xf5e1b7);
   }
   // Slatted fabric bends in the wind. Its wall edge never moves.
   int stripes=front?12:7+2*(k%3);
   F step=3.53f/stripes,top=height*(front?.542f:(.713f-.044f*(k%2)));
   F reach=1.181f+.219f*cosf(k*1.248f);
   for(int a=0;a<stripes;a++){
     F v=a*step-1.765f;
     Mat cloth={a%2?0xffedc9:(k==2?0xdca043:((k%2)?0xb54939:0x247774)),81};
     auto sheet=[&](F u,F d,F drop){
       F ripple=.042f*sinf(4.62f*timeS+2.1f*y+3.84f*d);
       return pt(-.13f-reach*u-ripple*drop,d,top-.567f*u-.137f*sinf(piA*u)+u*u*ripple-drop);
     };
     for(int span=0;span<4;span++){
       F u=span*.25f;
       quad(sheet(u,v,0),sheet(u+.25f,v,0),sheet(u+.25f,v+step,0),sheet(u,v+step,0),cloth);
     }
     for(int span=0;span<4;span++){
       F u=span*.25f,d=v+u*step;
       auto end=[&](F u){return sheet(1,v+u*step,.174f+.132f*sinf(piA*u));};
       quad(sheet(1,d,0),end(u),end(u+.25f),sheet(1,d+.25f*step,0),cloth);
       line(end(u),end(u+.25f),.017f,{wood,81});
     }
     if(a==0||a==stripes-1){
       F d=a?v+step:v;
       line(sheet(0,d,1.128),sheet(1,d,.067),.028f,{wood,81});
       line(sheet(0,d,0),sheet(1,d,0),.022f,{wood,81});
     }
   }
   // Two independent projecting trade signs, hinged under cast metal scrolls.
   if((j==1&&side==-1)||(j==2&&side==1)){
     const F z=height+.26f,d=-1.135f;
     Mat iron={0x382335,81},gold={0xfec663,81};
     line(pt(.1,d,z),pt(-1.587,d,z),.046,iron);
     bow(pt(-.112,d,z-.492),pt(-.547,d,z+.12),pt(-1.317,d,z),.033,iron,9);
     for(int r:{-1,1})line(pt(-.963+.312*r,d,z),pt(-.963+.312*r,d,z-.337),.025,iron);
     V m=pt(-.963,d,z-.755);
     V v=Y*sinf(.127f*sin(2.73f*timeS+j))+Z;
     V f=norm(cr(X,v));v=norm(v);
     box(m,{1.146,.132,.901},iron,X,f,v);
     box(m+f*.068,{1.018,.048,.785},gold,X,f,v);
     box(m+f*.093,{.957,.036,.714},{side<0?0x733544:0x285a4a,81},X,f,v);
     V g=m+f*.127;
     if(side<0){
       // An open book.
       for(int sign:{-1,1}){
         V e=X*(.367f*sign);
         quad(g-v*.233,g+e-v*.073,g+e+v*.267,g+v*.122,{0xffe59a,81});
         line(g+v*.119,g-v*.228,.016,iron);
       }
     }else{
       // A straw hat with a wine-coloured band.
       cyl(g-v*.079,g+v*.227,.232,.154,gold,16);
       line(g-X*.372-v*.132,g+X*.369-v*.132,.067,gold);
       cyl(g-v*.074,g,.249,.222,{0x9d3934,81},16);
     }
   }
   // Recessed returns read as a second wall when looking up the street.
   // Alternating sizes on these tall windows break the roof cadence.
   if(!front && j>=1){
     for(int row=0;row<(height>3.83f?2:1);row++)for(int i=0;i<3;i++){
       F u=.579f+1.206f*i;
       F z=row ? 1.24f : .592f*height;
       F h=row?.872f:.264f*height;
       block(u,-1.954,z,.873,.095,h+.162,dark);
       block(u,-2.018,z,.682,.052,h,dusk?((i+j+row)%3==1?0x465375:i?0xf7b65f:0xffd78b):(i%2?0x405779:0x446b85),dusk&&(i+j+row)%3!=1?11:81);
       block(u,-2.054,z,.052,.046,h,0xffcf8d);
       block(u,-2.054,z+.085,.721,.047,.047,0xffda9e);
       block(u,-2.075,z-.5f*h-.073,.99,.22,.139,tiles[k]);
       block(u,-2.054,z+.5f*h+.147,.98,.146,.104,0xffe09d);
     }
   }
   // A hanging reel at the weaver's. Each brass lip and the strand below
   // the bobbin swings on the same hinge, with a small secondary flutter.
   if(j==1 && side==1){
     F z=height+1.102f;
     V hinge=pt(-1.314f,-1.781f,z);
     Mat bolt={0x362937,81},gilt={0xf3b94b,81};
     line(hinge+X*.95f,pt(.231f,-1.781f,z-1.579f),.056f,bolt);
     line(hinge-X*.718f,pt(.185f,-1.781f,z),.062f,bolt);
     V D=norm(Y*(.086f*sinf(3.88f*timeS))-Z);
     V M=hinge+D*.903f;
     line(hinge,M,.035f,bolt);
     cyl(M-D*.605f,M+D*.605f,.361f,.361f,{0xc5213e,81},16);
     for(int sign:{-1,1}){
       V p=M+D*(.605f*sign);cyl(p,p+D*(.105f*sign),.505f,.509f,gilt,16);
     }
     for(int k=0;k<6;k++)line(M-D*(.508f-.189f*k)-X*.307f-Y*.237f,M-D*(.436f-.189f*k)+X*.302f-Y*.237f,.027f,{0xff715e,81});
     V tip=M-Y*.356f-D*.122f;
     bow(tip,tip-X*.63f+D*.683f,tip-X*(.255f+.173f*sinf(timeS*4.5f))+D*1.349f,.028f,{0xb8243a,81},10);
   }
   if(j==0&&side>0){
     // Hand-painted SILK panel between lintel and cornice.
     F face=height-.801f;
     block(1.87,-2.067,face,3.67,.101,.787,0x572c32);
     block(1.87,-2.136,face,3.58,.071,.711,0xf3c578);
     block(1.87,-2.186,face,3.524,.052,.646,0x832d34);
     Mat paint={0xffe1a2,dusk?11:81};
     auto nib=[&](F x1,F y1,F x2,F y2,F weight=.042f){
       V p=pt(1.87+x1,-2.223,face+y1),q=pt(1.87+x2,-2.223,face+y2);
       V hor=norm(cr(q-p,Y))*weight;
       quad(p-hor,p+hor,q+hor,q-hor,paint);
     };
     nib(-.773,.18,-.731,.093); nib(-.768,.149,-.852,.226,.037);
     nib(-.824,.203,-1.066,.203);nib(-1.062,.217,-1.162,.127,.046);
     nib(-1.14,.147,-1.132,.055);nib(-1.152,.061,-.774,-.05,.056);
     nib(-.781,-.04,-.774,-.131);nib(-.76,-.112,-.865,-.224);
     nib(-.847,-.201,-1.064,-.201);nib(-1.049,-.226,-1.15,-.131);nib(-1.19,-.181,-1.161,-.107);
     for(F x:{-.317f,.156f,.787f}){
       nib(x,-.224,x,.23,.061);nib(x-.127,.207,x+.135,.207,.028);nib(x-.135,-.213,x+.138,-.213,.033);
     }
     nib(.173,-.19,.522,-.19);nib(.476,-.233,.523,-.08,.034);
     nib(.809,-.036,1.16,.223);nib(1.019,.212,1.237,.212,.033);nib(.973,.062,1.141,-.198,.054);nib(1.034,-.204,1.25,-.204,.031);
     for(int i:{-1,1})orb(pt(1.87+1.514*i,-2.215,face),.069,paint);
     // An enamel button on a hanging, double-sided tailor sign.
     F mount=top+.479f,where=-1.963f;
     line(pt(.03,where,mount),pt(-1.59,where,mount),.043f,{dark,81});
     line(pt(.067,where,mount+.43),pt(-.874,where,mount),.032f,{dark,81});
     F swing=.127f*sinf(timeS*3.19f+y);
     V down=Y*sinf(swing)-Z*cosf(swing),normal=-Y*cosf(swing)-Z*sinf(swing);
     V button=pt(-.973,where,mount)+down*.651f;
     for(int sign:{-1,1})line(pt(-.973f+.17f*sign,where,mount),button+X*(.17f*side*sign)-down*.314f,.021,{dark,81});
     cyl(button-normal*.079,button+normal*.079,.427,.427,{dark,81},22);
     cyl(button+normal*.08,button+normal*.107,.369,.369,{0xf3bf5b,81},22);
     cyl(button+normal*.108,button+normal*.132,.315,.315,{wood,81},22);
     for(int hole=0;hole<4;hole++){
       V spot=button+normal*.133+X*((hole%2-.5f)*.208f)+down*((hole/2-.5f)*.208f);
       cyl(spot,spot+normal*.021,.057,.058,{0xffe188,dusk?11:81},8);
     }
   }
 }
 // Road narrows into a winding lane, in one continuous space.
 const F y=32.37f;
 V curb=point(y,0,-.24f);
 greenway(curb,dusk);
 Mat slate={0x503c50,81};
 // A low row of shops continues the perspective from the last lamppost.
 for(int side:{-1,1})for(int i=0;i<4;i++){
   F y=29.7f+.963f*i;
   V q=point(y,side*(4.34f+.179f*i),-.309f);
   F h=2.976f+.206f*i+.28*sinf(i*1.67+side);
   int tint=(i+(side>0?2:1))%5;
   int paint=tint==2?0x6797a2:plaster[tint];
   box(q+Z*(h/2),{1.975,.986,h},{paint,81});
   if(!i){
     // The wall facing the shop is visible through the arcade.
     V centre=q-Y*.512f;
     box(centre+Z*(h-.129f),{2.053,.14,.212},{0x455771,81});
     for(int n:{-1,1}){
       V window=centre+X*(n*.444f)+Z*1.736f;
       box(window,{.641,.124,1.142},{0xf8d08a,81});
       box(window-Y*.074f,{.491,.052,.99},{dusk?0xffc47f:0x37567a,dusk?11:81});
       box(window-Y*.107f,{.606,.038,.061},{0xf8d08a,81});
       box(window-Y*.109f-Z*.581f,{.701,.165,.085},slate);
     }
   }
   box(q+Z*h,{2.12,1.064,.133},{tiles[tint],82});
   box(q+Z*(h+.133),{2.06,1.006,.102},slate);
   for(int p=0;p<2;p++){
     V pane=q+Z*(.95f+p*1.224f)-X*(side*.994f);
     box(pane,{.088,.61,.782},slate);
     box(pane-X*(side*.05),{.043,.439,.57},{dusk?0xffc770:0x60829e,dusk?11:81});
     box(pane-X*(side*.083),{.045,.62,.054},{0xb4a288,81});
   }
 }
 // The little dye works at the far end frames the lane. The road passes
 // under the arch; its edges reappear through the opening at the back.
 {
   V foot=point(32.74f,0,-.26f);
   Mat brick={0xa55040,81},chalk={0xf6d897,81},slate={0x3a384f,81},glass={dusk?0xffce66:0x425872,dusk?11:81};
   for(int k:{-1,1}){
      V p=foot+X*(3.439f*k);
      box(p+Z*1.668f,{2.21,.956,3.576},brick);
      box(p+Z*3.456f,{2.426,1.084,.243},slate);
      for(int i=-1;i<=1;i++){
         V b=p+X*(.606f*i)-Y*.497f;
         box(b+Z*2.418f,{.458,.08,1.14},chalk);
         box(b+Z*2.427f-Y*.055f,{.357,.087,1.014},glass);
         box(b+Z*2.496f-Y*.109f,{.469,.075,.094},slate);
         box(b+Z*1.076f,{.412,.08,.971},glass);
      }
   }
   auto rim=[&](F a){return foot+X*(2.343f*cosf(a))+Z*(1.451f+1.273f*sinf(a))-Y*.49f;};
   for(int i=0;i<16;i++){
      V a=rim(i*.19634954f),b=rim((i+1)*.19634954f);
      quad(a,b,b+Z*(foot.z+3.41f-b.z),a+Z*(foot.z+3.41f-a.z),brick);
      quad(a,a+Y*.986f,b+Y*.986f,b,slate);
      line(a-Y*.061f,b-Y*.061f,.093f,chalk);
   }
   box(foot+Z*3.438f,{4.821,1.01,.142},slate);
   box(foot+Z*3.157f-Y*.54f,{4.73,.082,.109},chalk);
   for(int k:{-1,1})line(rim(k>0?0.f:piA),rim(k>0?0.f:piA)-Z*1.64f,.107f,chalk);
 }
 // A side orchard, visible behind the tile roofs.
 for(int side:{-1,1})for(int j=0;j<8;j++){
   V p=point(28.57f+.54f*j,side*(5.462f+.947f*j),0);
   F h=3.61f+.684f*cosf(3.85f*j+side);
   line(p,p+Z*h,.128,{0x533541,81});
   for(int q=0;q<4;q++){
      V m=p+Z*(h+.74f*sinf(q*3.41f+j))+X*(1.11f*cosf(q*5.32f+j));
      ball(m,{1.136,.965,1.081},{q%2?0x47805e:0x5b9056,79});
   }
 }
 // A shaded plank walk between the first and last shop. Wooden curbs,
 // struts and chalk paint share the local slope at each interval.
 for(int side:{1,-1})for(int j=0;j<70;j++){
   F y=9.89f+.276f*j;
   auto timber=[&](F x,F w,F gap,F z,int color){
      quad(point(y,x*side,z),point(y,(x+w)*side,z),point(y+gap,(x+w)*side,z),point(y+gap,x*side,z),{color,81});
   };
   int boards[]={0xd69765,0xdaac85,0xd89964,0xd2a573,0xe2b688,0xdfa466,0xd99e67};
   timber(3.817,.963,.276,.082,0x734333);
   timber(3.817,.953,.259,.088,boards[(j*5+side+7)%7]);
   timber(3.811,.061,.276,.092,0xffdf9b);
 }
 // Signal wires follow the left kerb rather than following the lens.
 V last[3];
 for(int j=0;j<5;j++){
   V p=point(9.93+5.35*j,-3.472,.059);
   V cross=p+Z*(5.284+.264f*cosf(j*.817f));
   line(p,cross+Z*.388,.072,{0x764935,81});
   for(int r=0;r<2;r++){
     V end=cross-Z*(.59*r);
     box(end,{1.372,.134,.121},{0x7b4834,81});
     for(int side:{-1,1})line(end+X*(side*.53),end-Z*.369,.026,slate);
   }
   for(int i=0;i<3;i++){
     V pin=cross+X*(.543f*(i-1))+Z*(i==1?.369:.157);
     cyl(pin-Z*.152,pin,.072,.055,{0x507d83,81},8);
     orb(pin,.071,{0xa9cac8,81});
     if(j)bow(last[i],(last[i]+pin)*.5-Z*(.627f+.079f*i),pin,.014f,slate,12);
     last[i]=pin;
   }
 }
 // The local cloth merchant's van. Parallel axles sit on the road slope.
 bool reaction=timeS>=17.5f&&timeS<19.1f;
 if(timeS<4.41||dusk||reaction)for(int lane:{-1,1}){
   if((dusk&&lane>0)||(reaction&&lane<0))continue;
   F speed=lane<0?2.36f:2.93f;
   F u=lane<0?24.17f-speed*timeS:21.45f+speed*timeS;
   if(reaction)u=28.47f+speed*(timeS-17.5f);
   if(dusk){speed=1.418f;u=30.152f-speed*(timeS-20.46f);}
   F x=lane*1.477f;
   V origin=point(u,x,0),front=point(u+lane*.51,x,0),rear=point(u-lane*.51,x,0);
   V v=norm(rear-front),w=norm(cr(X*(-lane),v)),r=norm(cr(v,w));
   auto van=[&](F i,F j,F z){return origin+r*i+v*j+w*z;};
   Mat frame={0x362736,81},body={dusk?0x9e4835:lane<0?0x175c66:0xa63a23,81},glass={0x78b7c3,81},ring={0xffce73,81};
   auto block=[&](F i,F j,F z,F l,F h,F a,Mat c){box(van(i,j,z),{l,h,a},c,r,v,w);};
   block(0,0,.418,1.218,2.19,.23,frame);
   block(0,-.688,.671,1.013,.857,.461,body);
   block(0,-1.128,.666,.61,.061,.454,frame);
   for(int i=-3;i<=3;i++)block(i*.08,-1.165,.678,.019,.021,.389,ring);
   block(0,.307,.83,1.285,1.53,.587,body);
   block(0,.393,1.332,1.228,1.438,.568,{0xd09043,81});
   block(0,-.364,1.336,1.215,.16,.432,glass);
   for(int j=-1;j<=1;j++)block(j*.612,-.45,1.323,.063,.075,.61,frame);
   block(0,.278,1.621,1.466,1.864,.137,frame);
   block(0,.313,1.735,1.349,1.594,.11,body);
   // Driver, brass visor and twin brass rails on the luggage rack.
   if(lane<0){
     orb(van(.231,-.446,1.306),.125,{0x755043,81});
     block(.231,-.478,1.386,.316,.099,.047,frame);
     block(.231,-.461,1.448,.217,.073,.084,frame);
     block(0,-.613,1.555,1.284,.497,.049,body);
   }
   for(int q:{-1,1}){
     block(.524*q,.313,1.842,.044,1.39,.123,ring);
     block(.647*q,.829,1.29,.038,.415,.313,glass);
     block(.647*q,.22,1.29,.038,.578,.313,glass);
     block(.647*q,.168,.637,.056,1.883,.049,ring);
   }
   if(lane>0){
     block(0,1.118,1.283,.973,.032,.375,frame);
     for(int k:{-1,1}){
       block(k*.232,1.142,1.279,.407,.023,.277,glass);
       block(k*.514,1.12,.54,.121,.047,.119,{0xed4f29,81});
     }
     block(0,1.125,.682,.454,.048,.193,ring);
   }
   for(int k:{-1,1}){
     orb(van(.563*k,-1.086,.687),dusk?.149:.115,{0xffdf86,11});
     if(dusk){
       block(k*.362,-.462,1.348,.397,.013,.332,{0xffb64a,11});
       block(k*.453,-.501,1.346,.034,.051,.412,frame);
     }
     for(int h:{-1,1}){
       V hub=van(.647*k,.724*h,.322);
       cyl(hub-r*.095,hub+r*.095,.317,.317,frame,16);
       V face=hub+r*(.102*k);
       orb(face,.096,ring);
       for(int i=0;i<4;i++){
         F spin=timeS*speed/.322+.7854*i;
         V spoke=(v*cosf(spin)+w*sinf(spin))*.239;
         line(face-spoke,face+spoke,.022,{0xb58853,81});
       }
     }
   }
 }

 for(int side:{1,-1})for(int i=0;i<4;i++){
   F y=10.539f+4.51f*i + .57f*side;
   V b=point(y,side*3.667f,.034f);
   line(b,b+Z*2.478,.064,{0x493642,81});
   box(b+Z*2.537,{.422,.391,.532},{dusk?0xffca7d:0xffdb98,dusk?11:81});
   box(b+Z*2.822,{.546,.53,.075},slate);
   for(int k:{1,-1})line(b+Z*2.264+X*(.185*k),b+Z*2.822+X*(.217*k),.037f,slate);
   orb(b+Z*2.93,.119,slate);
   box(b+Z*.24,{.171,.166,.465},slate);
 }
}

void townGroves(){
 // A near group, a low middle crown and a far group overlap the painted town.
 unsigned keep=seed;seed=493717u;
 auto planeTree=[](V root,F h,int hue){
    V elbow=root+V{.036f,-.017f,.45f}*h;
    V fork=root+V{-.01f,.01f,.705f}*h;
    Mat wood{0x6d4341,CEL};
    line(root,elbow,h*.020f,wood); line(elbow,fork,h*.014f,wood);
    for(int j:{-1,1,0}){
       V b=j==0?fork:elbow+V{j*.137f,0,.204f}*h;
       V c=b+V{j*.068f+.047f*sinf(root.x),-.004f,(j?.084f:.231f)+.068f*cosf(root.x-2.14f*j)}*h;
       if(j)line(elbow,b,h*.010f,wood);
       line(b,c,h*.008f,wood);
       F r=h*(j==0?.188f:.159f)*(.916f+.12f*sinf(root.x+j*3.f));
       pebble(c,V{1.16,.92,.81}*r,{hue,79},12,7,.17f);
       for(int i=0;i<6;i++){
          F a=(i+(.24f*rnd()))*piA/3;
          V branch=V{cosf(a)*.916f,-.262f-.47f*rnd(),.677f*sinf(a)};
          F reach=r*(.32f+.302f*rnd());
          V lit=c+branch*r;
          pebble(lit,V{1.27,.934,.903}*reach,{i==1?0xa6b754:i==2?0x849d51:hue,79},9,5,.24f);
       }
    }
 };
 planeTree({-5.54f,10.13f,.1f},8.97f,0x658e60);
 planeTree({-3.15f,13.66f,.01f},3.998f,0x588f70);
 planeTree({13.80f,12.78f,0},6.83f,0x619963);
 planeTree({15.74f,9.14f,.01f},9.23f,0x699556);
 seed=keep;
}
void workshop(){
 V U=rightward,B=-front;V origin={.7,0,0};
 auto P=[&](F x,F y,F z){return origin+U*x+B*y+Z*z;};
 auto block=[&](F x,F y,F z,F l,F w,F h,Mat m,F r=.0f){box(P(x,y,z),{l,w,h},m,U,B,Z,r);};
 Mat walnut{0x8a4228,WOOD},oak{0xe78e47,WOOD},brass{0xb48140,GOLD},gilt{0xddae5c,GOLD};
 Mat iron{0x232534},blue{0x31323c},steel{0x969da5,STEEL},cream{0xffe2aa},dark{0x191a28};
 if(timeS>=11.f&&timeS<14.75f){
    // Look over the rounded end of the workbench. Only the narrow zipper tape goes past this point.
    block(-12,0,-3.739,28,44,1.0,walnut,.06);
    block(9.4,0,-.89,32,26,1.34,oak,.07);
    block(6.425,-7.55,-.09,25.75,26,.33,{0xa4704f,78},.06);
    for(F dir:{-1.f,1.f}){
     V a={-5.668f,dir*1.05f,.093f},b={-5.668f,dir*8.54f,.093f};
     line(a,b,.088,{0x6b392b,WOOD});
     for(int j=0;j<38;j++)line(a+Z*.081f+Y*(.19f*dir*j),a+Z*.081f+Y*((.19f*j+.119f)*dir),.021,{0xffdfa5});
    }
 }else{
 block(0,0,-.89,60,26,1.34,oak,.07);
 block(0,-7.55,-.09,36,26,.33,{0xa4704f,78},.06);
 
 }
 // Low casement at the edge of the cutting table. The brass measure
 // is inlaid parallel to its front lip, below the street sightline.
 block(3.84,5.833,.154,18.5,.71,.691,walnut);
 block(3.84,5.453,.164,18.5,.076,.126,oak);
 block(3.84,5.442,.39,18.5,.077,.064,dark);
 block(3.84,5.843,.584,18.62,.956,.185,{0xbe692e,WOOD},.023);
 block(3.84,5.413,.656,18.62,.128,.046,brass);
 block(3.84,5.758,.695,18.54,.382,.032,{0xffcd6a,2});
 for(int i=-45;i<110;i++){
   F x=i*.12f;
   F depth=(i%10==0?.33f:(i%5==0?.216f:.113f));
   block(x,5.582+depth*.5,.711,.022,depth,.009,{0x482927,2});
   if(i%10==0)orb(P(x,5.41,.168),.04,brass);
 }
 // Inlaid ruler on the rear edge of the bench.
 line(P(-5.31,5.26,.085),P(12.97,5.26,.085),.061,{0x683623,WOOD});
 for(int i=-24;i<59;i++){
    F x=i*.219f;
    line(P(x,5.213,.139),P(x+.139,5.213,.139),.016,{0xffdea7,2});
 }
 // Painted lower panel. The window is behind both pupils and the counter.
 {
   auto rail=[&](F y,F z,F w,F h,int paint){
     // Keep the brass measuring surface, use a shallower recessed panel.
     F scale=(z<3.0f?.387f:1.f);
     block(3.23,y,.711f+(z-.711f)*scale,30.74,w,h*scale,{paint,84});
   };
   rail(5.977,1.426,.266,1.426,0x79a6a0);
   rail(5.833,1.137,.102,.733,0x587f88);
   rail(5.793,1.584,.133,.076,0x355361);
   rail(5.765,1.659,.136,.047,0xafbdbc);
   rail(5.751,2.022,.216,.105,0x182738);
   rail(5.702,2.116,.416,.11,0xe3a758);
   rail(5.737,2.195,.33,.054,0xffdc92);
   for(int i=-3;i<10;i++){
     F x=-4.62f+i*2.607f;
     block(x,5.74,.878,.118,.1,.268,{0x182d41,84});
     orb(P(x,5.799,1.156),.046,{0xd8b477,84});
   }
   // The canvas winds upward as the shop opens. Its scalloped hem
   // moves as a unit rather than stretching as the camera pulls back.
   if(timeS<1.39f){
     F rise=sm(.516f,1.325f,timeS);
     F bottom=11.546f+7.933f*rise;
     F drift=.139f*sinf(8*timeS)*(.083f+rise);
     auto cloth=[&](F x,F u,F scallop){
       return P(x,5.891f+drift+.051f*u+.063f*cosf(3.826f*x),bottom+u-.218f*scallop);
     };
     for(int i=0;i<10;i++){
       F start=-4.77f+i*1.616f;
       Mat hue={i%2?0x1d5260:0x296672,84};
       F phase=.018f*sinf(1.987f*i);
       for(int j=0;j<10;j++){
         F f=.1f*j,h=f+.1f;
         F x=start+1.616f*f,x2=start+1.616f*h;
         auto edge=[](F k){return sqrtf(max(0.f,1.f-sq(2.f*k-1.f)));};
         V l=cloth(x,phase,edge(f)),r=cloth(x2,phase,edge(h));
         quad(l,r,cloth(x2,8,0),cloth(x,8,0),hue);
         line(l,r,.033,{0x222639,84});
         line(l+Z*.095f-Y*.01f,r+Z*.095f-Y*.01f,.018,{0xe3c383,84});
       }
     }
     rail(5.74,bottom+.54,.224,.162,0x162f3b);
     rail(5.67,bottom+.645,.191,.054,0x9face3);
   }
 }
 // End blocks cap the sill without a rail crossing the open street.
 for(int j:{-1,1}){
   F x=3.2f+j*7.972f;
   block(x,5.934,.826,.422,.528,.288,walnut);
   block(x,5.934,.992,.447,.548,.052,brass);
 }
 origin.x=13.65;
 // Vintage sewing machine on a walnut plinth.
 block(6.35,7.18,-.025,9.75,3.96,.38,walnut,.09);
 block(6.35,7.18,.213,9.52,3.79,.14,oak,.06);
 block(6.35,7.16,.369,9.08,3.31,.226,iron,.061);
 block(6.35,7.16,.445,8.98,3.21,.106,brass,.047);
 block(6.35,7.16,.487,8.83,3.06,.082,blue,.04);
 block(3.17,6.98,.56,1.64,1.44,.062,steel,.02);
 block(8.38,7.30,2.27,2.47,1.82,3.64,iron,.614);
 block(6.09,7.25,4.192,6.7,1.71,1.335,iron,.49);
 for(F z:{3.84f,4.53f})line(P(3.39,6.409,z),P(8.94,6.409,z),.027,brass);
 // Faceplate and engraved scrolls
 V axis=P(3.15,7,0);
 cyl(axis+Z*2.64f,axis+Z*4.827f,.786,.924,iron,48);
 ball(axis+Z*4.797f,{.92,.92,.32},blue);
 cyl(axis+Z*2.44f,axis+Z*2.64f,.581,.79,blue);
 for(F z:{2.596f,2.709f,4.59f,4.726f})loop(axis+Z*z,X*(.786f+(z-2.64f)*.062f),Y*(.786f+(z-2.64f)*.062f),.029,gilt);
 for(F r:{.42f,.345f,.26f})loop(P(3.15,6.14,3.66),U*r,Z*r,.023,brass);
 for(int j=0;j<8;j++){F a=j*piA*.25f;V p=P(3.15,6.105,3.66),v=U*cosf(a)+Z*sinf(a);line(p+v*.103f,p+v*.232f,.028,gilt);}
 orb(P(3.15,6.08,3.66),.105,brass);
 cyl(P(3.13,7.05,.63),P(3.13,7.05,2.55),.093,.093,steel);
 cyl(P(3.16,6.68,1.39),P(3.16,6.68,2.55),.114,.114,steel);
 cyl(P(3.16,6.68,.669),P(3.16,6.68,1.45),.016,.031,chrome);
 block(3.12,6.69,.651,.38,.89,.138,steel,.041);block(3.16,6.68,1.521,.416,.381,.224,iron,.035);
 orb(P(3.16,6.45,1.546),.101,steel);
 cyl(P(3.15,7,4.94),P(3.15,7,5.57),.114,.114,chrome);cyl(P(3.15,7,5.44),P(3.15,7,5.58),.196,.196,iron);
 Mat thread{0xbf3632,THREAD};
 auto spool=[&](V p,F h,F r,Mat m){
  cyl(p,p+Z*(.088f*h),r,r,oak);cyl(p+Z*(.918f*h),p+Z*h,r,r,oak);
  cyl(p+Z*(.075f*h),p+Z*(.93f*h),r*.788f,r*.788f,m);
  for(int i=0;i<26;i++)loop(p+Z*((.099f+.030f*i)*h),X*(r*.789f),Y*(r*.789f),.011f*h,{i%6?m.c:0xffffff&((m.c>>1)&0x7f7f7f),THREAD},30);
  cyl(p+Z*h,p+Z*(h+.014f),r*.25f,r*.25f,dark);
 };
 spool(P(4.98,7,4.864),1.99,.794,thread);
 line(P(4.98,7,4.84),P(4.98,7,7.13),.045,steel);
 line(P(5,6.38,5.92),P(3.1,6.51,5.34),.019,thread);
 line(P(3.1,6.51,5.34),P(2.31,6.35,4.32),.02,thread);
 line(P(2.31,6.35,4.32),P(2.4,6.42,2.6),.019,thread);
 line(P(2.4,6.42,2.6),P(3.15,6.57,1.37),.018,thread);
 origin.x=-2.5;
 spool(P(-4.94,6.966,.084),4.243,1.34,{0xb53d34,THREAD});
 spool(P(-5.56,9.26,-.204),3.882,1.23,{0xebaf3b,THREAD});
 origin.x=.7;
 // The bookcase on the other side of the workshop catches the tracking shot.
 block(-24.58,0,8,1.1,79,27,walnut,.1);
 block(-22.06,12,9,3.21,5,22,walnut,.1);
 for(int j=0;j<4;j++) block(-20.47,10.08+.79*j,9,.22,.291,22,oak,.1);
 for(int j=0;j<4;j++){
  F h=j*4.3;
  block(-23,0,h,4,30,.5,oak,.1);
  for(int i=-7;i<=8;i++){
   F ht=2.1+1.44*rnd();Mat book={i%2?0x296567:(i%3?0xbb4727:0xe29d43)};
   block(-22.51,i*1.15,.25f+h+ht*.5,2.788,1.08,ht,book,.129);
   for(F k:{.17f,.76f,.82f})block(-21.095,i*1.15,.25f+h+ht*k,.079,1.07,.094,gilt);
  }
 }
 // A wall of tongue-and-groove boards carrying the tailor's trade sign.
 // Viewed from the end of the zipper. All sign parts share the same world
 // coordinates, including the painted border, pin heads and pivot.
 if(timeS>=11.f&&timeS<14.75f){
   // The desk returns under the lamp. End the wainscot against the wall,
   // including the lower part visible during the tilt down to the rails.
   block(-7.588,5.504,-.168,2.436,3.022,.488,{0xa4704f,78});
   block(-7.588,4.064,-.254,2.436,.126,.493,walnut);
   block(-7.588,4.019,.01,2.436,.142,.091,oak);
   block(-6.729,4.608,-1.799,.51,.537,2.933,walnut);
   block(-12.075,5.997,-1.31,13.734,.16,4.145,{0x704337,96});
   block(-15.521,5.998,1.447,6.985,.213,1.478,{0x6f8e91,96});
   block(-15.491,5.875,2.118,7.127,.374,.133,{0xdda45a,96});
   block(-12.236,5.786,1.12,.283,.249,2.154,{0x61392f,96});
   block(-12.087,5.826,.557,13.672,.42,.207,walnut);
   Mat batten{0x835040,96}, rim{0xdba769,96}, darkrim{0x503439,96};
   Mat green{0x285453,96}, honey{0xf0bb65,96}, shine{0xffe995,96};
   block(-19.2,0,8,.26,29,24,{0xc68865,97});
   for(int i=-5;i<=5;++i){
    block(-19.033,1.1f+i*2.34f,8,.106,.052,24,batten);
    block(-19.028,1.15f+i*2.34f,8,.112,.033,24,rim);
   }
   block(-18.92,0,1.57,.51,29,.338,batten);
   block(-18.91,0,1.83,.57,29,.173,rim);
   for(F y:{-4.37f,6.11f}){
    block(-18.86,y,8,.482,.518,24,batten);
    block(-18.83,y+.245,8,.484,.129,24,rim);
   }
   V mid=P(-18.29,1.779,7.814);
   V sx=X*.72f,sy=Y*.488f,sz=Z*.488f;
   auto oval=[&](F dz,F w,F h,Mat mat){
    V a=mid+sx*dz;
    for(int j=0;j<64;j++){
     F r=piA*j/32.f,u=piA*(j+1)/32.f;
     tri(a,a+sy*(w*cosf(r))+sz*(h*sinf(r)),a+sy*(w*cosf(u))+sz*(h*sinf(u)),mat);
    }
   };
   oval(-.08,3.986,2.462,darkrim);oval(-.05,3.86,2.348,rim);
   oval(.0,3.743,2.245,green);
   loop(mid+sx*.012,sy*3.506,sz*2.017,.027,honey,72);
   for(F side:{-1.f,1.f}){
     orb(mid+sy*(3.716f*side)+sx*.102f,.121,shine);
     V pivot=mid+sx*(.21f+.036f*side)-sy*.124f-sz*.082f;
     V forward=sy*.981+sz*.192,up=sz*.981-sy*.192;
     V handle=pivot-forward*1.735+up*(side*.716f);
     loop(handle,forward*(side>0?.584f:.731f),up*.51f,.061,honey,32);
     V neck=pivot-forward*1.216+up*(side*.45f);
     line(neck,pivot,.081,honey);
     V point=pivot+forward*2.73f-up*(side*.69f);
     V heel=pivot+forward*.479f-up*(side*.38f);
     tri(pivot,heel,point,honey);
     line(pivot,point,.037,shine);
     line(heel,point,.031,honey);
   }
   cyl(mid+sx*.26-sy*.124-sz*.082,mid+sx*.334-sy*.124-sz*.082,.109,.098,darkrim,20);
   orb(mid+sx*.343-sy*.124-sz*.082,.067,shine);
 }
 // Desk lamp with an enamel shade
 V socket={-4.58,5.16,6.395},post={-6.65,5.18,.075};
 cyl(post,post+Z*.175,.99,.91,iron);
 line(post+Z*.16,post+Z*4.76,.093,brass);
 line(post+Z*4.76,socket,.127,brass);orb(post+Z*4.76,.218,iron);
 cyl(socket-Z*.98,socket,1.48,.522,{0x3a634f},54);
 cyl(socket-Z*1.019,socket-Z*.96,1.49,1.49,gilt);
 cyl(socket,socket+Z*.34,.318,.296,brass);
 orb(socket-Z*1.076,.498,timeS>=20.46?Mat{0xffd477,11}:cream);
 for(int j=0;j<140;j++){
  F r=rnd(),ph=rnd()*6.28f;
  V q={-8.f+rnd()*24.f+.32f*sinf(timeS*1.07+ph),.517f+4.32f*rnd(),.54f+8.13f*rnd()+.427f*sinf(timeS*.656f+ph)};
  if(r>.827f)orb(q,.01f+.017f*r+.007f*cosf(ph+timeS*3),timeS>=20.46?Mat{0xeab463,11}:Mat{0xffedc6,12});
 }
 // Backcloth, distant hills, roofline and the tailor's booth travel independently in camera space.
 auto panel=[&](string layer,F cx,F y,F z,F w){
   for(int i=0;i<2;i++) sprite("set_"+layer+(timeS>=20.46?"1":"0")+to_string(i),V{cx+w*(i-.5f),y,z},X,Z,w+.001f,w);
 };
 panel("sky",timeS>=20.46f?3.23f:3.8f+.1f*sin(timeS*.54),56,timeS<1.39f?23.6f:(timeS>=20.46f?19.42f:15.4f),71);
 panel("hills",5,41.4,5.03,52);
 panel("town",12.61,16,5.41,27);
 highStreet();
 townGroves();
 panel("stall",timeS<1.39f?.045f:1.676f,7.47,4.847,17.43);
 // The garland belongs to the street behind the tailor. Its span is fixed in world space.
 if(timeS>=20.46f)for(int j=0;j<2;j++){
  F x0=-9.87f+14.38f*j;
  auto wireAt=[&](F u){return V{x0+14.38f*u,9.62f+.271f*u,9.36f-.241f*(u+j)-(j?8.71f:5.48f)*u*(1-u)};};
  if(j==1){
    V pole=wireAt(0);
    line(pole-Z*.124,pole+Z*.845,.031,{0x472d35,CEL});
    line(pole+Z*.845,pole+V{11.2,.11,7.141},.018,{0x472d35,CEL});
    orb(pole+Z*.096,.109,{0xd9874e,CEL});
  }
  for(int i=0;i<36;i++)line(wireAt(i/36.f),wireAt((i+1)/36.f),.019,{0x54383c,CEL});
  for(int i=0;i<13;i++){
   F u=(i+.39f)/13;
   V a=wireAt(u-.017f),b=wireAt(u+.017f),c=wireAt(u);
   F ph=timeS*3.92f+i*.801f+j;
   V tip=c+V{.115f+.072f*sinf(ph),.111f*sinf(ph),-.537f+.034f*cosf(ph)};
   int colors[]={0xb54c3a,0xe3bb68,0x487783,0xf2deac};
   tri(a,tip,b,{colors[(i+j)%4],CEL});
   line(a,tip,.015f,{0x64382e,CEL});line(tip,b,.013f,{0x503338,CEL});
   if(timeS>20.46f)orb(wireAt(u+.036f)-Z*.055f,.06f,{0xffcc67,GLOW});
  }
 }
 // A pair of distant swifts cross the afternoon skyline on the pull-out.
 if(timeS<4.41){
   for(int i=0;i<3;i++){
    F t=timeS+i*1.647f;
    V chest=V{13.32f-timeS*2.54f+i*1.48f,23.f,12.82f+1.312f*sin(t*1.35f)};
    F wing=.72f*sin(13.f*t)*sm(.1,.58,cosf(t*3.97))+.163f;
    for(int k:{-1,1}){
      V joint=chest+X*(.35f*k)+Z*(.107f+.246f*wing);
      V tail=joint+X*(.39f*k)+Z*(.276f*wing-.117f);
      tri(chest,joint,lerp(chest,joint,.78f)-Z*.129,{0x514059,CEL});
      tri(lerp(chest,joint,.78f)-Z*.129,joint,tail,{0x514059,CEL});
    }
   }
 }
 // Clipping the edge of the frame, a tailor's tape snakes over the workbench.
 if(timeS<4.41f||timeS>=6.23f&&timeS<7.22f||timeS>=20.46f&&timeS<22.27f||timeS>=23.84f&&timeS<25.39f||timeS>=27.75f){
    auto bend=[](float x,float r,float dz=0.f){
     F f=.52f*x+.41f;
     return V{x,-11.98f+.152f*x+.86f*cosf(f)+r,.114f+.526f*expf(-sq(x-5.75f))+.332f*expf(-.41f*sq(x-.414f))+dz};
    };
    for(int i=-70;i<124;i++){
      F x=.11*i;
      quad(bend(x,-.44),bend(x,.44),bend(x+.11,.44),bend(x+.11,-.44),{0xffd364,CEL});
      for(float d:{-.44f,.44f})line(bend(x,d),bend(x+.11,d),.016f,ink);
      if(i%2==0) line(bend(x,.384,.009),bend(x,(i%10==0?-.184f:.117f),.009),.021f,ink);
    }
    for(V pt:{V{8.724,-8.84,.086},V{9.831,-9.692,.086},V{-.76,-7.71,.086}}){
       Mat c=pt.x>9?Mat{0x147c85,CEL}:Mat{0xe04334,CEL};
       cyl(pt,pt+Z*.15,.697,.68,c,36);
       loop(pt+Z*.156,X*.583,Y*.58,.042,{0xffbc67,CEL});
       for(int j=0;j<4;j++){
         V h=pt+Z*.155+X*(j%2?.128:-.128)+Y*(j/2?.128:-.128);
         cyl(h,h+Z*.012,.07,.068,ink,12);
       }
    }
 }
 // Handled scissors, foreground spools and silk pins give the passing camera scale.
 spool({-1.006f,-3.515f,.08},1.13f,.524f,{0x09827c,THREAD});
 spool({16.2f,4.22f,.08},2.78f,.93f,{0xd44930,THREAD});
 for(F x:{-4.8f,10.437f}){V Pn={x,-4.28f,.08f};
 ball(Pn,{1.35,.88,.89},{0x9c2742});for(int i=0;i<14;i++){V d=norm({rnd()-.5f,rnd()-.5f,rnd()*.8f+.31f});
 V tip=Pn+d*(1.38f+.36f*rnd());line(Pn,tip,.018,chrome);orb(tip,.107f,{i%2?0xffc41b:0x24dccc});}}
}
