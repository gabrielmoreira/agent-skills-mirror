// An uneven split rail along the upper terrace, broken where the track meets the gate.
void orchard(){
 unsigned keep=seed;seed=19662;
 auto xy=[](int j){return V{.12f+1.314f*j,3.82f+.12f*sinf(j*1.44f),0};};
 auto tip=[&](int j){return xy(j)+V{.046f*sinf(j*3.483f),-.017f,.862f+.087f*cosf(j*4.11f)};};
 auto along=[&](int j,F y){return lerp(xy(j),tip(j),y);};
 for(F h:{.35f,.77f}){
   for(int k:{-1,1}){
    int j=k<0?-1:6;
    line({1.24f*(k<0?-2:7),4.6f,h},along(j,h/.94f)+Y*.069f,.055f,{0x965124,WOOD});
   }
 }
 for(int j=-1;j<=6;++j){
  if(j==3)continue;
  V base=xy(j),top=tip(j),up=norm(top-base),u=norm(cr(Y,up));
  Mat red={0x8a4e2e,WOOD},oak={0xa36238,WOOD},cut={0xe2a658,WOOD};
  box((base+top)*.5,{.119,.112,len(top-base)},red,u,Y,up);
  box(top,{.121,.115,.028},cut,u,Y,up);
  for(F a:{.375f,.821f}){
   V p=along(j,a);
   orb(p-Y*.067,.019,ink);
   if(j==2||j==6)continue;
   V b=along(j+1,a),r=norm(b-p);
   box((p+b)*.5+Y*.07,{len(b-p)+.051f,.062,.089},oak,r,Y,cr(r,Y));
   line(p+Z*.044+Y*.031,b+Z*.044+Y*.031,.01,cut);
  }
  if(j==-1||j==1||j==4)line(along(j,.32)+Y*.112,along(j+1,.896)+Y*.112,.044,red);
 }
 // Pairs of flowers nod together. Keep the gap behind the lever and the gardener open.
 for(int i=0;i<18;++i){
  F x=-1.94f+float(i)*.585f+.279f*rnd();
  if(x>2.22f&&x<5.61f)continue;
  for(int j=0;j<2;++j){
   V root={x+.194f*j,3.32f+.345f*rnd(),-.017f};
   F h=.61f+.726f*rnd()-.195f*j,phase=1.726f*timeS+x*.85f+.23f*j;
   F bend=.078f*sinf(phase)+.046f*cosf(phase*1.74f)+.094f*rnd()-.047f;
   auto stem=[&](F t){return root+V{bend*t*t,-.104f*t*t*t,h*t};};
   for(int m=1;m<=6;++m){
    V a=stem(m/6.f);
    line(stem((m-1)/6.f),a,.014,{0x41622a,CEL});
    if(m>=5)continue;
    F side=m%2?1.f:-1.f;
    V b=a+V{.12f*side,-.057f,.116f},d=b+V{.132f*side,-.012f,-.037f};
    V w={-.028f,.043f,.063f};
    quad(a,b+w,d,b-Y*.014,{0x759e25,LEAF});
    quad(a,b-w,d,b-Y*.014,{0x497130,LEAF});
   }
   V center=stem(1),n=norm(V{.5f*sinf(x*3.f)+bend,-1,.167f+.071f*sinf(phase)});
   V u=norm(cr(Z,n)),v=cr(n,u);
   F radius=(.084f+.034f*rnd())*h;
   for(int m=0;m<13;++m){
    F th=m*(2*piA/13)+bend;
    V dir=u*cosf(th)+v*sinf(th),per=cr(n,dir),mid=center+dir*radius*.712;
    V end=center+dir*radius*(1.f+.172f*rnd())-n*.018f;
    quad(center,mid+per*radius*.237,end,mid-per*radius*.221,{m%3==0?0xed8d12:0xffc020,CEL});
   }
   cyl(center-n*.022,center+n*.009,radius*.48,radius*.464,{0x75421f,CEL},11);
   cyl(center+n*.009,center+n*.012,radius*.39,radius*.348,{0x4f2b18,CEL},10);
  }
 }
 // A small bed of poppies by the bend. Keep the stems in world space so
 // the flowers pass the lens as the gardener changes her grip.
 seed=45109;
 for(auto bud:{V{3.104,-2.186,.864},V{3.279,-2.394,.676},V{3.487,-2.281,.747},
               V{4.675,-2.413,.887},V{4.92,-2.334,.728},V{5.064,-2.534,1.019}}){
   V root={bud.x,bud.y,-.03};
   F h=bud.z*(bud.x<4.f?.598f:.707f);
   F phase=.893f*bud.x+timeS*3.47f;
   F bend=.054f*cosf(phase)+.023f*sinf(phase*2.14f)+.03f;
   auto stalk=[&](F a){return root+V{a*a*bend,-a*.07f+.023f*sinf(phase+a*4.877f),a*(h-.009f*sinf(phase))};};
   for(int i=1;i<=9;i++){
     V st=stalk(i/9.f);
     line(stalk((i-1)/9.f),st,.009f,{0x476b1e,2});
     if(i<2||i>6)continue;
     V end=V{i%2?.172f:-.137f,.19f*(rnd()-.5f),.159f}*(1+.113f*sinf(phase+.7*i));
     for(int j=0;j<4;j++){
       V a=st+end*(.25f*j),b=a+end*.25f;
       line(a,b,.006f,{0xa4be39,2});
       V dir=norm(cr(end,Y));
       for(int sign:{-1,1}){
          V mid=a+end*.19f+dir*(sign*.038f);
          quad(a,mid,mid+end*.188f,b,{sign==1?0x8aa222:0x759121,2});
       }
     }
   }
   V c=stalk(1),n=norm(V{.23f*cosf(bud.x*7.5f),-.678f,.75f+1.02f*bend});
   V u=norm(cr(Z,n)),v=cr(n,u);
   F r=.112f*h;
   for(int k=0;k<6;k++){
     F az=piA*k/3+.155f*sinf(phase+k)+bud.x;
     V spoke=u*cosf(az)+v*sinf(az),side=cr(n,spoke);
     V e=c+spoke*r*(1+.105f*rnd())+n*r*(.364+.159*sinf(k+.77f*phase));
     V wing=side*r*.517f;
     V mid=lerp(c,e,.735f)+n*(r*.031f);
     V a=mid-wing,b=mid+wing;
     tri(c,a,b,{0xc53c1a,2});
     quad(a,e-wing*.613,e+wing*.537,b,{k%2?0xff4021:0xff6b3c,2});
     line(e-wing*.612,e+wing*.533,.004f,{0xffac4a,2});
   }
   orb(c+n*.015,r*.29,{0x402128,2});orb(c+n*.026,r*.193,{0xdeb323,2});
 }
 seed=keep;
}
