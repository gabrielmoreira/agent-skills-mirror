F hatNod(F t,F phase){return -.196f*hit(3.154f,3.484f,3.819f)+.061f*shake(t-3.65f,6.f)+.028f*phase-.079f*shake(t-10.19f,5.f)+.06f*shake(t-12.61f,6.f);}
// The hand and brim use the same polar coordinates, even as the head turns.
V hatPoint(V H,V side,V front,V U,F size,F phase,F pitch,F q,F h,F w){
 F t=freePose?0:timeS;
 F nod=hatNod(t,phase);
 F dip=.016f+.59f*pitch+nod-.069f*hit(3.226f,3.51f,3.723f);
 V up=U*cosf(dip)-front*sinf(dip),ahead=front*cosf(dip)+U*sinf(dip);
   F lift=.015f*cosf(2*q-.36f)+.012f*sinf(3*q)+.009f*cosf(q+1);
   F ring=sm(.22f,.438f,w);
   F touch=hit(3.147f,3.494f,3.821f);
   // Roll the hat from the pinch on its right edge. The wrist queries the exact same point.
   F upstroke=sm(3.161f,3.444f,t)*(1.f-sm(3.557f,3.732f,t));
   F over=hit(3.408f,3.526f,3.727f);
   // Turn the whole hat about the grip as it passes clear of the hair.
   F turn=sm(.046f,1.f,upstroke);
   q-=2.74f*turn;
   F angle=-.473f*upstroke-.061f*over;
   V brimAxis=side*cosf(angle)+up*sinf(angle);
   up=up*cosf(angle)-side*sinf(angle);
   H+=(U*(.671f*upstroke-.863f*upstroke*upstroke*upstroke+.037f*touch)+side*(.811f*upstroke+.025f*over))*size;
   side=brimAxis;
   lift+=.0034f*sinf(9*q-.52f)+.0041f*cosf(7*q+.18f);
   lift+=.058f*sinf(q)*touch+.024f*sinf(q*2)*shake(t-3.677f,6.f);
   return H+size*(up*(h+lift*ring)+ahead*(w*(1.015f)*cosf(q))+side*(w*sinf(q)));
}
V hatRim(V H,V side,V front,V U,F size,F phase,F pitch,F q,F v){
 return hatPoint(H,side,front,U,size,phase,pitch,q,.238f-.043f*v+.027f*sin(v*piA),.254f+.214f*v);
}
// The head, hair and hat share the same anatomical frame. The hat has a separate
// pitch spring. A brim, crown and stitched ribbon form a closed silhouette.
void gardenerHead(V skull,V R,V U,V N,F size,F yaw,F pitch,F phase,string face,F look,F gazeY){
 F t=freePose?0:timeS;
 V H=skull-N*(.111*size);
 F r=.343f;
 V side=R*cosf(yaw)-N*sinf(yaw),front=N*cosf(yaw)+R*sinf(yaw);
 V B=front*cosf(pitch)+U*sinf(pitch),A=U*cosf(pitch)-front*sinf(pitch);
 auto pos=[&](F q,F h,F width){
  return H+size*(A*h+(B*cosf(q)+side*sinf(q))*width);
 };
 const int S=64;
 auto head=[&](int i,int j){
   F a=2*piA*i/S,b=piA*(j/32.f-.5f);
   V n=(R*cosf(a)+N*sinf(a))*cosf(b)+U*sinf(b);
   verts.push_back({H+n*(size*r),n,0xb0fffdf7u,2,0,0});
 };
 for(int j=0;j<32;j++)for(int i=0;i<S;i++){
   head(i,j);head(i+1,j);head(i+1,j+1);head(i,j);head(i+1,j+1);head(i,j+1);
 }
 if(face!="strain")inkShell("cast_blush",H,side,A,B,size,0,0,.001f,-.008,0,.91,.94,r,0);
 Expression farmer(H,side,A,B,size,r);
 F greet=hit(3.25,3.62,4.16),settle=hit(3.81,4.06,4.41);
 F lids=freePose?freeBlink:shut(t,3.238,.047)+shut(t,4.109,.06)+shut(t,10.129,.063)+shut(t,11.134,.054)+shut(t,12.458,.046);
 F recoil=hit(10.154,10.285,10.542);
 F glance=.75*hit(3.196,3.345,3.69)+1.36*hit(10.245,10.385,10.737)-.48*hit(12.19,12.271,12.456);
 F brow=hit(3.067,3.251,3.466)+hit(3.704,3.931,4.234)+recoil;
 string gaze=t>3.618&&t<4.201&&face!="tip"?"sly":face;
 if(t>4.097&&t<4.196)gaze="sly";
 farmer.eyes(gaze,1-lids,std::clamp(look+glance,-1.f,1.f),gazeY,7*brow+2*greet,5*settle+2*greet,recoil,34+5.7f*(1-sm(.39f,.715f,abs(yaw))));
 farmer.mouth(t>=10.095&&t<10.218?"strain":face,.19+.72*greet+.28*settle,.38+recoil*.62,4*greet-4*settle);
 // Overlapping locks taper round the crown. The bun rides behind the ear line.
 F bob=.037f*phase+.043f*hit(10.15,10.48,10.78)-.038f*hit(9.64,9.93,10.23);
 auto hair=[&](F q,F u){
   F h=.306+.012*cosf(q*5+.27)+.011*sinf(8*q+.45)-.405*sm(.66,-.51,cosf(q));
   h-=.053*expf(-sq((cosf(q)-.53f)/.134f));
   // Close the hair at the crown, including the part exposed during the salute.
   h=h+(.351f-h)*u;
   return pos(q,h,sqrtf(max(0.f,.351f*.351f-h*h))+.005f*sinf(q*13)*(1.f-u));
 };
 for(int i=0;i<S;i++){
   F a=2*piA*i/S,b=2*piA*(i+1)/S;
   for(int j=0;j<7;j++){
    F v=j/7.f,w=(j+1)/7.f;
    quad(hair(a,v),hair(b,v),hair(b,w),hair(a,w),{i%7==3?0x97401d:0x9f4a28,2});
    if(i%5==1&&j>0&&j<6)line(hair(a,v),hair(a,w),.004*size,{0xc96b2d,2});
   }
   line(hair(a,0),hair(b,0),.007*size,ink);
 }
 V tie=pos(piA+.262f,.036+bob,.349f);
 orb(tie,.079*size,{0xc3382b,2});
 V knot=pos(piA+.273f,.031+bob,.408f);
 orb(knot,.126*size,ink);
 orb(knot+N*(.015*size),.12*size,{0x873a22,2});
 for(int j=0;j<3;++j){
  F h=(j-1)*.047f;
  bow(knot+(R*(-.074)+U*h+N*.068)*size,knot+(R*.012+U*(h+.059)+N*.152)*size,knot+(R*.074+U*(h-.001)+N*.061)*size,.004*size,{0xe48436,2},9,.79);
 }
 auto straw=[&](F q,F h,F w){return hatPoint(H,side,front,U,size,phase,pitch,q,h,w);};
 auto brim=[&](F q,F v){return hatRim(H,side,front,U,size,phase,pitch,q,v);};
 auto band=[&](F q,F v){return straw(q,.241f+.062f*v,.313f-.011f*v);};
 for(int i=0;i<S;i++){
  F a=2*piA*i/S,b=2*piA*(i+1)/S;
  for(int j=0;j<4;++j){
   F v=j*.25,w=v+.25;
   quad(brim(a,v),brim(b,v),brim(b,w),brim(a,w),{j==3?0xf6bf4c:0xffda67,2});
  }
  line(brim(a,.71),brim(b,.71),.0035*size,{0xca8028,2});
  line(brim(a,1),brim(b,1),.009*size,ink);
  if(i%3==1)line(brim(a,.8),brim(a,1),.003*size,{0x995620,2});
  for(int j=0;j<7;j++){
   const F h[]={.216,.306,.375,.402,.427,.443,.449,.452},w[]={.31,.293,.268,.252,.211,.184,.11,0};
   quad(straw(a,h[j],w[j]),straw(b,h[j],w[j]),straw(b,h[j+1],w[j+1]),straw(a,h[j+1],w[j+1]),{0xffcf58,2});
   if(j>0 && j<5 && i%3==0)line(straw(a,h[j],w[j]),straw(a,h[j+1],w[j+1]),.004*size,{0xffef97,2});
   if(j>0 && j<6 && i%4!=0)line(straw(a,h[j],w[j]),straw(b,h[j],w[j]),.0027*size,{0xd58234,2});
  }
  quad(band(a,0),band(b,0),band(b,1),band(a,1),{0xd6412c,2});
  line(band(a,0),band(b,0),.005*size,ink);line(band(a,1),band(b,1),.005*size,ink);
  if(i%2==0)line(band(a,.37),band(b,.37),.003*size,{0xffac53,2});
 }
 F nod=hatNod(t,phase);
 F az=.894f+.06f*nod;
 V bud=straw(az,.316f,.347f);
 V flowerX=norm(straw(az+.076f,.316f,.347f)-straw(az-.076f,.316f,.347f));
 V up=norm(straw(az,.37f,.347f)-straw(az,.268f,.347f));
 V flowerN=norm(cr(flowerX,up));
 for(int j=0;j<5;j++){
   F q=piA*2*j/5+.475+nod*1.6;
   V pp=bud+size*(flowerX*cosf(q)+up*sinf(q))*.052;
   orb(pp,.039*size,ink);
   orb(pp-flowerN*(.008*size),.036*size,{0xf2cd9c,2});
   orb(pp+flowerN*(.009*size),.037*size,{0xfffdf1,2});
 }
 orb(bud-flowerN*(.019*size),.031*size,{0x968e30,2});
 orb(bud+flowerN*(.018*size),.036*size,ink);orb(bud+flowerN*(.028*size),.032*size,{0xff9d25,2});
}
