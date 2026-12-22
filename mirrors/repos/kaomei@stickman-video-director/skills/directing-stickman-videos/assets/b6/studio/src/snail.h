// A single track for the focus, foot and shell in both directions.
// The neck looks ahead of the turn, the tentacles lag the head.
V trail(F s){
 const V a={-1.613f,.149f,.0008f}, b={-1.27f,-.565f,.0008f},c={-1.512f,-1.411f,.0008f},d={-.965f,-1.53f,.0008f};
 V j=lerp(a,b,s),k=lerp(b,c,s),l=lerp(c,d,s);
 return lerp(lerp(j,k,s),lerp(k,l,s),s);
}
V snailAxis(F s,F spin){
 V dir=norm(trail(s+.0008f)-trail(s-.0008f));
 return dir*cosf(piA*spin)+cr(dir,Z)*sinf(piA*spin);
}
void snail(V root,F t,F s){
 auto travel=[](F t){return move(t,16.28,17.89)-move(t,19.77,20.86);};
 F going=sm(0,.11f,s)*sm(1,.89f,s);
 F windup=hit(19.07,19.324,19.506);
 F turn=move(t,19.426,19.879),lead=move(t,19.321,19.749);
 F phase=18.82f*s, crawl=sinf(phase)*going;
 F tense=move(t,18.343,18.649)-move(t,19.14,19.43);
 F blink=hit(18.311,18.38,18.46)+hit(19.356,19.439,19.517);
 V f=snailAxis(s,turn),axis=cr(f,Z),dir=snailAxis(travel(t+.024f),lead);
 V u=horizon(),n=cr(u,Z);
 F slump=sinf(lead*piA);
 F away=move(t,20.002,20.333);
 V glance=n*cosf(2.57f*away)-u*sinf(2.57f*away);
 V cheek=cr(Z,glance);
 Mat skin{0x97ce58,37},dark{0x2c1c29,38},toe{0xffed9c,38};
 // Thin contact stain, seated on the path, between sole and earth.
 for(int layer=0;layer<2;layer++){
   V base=root-Z*(.00061f-.00022f*layer)-f*.021f;
   for(int i=0;i<34;i++){
    auto at=[&](F a){return base+f*((.155f-.015f*layer)*cosf(a))+axis*((.060f-.014f*layer)*sinf(a));};
    tri(base,at(i*piA/17.f),at((i+1)*piA/17.f),{layer?0x35222a:0x483234,38});
   }
 }
 // Continuous mesh for the broad, weight-bearing foot. Only its upper
 // surface undulates as compression waves travel backwards.
 V q[21],qN[21];
 for(int i=0;i<=32;i++){
   F x=i/32.f;
   F wave=sinf(phase+11.83f*x)*going;
   F form=powf(max(.001f,sinf(x*piA)),.593f)*(.663f+.472f*x);
   F r=(.0495f+.0031f*wave)*form;
   F h=(.044f+.0048f*wave)*form;
   V p=root+f*(-.173f+.298f*x+.009f*crawl*(x-.5f));
   V last={},ln={};
   for(int j=0;j<=20;j++){
    F a=j*piA*.1f;
    V N=norm(axis*(cosf(a)*.8f)+Z*sinf(a));
    V v=p+axis*(r*cosf(a))+Z*(h*max(.0f,.341f+.659f*sinf(a)));
    if(i&&j){
     Mat color=j>=12&&j<20?toe:skin;
     tri(q[j-1],last,v,color,qN[j-1],ln,N);
     tri(q[j-1],v,q[j],color,qN[j-1],N,qN[j]);
    }
    if(j){q[j-1]=last;qN[j-1]=ln;}
    last=v;ln=N;
   }
   q[20]=last;qN[20]=ln;
 }
 V base=root+f*.067f+Z*.022f;
 V H=root+dir*(.127f+.009f*crawl-.023f*tense+.009f*windup)+n*.017f
      +Z*(.119f+.023f*tense-.033f*slump-.014f*windup+.003f*crawl);
 V elbow=root+dir*(.117f-.018f*tense)+n*.009f+Z*.021f;
 for(int i=0;i<=20;i++){
   F x=i*.05f;
   V p=lerp(lerp(base,elbow,x),lerp(elbow,H,x),x);
   V z=norm(lerp(elbow-base,H-elbow,x)),side=norm(cr(z,cr(dir,Z))),across=cr(z,side);
   V last={},ln={};
   for(int j=0;j<=20;j++){
    F a=j*piA*.1f;
    V N=side*cosf(a)+across*sinf(a);
    V v=p+N*(.0287f-.0056f*sinf(x*piA)+.0019f*slump);
    v.z=max(root.z+.001f,v.z);
    if(i&&j){
     tri(q[j-1],last,v,skin,qN[j-1],ln,N);
     tri(q[j-1],v,q[j],skin,qN[j-1],N,qN[j]);
    }
    if(j){q[j-1]=last;qN[j-1]=ln;}
    last=v;ln=N;
   }
   q[20]=last;qN[20]=ln;
 }
 orb(H,.041f,skin);
 V E=H+glance*.0385f-Z*.002f;
 F shock=hit(18.53,18.694,19.018);
 if(shock<.36f){
  V L=E-cheek*.016f+Z*.004f,R=E+cheek*.016f+Z*(.005f-.007f*tense);
  bow(L,E+Z*(-.023f+.037f*tense+.029f*move(t,19.049,19.35))+glance*.003f,R,.0031f,dark);
  orb(L,.0031f,dark);orb(R,.0031f,dark);
 }else{
  orb(E,.005f+.005f*shock,dark);
 }
 for(int k:{-1,1}){
   F wobble=.004f*going*sinf(phase+.5f*k)+.0056f*shock*k;
   V P=H+norm(u-.5f*n*away)*(.036f*k+.006f*sinf(phase)*going-.016f*tense)+Z*(.074f+.004f*tense+.0024f*k+wobble-.008f*slump);
   V A=H+Z*.018f+u*(.013f*k),B=H+Z*.057f+u*(.028f*k+.006f*crawl-.017f*tense);
   bow(A,B,P,.0054f,dark,10);
   bow(A+n*.003f,B+n*.003f,P+n*.003f,.0034f,skin,10);
   F h=.033f*(1-blink);
   auto shellStart=verts.size();
   ball(P,{.032f,.031f,h+.0042f},{0x34222d,37});
   for(auto j=shellStart;j<verts.size();j++)verts[j].u=dot(verts[j].n,glance);
   if(blink>.892f)continue;
   ball(P+glance*.0045f,{.0278f,.028f,h},{0xfffdfa,37});
   // Pupil and catchlight are seated on the eyeball, with a short
   // independent glance, a flinch, and a look back under the boulder.
   F dx=.0118f-.009f*move(t,17.87,18.1)+.008f*move(t,18.194,18.31)-.021f*move(t,18.315,18.46)-.0012f*k;
   F dz=.002f+.011f*tense-.005f*windup;
   V pupil=P+glance*(.0045f+.028f*sqrtf(max(0.f,1-sq(dx/.0278f)-sq(dz/.033f))))+cheek*dx+Z*(dz*(1-blink));
   F rad=.0096f+.0025f*shock;
   ball(pupil,{rad,rad,.013f*(1-blink)},dark);
   orb(pupil+glance*(rad-.0004f)-cheek*.003f+Z*.005f,.0031f*(1-blink),{0xfffef6,38});
 }
 // The coil is painted in shell coordinates. It cannot detach or
 // jump to the far cheek when either the camera or the body rotates.
 V C=root-f*(.041f+.0035f*crawl)+Z*(.115f+.0025f*crawl+.003f*windup);
 Vertex ring[49];
 F lean=.13f+.046f*crawl-.17f*windup+.08f*slump;
 for(int i=0;i<=28;i++){
  F a=i*piA/28.f;
  Vertex last={};
  for(int j=0;j<=48;j++){
    F b=j*piA/24;
    F x=cosf(b)*sinf(a),y=sinf(b)*sinf(a);
    V pt=C+f*(x*.101f)+Z*(y*.096f)+axis*(.066f*cosf(a));
    V N=norm(f*(x/.101f)+Z*(y/.096f)+axis*(cosf(a)/.066f));
    Vertex v={pt,N,0xf4a236,37,x*cosf(lean)-y*sinf(lean),y*cosf(lean)+x*sinf(lean)};
    if(i&&j)verts.insert(verts.end(),{ring[j-1],last,v,ring[j-1],v,ring[j]});
    if(j)ring[j-1]=last;
    last=v;
  }
  ring[48]=last;
 }
}
