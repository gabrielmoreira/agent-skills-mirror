// Tall, wind-combed foreground tufts. Keep the centre of the stone's
// approach and the footpath along the lever clear for the action.
void fringe(){
 unsigned prev=seed;
 // At the grassy lip of the path, staggered fans overlap the boots.
 // Tuck the fans under the lever on the following reverse-angle cut.
 if(timeS<3.01f){
  seed=285791;
  for(int i=0;i<119;i++){
    F x=-.647f+1.983f*rnd(),y=-.173f-1.342f*rnd();
    F lane=sm(.143f,.557f,abs(x-.115f+.043f*sinf(y*8)));
    F margin=sm(-.65f,-.29f,x)*sm(1.24f,.91f,x);
    F rim=sm(.108f,.739f,-y+.171f*lane+.092f*cosf(14*x+3*y));
    F wind=.102f*sinf(3.94f*timeS-2.61f*x+3.12f*y);
    F lean=.17f*cosf(6*x-4*y)+wind;
    F height=(.367f+.092f*cosf(7*x+4*y)+.083f*sinf(19*y)+.085f*rnd())*(.76f+.41f*sm(.41f,.94f,-y));
    height*=rim*(.482f+.651f*lane)*margin;
    if(height<.069f)continue;
    // Show the backward catch step without clearing the tuft at the stone.
    height*=1.f-.71f*sm(.126f,.355f,x)*sm(1.304f,.961f,x);
    for(int j=0;j<10;j++){
      F fan=(j-4.5f)*.214f;
      V foot={x+.034f*fan,y+.06f*(rnd()-.5f),-.021f};
      V wide={.0064f+.0121f*rnd(),.021f*(rnd()-.5f),0};
      F h=height*(.56f+.54f*rnd()-.12f*fan*fan);
      V bend={h*(lean+.67f*fan+.336f*(rnd()-.5f)),h*.41f*(rnd()-.5f),0};
      F tint=-1.f-rnd();
      auto leaf=[&](F t,F side){
        V pos=foot+Z*(h*t)+bend*(t*(.24f+.76f*t))+wide*((1.f-t)*(.79f+.69f*t)*side);
        verts.push_back({pos,{0,-.8f,.6f},0xa6cb3d,9,tint,t});
      };
      leaf(0,-1);leaf(0,1);leaf(.6f,-1);
      leaf(.6f,-1);leaf(0,1);leaf(.6f,1);
      leaf(.6f,-1);leaf(.6f,1);leaf(1,0);
    }
  }
 }
 seed=359712;
 for(int i=0;i<889;i++){
  bool near=i>=695;bool west=i<365||near;
  F x=west?-.58f+2.34f*rnd():1.99f+2.95f*rnd();
  F away=west?.68f+.99f*rnd():1.139f+.781f*rnd();
  if(near)away+=.853f;
  F y=-away-.087f*sinf(5.36f*x);
  F thick=.54f*sinf(x*5.86f-y*2.86f)+.3f*cosf(x*11.3f+y*4.51f)+.16f*sinf(y*30.f);
  F mask=west?sm(-.61f,-.29f,x)*sm(1.8f,1.26f,x):sm(1.97f,2.44f,x)*sm(4.94f,4.39f,x);
  F high=west?(.476f+.202f*sm(.83f,1.33f,away)):(.327f+.327f*sm(.72f,1.1f,away));
  F h=high*mask*(.64f+.48f*rnd()+.436f*thick);
  if(!west){
    h*=1.f-.812f*sm(.65f,.212f,abs(x-3.051f+.027f*away));
    h*=.425f+.575f*sm(1.21f,1.851f,away);
  }
  if(west&&((timeS>=5.43f&&timeS<8.97f)||(timeS>=15.13f&&timeS<19.48f)))h*=.239f;
  // A worn patch follows the line from the rock to the path.
  if(west)h*=.982f-.485f*sm(.9f,.33f,abs(x-.241f*away-.181f))*sm(.452f,.795f,away);
  // Taller sheaves at the edges of the approach. The trampled strip
  // stays shallow in the middle, so both shoes read in the pullback.
  if(west){
    F bank=sm(.13f,.464f,abs(x-.214f*away-.181f));
    h*=(1.172f+.064f*bank+.139f*thick);
    if(near)h*=1.082f;
  }
  // The opening follows the bare earth even when the camera changes.
  h*=sm(.012f,.226f,walkMargin(x,-y));
  if(west)h*=(.324f+.676f*sm(.214f,.861f,abs(x-.24f*away)))*(.139f+.861f*sm(-.25f,.025f,x));
  F drift=.127f*sinf(3.12f*timeS-2.13f*x+1.17f*y)+.046f*sinf(5.4f*timeS-.97f*y);
  F curve=drift+.36f*cosf(5.4f*x+4.23f*y)+.27f*thick-.027f;
  V root={x,y,-.013f};
  int dark=west?0x477f39:0x206e36;
  int mid=west?0x86c043:0x4a9f48;
  int lit=west?0xb6e262:0x9ad754;
  for(int j=0;j<8;j++){
   F f=(j-3.5f)*.252f;
   V b=root+X*(.05f*f)+Y*(.106f*(rnd()-.5f));
   V u=X*((.0036f+.0082f*rnd())*(west?1.326f:2.39f))+Y*(.012f*(rnd()-.5f));
   F tall=h*(.39f+.646f*rnd()-.056f*f*f);
   V sweep=X*(tall*(curve+.574f*f+.633f*(rnd()-.5f)))+Y*(.661f*tall*(rnd()-.5f));
   if(west){
     // Denser roots stand upright while the longer tips bow into the wind.
     sweep.x*=1.03f+.21f*sinf(8.91f*j+1.11f*i);
   }
   // Some stalks open crosswise. Let the neighbours share the bend at
   // the base, then splay at different heights, like a loaded brush.
   F flag=.5f+.5f*cosf(11.374f*j+23.641f*i);
   F twing=west?.107f*sinf(41.668f*j+1.566f*i):0.f;
   if(west){
     u=u*(1.034f+.589f*flag);
     tall*=(.941f+.114f*flag)*(.951f+.136f*sinf(1.471f*i));
     sweep+=X*(.34f*tall*sinf(3.812f*i+15.26f*j));
     sweep+=Y*(.31f*tall*cosf(5.86f*i+6.87f*j));
   }
   V a=b+sweep*(.214f+.44f*twing)+Z*((.431f+.76f*twing)*tall),m=b+sweep*(.583f+twing)+Z*((.774f-.45f*twing)*tall);
   V tip=b+sweep+Z*(tall*(1-.104f*f*f)-(west?.163f*fabsf(sweep.x):0.f));
   Mat low={j%3?dark:mid,9},hue={j==5?dark:(j==2||thick>.46f?lit:mid),9};
   if(h<.03f||(j%4==2 && i%3)||(!west&&(j+i)%3==0))continue;
   // Each family shares a root direction. A few long bent seed heads cut across it.
   if(j==4&&i%(west?3:5)==0&&h>.283f){
    V head=tip+X*(-.038f+.115f*curve)+Z*(.116f+.017f*thick);
    V stem=lerp(tip,head,.61)+X*.018;
    V e=X*.003;
    quad(tip-e,tip+e,stem+e,stem-e,{0xbadc59,9});
    tri(stem-e,stem+e,head,{0xe2df85,9});
    for(int leaf=0;leaf<4;leaf++){
      V node=lerp(stem,head,leaf*.228f);
      tri(node-X*.002,node+X*.002,node+Z*.031+X*(leaf%2?.021:-.018),{0xe2df85,9});
    }
   }
   if(west){
     // UVs follow a blade. Its value stays with the same stalk in the wind.
     const F key=.5f+.5f*sinf(39.13f*i+13.727f*j);
     V n=norm(cr(u,tip-b));
     auto leaf=[&](V p,F r,F t){
       verts.push_back({p,n,(unsigned)mid,9,2.f+r,t});
       verts.back().color|=unsigned(1+int(key*174))<<24;
     };
     auto strip=[&](V bot,V top,V w,V v,F r,F t){
       leaf(bot-w,-1,r);leaf(bot+w,1,r);leaf(top+v,1,t);
       leaf(bot-w,-1,r);leaf(top+v,1,t);leaf(top-v,-1,t);
     };
     // Overlapping sheaves. Some blades crease at the last joint
     // and turn their lit face to the sky. Motion follows the same root.
     if((j+2*i)%4==1&&tall>.142f){
       F sign=sweep.x>.0f?1.f:-1.f;
       tip=m+(tip-m)*.54f+X*(sign*tall*(.18f+.23f*key))+Z*(tall*(.118f-.32f*key));
     }
     if((j+7*i)%9==2&&tall>.21f){
       F sign=sweep.x>.0f?1.f:-1.f;
       V spine=lerp(a,m,.41);
       V far=spine+X*(sign*tall*(.27f+.26f*key))+Z*(tall*(.26f-.25f*key));
       V knuckle=lerp(spine,far,.41)+Z*(.1*tall);
       V cut=Z*.0091f;
       Mat light={key>.4f?0xc8e264:0x77aa39,9};
       tri(spine-cut,knuckle+cut,knuckle-cut,light);
       tri(knuckle-cut,knuckle+cut,far,light);
     }
     if((i+3*j)%5==2 && tall>.112f){
       // Longer lateral leaf: irregular zig at the tip, a deep fold at the root.
       V bud=lerp(b,a,.46f+.33f*key);
       F w=(key>.49f?1.f:-1.f)*tall*(.22f+.331f*flag);
       V dx=X*w+Y*(.41f*w)+Z*(tall*(.06f+.26f*key));
       V k=bud+dx*(.48f+.11f*flag)+Z*(.105f*tall);
       V width=Z*(.0048f+.0071f*key);
       leaf(bud,-.33f,.18f);leaf(k-width,-1,.45);leaf(k+width,1,.45);
       leaf(k-width,-1,.45);leaf(bud+dx,0,.95);leaf(k+width,1,.45);
     }
     V k=u*(.755f+.479f*key);
     strip(b,a,k*.729f,k,0,.42);
     strip(a,m,k,k*.511f,.42,.77);
     leaf(m-k*.511f,-1,.77);leaf(m+k*.511f,1,.77);leaf(tip,0,1);
     continue;
   }
   quad(b-u,b+u,a+u*.85f,a-u*.85f,low);
   quad(a-u*.85f,a+u*.85f,m+u*.53f,m-u*.53f,hue);
   tri(m-u*.53f,m+u*.53f,tip,{j%3?hue.c:lit,9});
   if(j==1&&i%9==3){
     V stalk=norm(tip-m)*.073f;
     quad(tip,tip+stalk*.56f+X*.009f,tip+stalk,tip+stalk*.56f-X*.009f,{0xe6dc7b,9});
   }
  }
  if(i%29==5&&h>.31f&&(!west||(i%2==0&&x>.38f))){
    V bud=root+Z*(.91f*h)+X*(curve*.51f*h);
    V right=norm(X+Y*(thick*.52f)),axis=norm(front+Z*(.39f+.18f*thick)),up=norm(cr(axis,right));
    line(root,bud,.004f,{0x366f30,9});
    F size=.04f+.022f*rnd();
    for(int q=0;q<8;q++){
      F r=piA*q*.25f+thick;
      V dir=right*cosf(r)+up*sinf(r),side=cr(axis,dir);
      quad(bud,bud+(dir*.62f-side*.26f)*size,bud+dir*size,bud+(dir*.62f+side*.26f)*size,{q%3?0xfffbf4:0xf6e0ea,9});
    }
    orb(bud+axis*.007f,.277f*size,{0xffaf09,9});
  }
 }
 // Thin outwards in low fans from the edge of the tall verge.
 // They share the same gusts, but never invade the snail's path.
 seed=45201;
 for(int i=0;i<592;i++){
   F x=-1.91f+4.64f*rnd(),y=-1.32f-1.492f*rnd();
   F patch=.43f*sinf(x*6.41-y*2.71)+.21f*sinf(13*x+y*5.14)+.36f*cosf(x-y*8);
   F edge=sm(-1.89f,-.38f,x)*sm(2.745f,1.57f,x)*sm(-2.79f,-1.98f,y);
   F h=(.084f+.235f*edge)*(.639f+.49f*patch+.259f*rnd());
   // Keep the stalks rooted along the verge even in a low-angle shot.
   y-=sm(-.122f,-.721f,x)*max(0.f,y+2.062f-.084f*patch);
   h*=1.f-.892f*sm(-.204f,-.73f,x);
   h*=sm(-.08f,.04f,walkMargin(x,-y));
   V stem={x,y,-.014f};
   F gust=.22f*sinf(3.12f*timeS-2.13f*x+1.17f*y);
   for(int j=0;j<7;j++){
     V foot=stem+X*(.106f*(rnd()-.5f))+Y*(.096f*(rnd()-.5f));
     F len=h*(.65+.62*rnd());
     V drift=(X*(.243f*(j-3)+gust+.24f*(rnd()-.4f))+Y*(rnd()-.5f))*len;
     V u=X*(.005f+.006f*rnd());
     F offset=.5f+.5f*sinf(31.24f*i+12.994f*j);
     V m=foot+drift*(.291f+.251f*offset)+Z*(len*(.53f+.173f*offset));
     V end=foot+drift+Z*(len*(.663f+.414f*rnd()));
     end.x+=len*.313f*cosf(2.24f*i-12.11f*j);
     end.z-=len*offset*.102f;
     Mat green={j%2?0x65873d:0x589842,9};
     quad(foot-u,foot+u,m+u*.55f,m-u*.55f,green);
     tri(m-u*.55f,m+u*.55f,end,{(j+i)%4?0x84bd4c:0xbaca69,9});
   }
 }
 // The low edge by the snail breaks up the horizontal join in the soil.
 seed=19233;
 for(int i=0;i<146;i++){
   F x=-2.32f+2.04f*rnd(),y=-2.071f-.29f*rnd()+.054f*cosf(6.2f*x);
   F h=(.022f+.06f*rnd())*(.65f+.31f*sinf(x*11.52f-y)+.27f*rnd());
   h*=.41f+.59f*sm(-.66f,-.27f,x);
   for(int j=0;j<5;j++){
     V b=V{x+.055f*(rnd()-.5f),y+.063f*(rnd()-.5f),-.012f};
     V u=X*(.0035f+.0026f*rnd());
     V tip=b+Z*(.02f+h*rnd())+X*(h*(rnd()-.58f+.14f*cosf(timeS*3.27f+x*7)));
     tri(b-u,b+u,tip,{j==0?0x84bc52:(i%3?0x338c54:0x4d9633),9});
   }
 }
 seed=prev;
}
