// A bay pony. Local frames keep the coat, ink and tack registered through a turn.
namespace bay {
constexpr int coat=92, outline=93, flat=94, velvet=95;
constexpr int honey=0xc06b3f, chestnut=0xb05836, plum=0x442436, blue=0x147e85, cream=0xffe8ba;
unsigned swatch(int color,int layer){return unsigned(color)|(unsigned(layer)<<24);}
V arc(V a,V b,V c,F t){return lerp(lerp(a,b,t),lerp(b,c,t),t);}
struct Rib{V c;F r,d;};
struct Shape{V p,n;F u,v;};
void skin(Shape a, Shape b, Shape c,int color,int layer,int k,F weight){
 for(auto h:{a,b,c})verts.push_back({h.p,h.n,swatch(color,layer),k,h.u,h.v});
 if(weight>0)for(auto h:{a,b,c}){
  F extra=weight*(.941f+.101f*sinf(h.u*12.3f+layer)+.084f*cosf(h.v*5.f+h.u*5.61f));
  verts.push_back({h.p+h.n*extra,h.n,swatch(0x301e2b,layer),outline,h.u,h.v});
 }
}
template<class FN>void sheet(FN pos,int n,int m,int color,int idx,int k,F inkWidth=0){
 vector<Shape> row(m+1),pr(m+1);
 for(int i=0;i<=n;++i){
  F u=F(i)/n;
  for(int j=0;j<=m;++j){
   F v=F(j)/m;
   row[j]=pos(u,v);
   if(i&&j){
    skin(pr[j-1],row[j-1],row[j],color,idx,k,inkWidth);
    skin(pr[j-1],row[j],pr[j],color,idx,k,inkWidth);
   }
  }
  pr.swap(row);
 }
}
// Successive sections share the same side axis. Roll along the axis is
// avoided even when the hock flexes back across the vertical.
// Store two contact points on the outer leather. The keeper and buckle
// are pinned to these points even when the spine bends under tension.
struct Fasten{V mid,top;};
void loft(initializer_list<Rib> controls,V side,int color,int layer,F width,int steps=2,int ring=14,Fasten *fit=nullptr){
 vector<Rib> r(controls);
 auto get=[&](int i){return r[clamp(i,0,int(r.size()-1))];};
 auto at=[&](F u){
  F h=sat(u)*(r.size()-1);int i=min((int)h,(int)r.size()-2);
  F t=h-i;Rib a=get(i-1),b=get(i),c=get(i+1),d=get(i+2);
  F p=t*t*(3-2*t),q=.39f*t*(1-t)*(1-t),o=.39f*t*t*(1-t);
  auto f=[&](auto x,auto y,auto z,auto w){return y*(1-p)+z*p+(z-x)*q+(y-w)*o;};
  return Rib{f(a.c,b.c,c.c,d.c),max(.001f,f(a.r,b.r,c.r,d.r)),max(.001f,f(a.d,b.d,c.d,d.d))};
 };
 Rib shape;V axis,perp,bin;F dr,dd;
 auto surf=[&](F u,F v){
  if(v==0){
    shape=at(u);Rib a=at(u-.007f),b=at(u+.007f);
    axis=norm(b.c-a.c);perp=norm(cr(side,axis));bin=cr(axis,perp);
    F L=max(.00001f,len(b.c-a.c));
    dr=(b.r-a.r)/L;dd=(b.d-a.d)/L;
  }
  F x=sinf(2*piA*v),y=cosf(2*piA*v);
  V normal=norm((perp-axis*(x*dr))*(x/shape.r)+(bin-axis*(y*dd))*(y/shape.d));
  return Shape{shape.c+perp*(x*shape.r)+bin*(y*shape.d),normal,u,2*piA*v};
 };
 sheet(surf,steps*(r.size()-1),ring,color,layer,coat,width);
 if(!fit)return;
 const bool neck=layer==181;
 const F place=neck?.441f:.572f;
 const F length=len(at(place+.002).c-at(place-.002).c)/.004f;
 const F w=(neck?.116f:.107f)/max(.88f,length);
 auto leather=[&](F a,F b,F offset){
  F turn=b*2*piA;
  F weight=1.f+.087f*sinf(turn*3.0f+.11f)+.048f*cosf(turn*5.0f+.34f);
  F u=place+w*(a*weight+.14f*sinf(turn*2.f-.5f)-.653f*sinf(turn)*(neck?.65f:1.f));
  surf(u,0); Shape q=surf(u,b);
  q.p+=q.n*offset;
  q.u=a*.5f+.5f;q.v=b;
  return q;
 };
 for(int j=0;j<2;j++){
   auto strip=[&](F a,F b){return leather((2*a-1)*(j?.734f:1.f),b,j?.043f:.029f);};
   sheet(strip,5,52,j?blue:0x321c2a,j?187:184,coat);
 }
 // Close the edge between the painted lip and the coat at grazing angles.
 for(F e:{1.f,-1.f}){
    sheet([&](F a,F b){return leather(e,b,-.024f+.054f*a);},1,52,0x331e29,184,coat);
 }
 // Local surface normal at the near shoulder points toward the lens.
 const F direction=perp.z>0.f?1.f:-1.f;
 fit->mid=leather(0,neck?.0f:.057f*direction,.054f).p;
 fit->top=leather(0,.091f*direction,.061f).p;
}
void oval(V p,V u,V v,V w,int color,int layer,F weight=0,int medium=coat){
 auto form=[&](F a,F b){
  F t=piA*(a-.5f),x=sinf(t),y=cosf(t)*sinf(2*piA*b),z=cosf(t)*cosf(2*piA*b);
  V n=norm(u*(x/dot(u,u))+v*(y/dot(v,v))+w*(z/dot(w,w)));
  return Shape{p+u*x+v*y+w*z,n,a,b*2*piA};
 };
 sheet(form,11,20,color,layer,medium,weight);
}
template<class FN>void stroke(FN pos,F rad,int col,int n=10,F fade=.22f){
 V p=pos(0.f);
 for(int i=1;i<=n;i++){
  F u=F(i)/n;V q=pos(u);
  line(p,q,rad*(1-fade*sq(2*u-1)),{col,12});p=q;
 }
}
void tread(V top,V foot,V U,F motion,F reach,F strain,bool fore,bool nearSide,int layer){
 const int c=nearSide?honey:0x8d402e;
 F w=fore?.93f:1.f;
 // The fore knee opens toward travel. The hind leg flexes at the
 // stifle, then the hock folds in the opposite direction.
 V toe=foot+Z*.201f;
 V ankle=foot+Z*.40f-U*(.062f+.068f*motion);
 V hock=lerp(ankle,top,fore?.448f:.377f)+U*(fore?.044f+.291f*motion:-.19f-.24f*motion);
 V joint=lerp(hock,top,.519f)+U*(fore?-.045f-.057f*strain:.216f+.168f*motion);
 V thigh=top+Z*.29f+U*(fore?-.039f:.113f);
 V link=lerp(hock,ankle,.585f)-U*(.026f*reach);
 loft({{thigh+Z*.14f,.02f,.02f},{thigh,.178f*w,.171f*w},{top,fore?.214f:.298f,.185f},{joint,fore?.133f:.19f,.132f},{lerp(joint,hock,.71f),.084f*w,.089f},{hock,.107f*w,.101f},{link,.069f*w,.073f},{ankle,.096f,.091f},{toe,.105f,.096f}},front,c,layer,.021f);
 // The lowest ring is parallel to the cloth, independent of shin angle.
 auto pt=[&](F a,F b){return foot+Z*a+U*b;};
 loft({{pt(.245f,-.023f),.094f,.09f},{pt(.216f,-.02f),.123f,.123f},{pt(.078f,.024f),.175f*w,.146f},{pt(.026f,.025f),.176f*w,.15f},{pt(.021f,.025f),.149f*w,.13f}},front,nearSide?0x4a3043:0x332130,layer+4,.021f,1,20);
 stroke([&](F u){F a=(u-.5f)*3.3f;return pt(.23f,-.022f+.12f*sinf(a))+front*(.117f*cosf(a));},.015f,0x2b1b2a,11,.12);
 stroke([&](F u){F a=(u-.47f)*1.65f;return pt(.079f-.01f*u,.025f+.178f*w*sinf(a))+front*(.151f*cosf(a));},.010f,nearSide?0xb0806b:0x74515a,8,.56);
}
// One skull for the wide shots, the insert and the reverse angle. Lids,
// harness and nostrils use the same surface parameters as the muzzle.
struct Profile{
 V C,A,D,N;
 static constexpr int rows=12;
 struct Node{F x,h,w,z;};
 Node section(F u) const {
  const Node r[rows]={{-.767,.002,.002,0},{-.682,.31,.295,-.012},{-.47,.556,.401,-.063},{-.174,.632,.482,-.104},{.103,.575,.476,-.079},{.346,.451,.398,.009},{.61,.373,.334,.054},{.822,.367,.328,.049},{1.048,.403,.352,.05},{1.25,.31,.279,.049},{1.354,.171,.168,.055},{1.397,.002,.002,.058}};
  int i=0;
  while(i<rows-2&&u>r[i+1].x)i++;
  Node a=r[max(i-1,0)],b=r[i],c=r[i+1],d=r[min(i+2,rows-1)];
  F t=sat((u-b.x)/(c.x-b.x)),p=t*t*(3-2*t),q=t*(1-t)*(1-t)*(c.x-b.x)/(c.x-a.x),o=t*t*(1-t)*(c.x-b.x)/(d.x-b.x);
  auto f=[&](F x,F y,F z,F w){return y*(1-p)+z*p+(z-x)*q+(y-w)*o;};
  return {u,f(a.h,b.h,c.h,d.h),f(a.w,b.w,c.w,d.w),f(a.z,b.z,c.z,d.z)};
 }
 Shape surf(F u,F v,F lift=0)const{
  auto r=section(u),a=section(u-.002f),b=section(u+.002f);
  F s=sinf(v),c=cosf(v);
  V n=norm(D*(s/r.h)+N*(c/r.w)-A*(250.f*((s*(b.h-a.h)+b.z-a.z)*s/r.h+c*c*(b.w-a.w)/r.w)));
  return {C+A*u+D*(r.z+r.h*s)+N*(r.w*c)+n*lift,n,u,v};
 }
 V p(F u,F v,F rise=.012f)const{return surf(u,v,rise).p;}
 void patch(F s,F a,F rx,F ry,F lift,int color,F tilt=0,int idx=211)const{
  auto z=[&](F u,F v){
    F x=u*cosf(2*piA*v),y=u*sinf(2*piA*v);return surf(s+rx*x,a+ry*y+tilt*x,lift+.014f*(1-u*u));
  };
  sheet(z,5,26,color,idx,flat);
 }
 void strap(F s,F a,F e,F b,F size)const{
  for(int i=0;i<2;i++){
   F w=size*(i?.68f:1.f),L=len(V{e-s,(b-a)*.42f,0});
   auto band=[&](F u,F v){
    F cheek=sm(.37f,1.21f,abs(e-s));
    F center=cheek*(-.083f*sinf(piA*u)+.028f*sinf(2*piA*u));
    F paint=1.f+.113f*sinf(9.7f*u+.2f)+.045f*sinf(17.f*u);
    F z=(2*v-1)*w*paint/L;
    auto q=surf(s+(e-s)*u+z*(a-b)*.42f,a+(b-a)*u+z*(e-s)/.42f+center*(a>1.f?-1.f:1.f),i?.039f:.023f);
    q.u=v;q.v=u;return q;
   };
   sheet(band,24,4,i?blue:0x301d29,i?187:213,coat);
  }
 }
};
V head(V H,V U,V side,F angle,F yaw,string mood,F strain,F droop){
 F t=timeS;
 bool sad=mood=="sad",start=mood=="dumb",push=mood=="strain",mean=mood=="cross",watch=mood=="watch",proud=mood=="proud",tired=mood=="bored",munch=mood=="happy";
 V along=U*cosf(yaw)+side*sinf(yaw),N=side*cosf(yaw)-U*sinf(yaw);
 F tilt=angle-.485f;
 V A=along*cosf(tilt)+Z*sinf(tilt),D=Z*cosf(tilt)-along*sinf(tilt);
 V C=H-along*.14f+Z*.157f+side*.071f;
 Profile h{C,A,D,N};
 auto S=[&](F x,F y,F z){return C+A*x+D*y+N*z;};
 sheet([&](F u,F v){return h.surf(-.767f+2.164f*u,2*piA*v);},48,36,honey,210,velvet,.029f);
 F twitch=.347f*hit(17.579,17.68,17.927)+.23f*hit(.556,.711,.952)-.12f*hit(.84,.948,1.124)+.29f*hit(3.31,3.44,3.62)+.18f*hit(31.361,31.515,31.726);
 for(F f:{-1.f,1.f}){
  F lean=-.193f+.337f*f+f*twitch-.432f*strain+.213f*start+.048f*sinf(5*t+f);
  V ear=along*sinf(lean)+Z*cosf(lean),bend=along*cosf(lean)-Z*sinf(lean);
  V P=S(-.341f+.052f*f,.283f,.202f*f);
  auto e=[&](F u,F v,F z){return P+ear*u+bend*v+N*z;};
  loft({{P,.073,.073},{e(.185,0,0),.137,.109},{e(.405,.011,.053*f),.14,.095},{e(.618,.044,.088*f),.067,.048},{e(.692,.06,.10*f),.006,.004}},N,honey,212,.024);
  stroke([&](F a){return e(.33+.272*a,-.037+.073*a,.053*f+.092+.033*a*f-.047*a*a);},.041,0x812e34,12,.76);
 }
 // Nose band with a gold cheek ring. Blinking and gaze are independent of head turn.
 for(F f:{1.f,-1.f}){
  F base=f>0?0:piA;
  auto v=[&](F a){return base+a*f;};
  h.strap(.586,v(-1.54),.655,v(1.61),.081);
  h.strap(-.67,v(-.209),.625,v(-.146),.083);
  h.strap(.476,v(-1.47),.615,v(-.129),.052);
  V pin=h.p(.611,v(-.089),.031);
  oval(pin,A*.132,D*.132,N*.054,0x311c28,213);
  oval(pin+N*(.018f*f),A*.099,D*.099,N*.061,0xffce61,213);
  oval(pin+N*(.078f*f),A*.036,D*.036,N*.012,0x442531,213,0,flat);
  stroke([&](F u){F a=.68f+1.36f*u;return pin+N*(.069f*f)+A*(.062f*cosf(a))+D*(.071f*sinf(a));},.014,0xfff3af,8,.81);
  h.patch(1.236,v(.646),.086,.171,.009,0x3b2130,f*.046);
  h.patch(1.216,v(.74),.033,.042,.026,0xa25d4a);
  F blink=max({hit(.858,.915,.996),hit(3.25,3.349,3.422),hit(3.963,4.027,4.108),hit(11.256,11.342,11.464),hit(17.533,17.606,17.669),hit(31.29,31.38,31.525)});
  F high=(1-blink)*(munch?.02f:tired||proud?.293f:push?.49f:sad?.56f:1.f);
  F s=.096f,a=.383f;
  F rx=.168f+.045f*(start||watch),ry=.377f*high;
  F sl=(mean||push?-.12f:sad?.11f:proud?.092f:0);
  if(high>.114f){
    h.patch(s,v(a),rx+.029,ry+.061,.014,0x301b2c,f*sl);
    h.patch(s,v(a),rx,ry,.037,0xfff6e8,f*sl);
    F gaze=(watch?-.018f:push?.053f:proud?-.06f:start?.013f:.058f)-.111f*hit(3.624,3.781,4.21);
    F level=watch?-.121f:push?-.071f:start?-.022f:sad?-.02f:-.012f;
    if(t>=17.5f&&t<19.1f){
      // Gaze travels before the muzzle. Compensate for the steep angle of the bridge.
      gaze=.048f+.061f*ramp(17.532,17.658);level=.041f-.069f*ramp(17.573,17.729);
    }
    h.patch(s+gaze,v(a+(level+.204f*gaze)*high+sl*gaze/rx),.061f,min(.147f,ry*.687f),.056,0x2d1c2c);
    if(high>.77f)h.patch(s+gaze+.016f,v(a+(level+.204f*gaze)*high+sl*gaze/rx+.071f),.014,.028,.076,0xfff7df);
  }else{
    stroke([&](F x){return h.p(s+(x-.5f)*.333f,v(a+.112f*sinf(piA*x)-.09f*(1-x)),.048);},.023,0x2e1d27,10,.42);
  }
  F b=push||mean?-.302f:sad?.247f:start?.058f:tired?.022f:-.057f;
  stroke([&](F x){return h.p(s+(x-.53f)*.414f,v(a+ry+.139f+.071f*sinf(piA*x)+b*(x-.45f)),.043);},.036,0x301e2a,11,.6);
 }
 if(push){
  h.patch(1.037,-.434,.231,.32,.012,0x341e29,.143);
  h.patch(1.037,-.434,.195,.241,.032,0xfff3cb,.143);
  for(F u:{-.091f,0.f,.091f})stroke([&](F a){return h.p(1.037+u,-.644f+.431f*a+u*.65f,.055);},.009,0x693646);
 }else if(start||watch){
  h.patch(1.055,-.385,.093f+.026f*start,.306,.022,0x301b2b);
  h.patch(1.081,-.528,.064,.104,.044,0xc15751);
 }else{
  stroke([&](F a){return h.p( .874+.387*a,-.459+.249*a+(sad?.181:proud||munch?-.169:-.065)*sinf(piA*a),.018);},.02,0x391e2b,15,.33);
 }
 // Wind-swept forelock, held slightly off the forehead.
 F wind=.095f*strain+.022f*sinf(13*t);
 auto fringe=[&](F u){return arc(S(-.581,.187,.306),S(-.345,.807,.379),S(.251,.43,.26),u);};
 loft({{S(-.715,.014,.153),.012,.011},{fringe(0),.127,.193},{fringe(.35),.162,.212},{fringe(.695),.131,.181},{fringe(.91),.073,.124},{S(.302,.405+wind,.308),.008,.01}},N,plum,214,.023);
 stroke([&](F x){return fringe(.14+.686*x)+N*(.199f-.043f*x)+D*.069f;},.014,0xae6255,12,.82);
 loft({{S(-.37,.455,.292),.091,.075},{S(-.576,.353,.24),.138,.152},{S(-.821,.189+wind,.276),.090,.083},{S(-1.027,.149+1.51*wind,.234),.006,.004}},N,plum,214,.02);
 return t<1.39f?h.p(1.321,-.175,.001):h.p(1.137,-.303,.055);
}
V yoke(V B,V H,V U,V side,F strain,F droop){
 auto P=[&](F x,F z,F f=0){return B+U*x+Z*z+side*f;};
 F t=timeS;
 Fasten trunk,throat;
 F breath=.026f*sinf(t*5.94f)+.026f*strain*sinf(t*19);
 loft({{P(-1.549,-.04),.014,.02},{P(-1.455,-.034),.464,.337},{P(-1.15,-.03),.759,.53},{P(-.762,-.027),.82,.578},{P(-.377,-.081),.804,.556},{P(.119,-.145),.79+breath,.553},{P(.604,-.107),.836,.572},{P(.984,-.036),.934,.582},{P(1.262,-.056),.813,.483},{P(1.468,-.107),.522,.316},{P(1.513,-.125),.018,.017}},side,chestnut,180,.028,3,28,&trunk);
 V root=P(.921,.127),poll=H-U*.244+Z*.158;
 V axis=norm(poll-root),along=norm(U*axis.z-Z*dot(axis,U));
 auto L=[&](F u,F a,F b=0){return lerp(root,poll,u)+along*(a-.084f*sinf(piA*u))+side*b;};
 loft({{L(-.057,0),.401,.32},{L(.149,0),.658,.499},{L(.382,0),.562,.437},{L(.691,0),.403,.343},{L(.922,0),.372,.368},{poll,.223,.223}},side,honey,181,.028,3,20,&throat);
 
 for(int i=0;i<6;i++){
  F u=.545f+i*.08f,h=.13f+.044f*sinf(3.3f*i+t*5);
  loft({{L(u+.074,-.239,.116),.135,.103},{L(u,-.367,.08),.15,.125},{L(u-.079,-.523,.06),.111,.109},{L(u-.155+.066*strain,-.484-h-.062*strain,.066),.004,.008}},side,0x412133,182,.017,2,11);
 }
 // Saddle leather sags under its own weight and tightens with the pull.
 V ring=P(-1.081,.446,.514),end=trunk.mid;
 auto binder=[&](F u,F v,int j){
   F arc=sinf(u*piA);
   F width=(j?.066f:.092f)*(1+.094f*sinf(7.f*u+.6f));
   V p=lerp(ring,end,u)+side*(.097f*arc+.022f*j)
    +Z*((2*v-1)*width-(.127f-.084f*strain)*arc-.026f*arc*sinf(u*6.1f));
   return Shape{p,side,u,v};
 };
 for(int j=0;j<2;j++){
  sheet([&](F u,F v){return binder(u,v,j);},19,3,j?0x934129:0x351c27,183,coat);
 }
 stroke([&](F u){return binder(.19f+u*.63f,.804f,1).p+side*.007f;},.012f,0xe98653,14,.86f);
 loop(ring+side*.042,U*.141,Z*.141,.047,{0x301b27,1},22);
 loop(ring+side*.084,U*.128,Z*.128,.036,{0xffc350,2},22);
 V fixed=trunk.top,latch=throat.mid;
 V normal=norm(cr(side,latch-fixed));
 auto stay=[&](F u,F v,int j){
  V p=arc(fixed,lerp(fixed,latch,.51f)+side*.131f-Z*.077f,latch,u)
       +normal*((2*v-1)*(j?.059f:.083f))+side*(.016f*j);
  return Shape{p,side,v,u};};
 for(int j=0;j<2;j++)sheet([&](F u,F v){return stay(u,v,j);},11,3,j?blue:0x2b1d2b,j?187:184,coat);
 V pin=latch+side*.029;
 oval(pin,along*.116,axis*.112,side*.052,0xffc153,185,.021);
 oval(pin+side*.053,along*.04,axis*.04,side*.012,0x74382b,185,0,flat);
 oval(pin+side*.048+Z*.062-U*.023,U*.03,Z*.016,side*.012,0xffefae,185,0,flat);
 // Enamel buckle and tongue, hand-shaped with a rounded outside corner.
 V c=end+side*.057;
 V ux=norm(U-Z*.112f),uz=norm(Z+U*.112f);
 auto border=[&](F u){
   F a=u*2*piA,si=sinf(a),co=cosf(a);
   auto edge=[](F x){return x*1.106f/sqrtf(x*x+.224f);};
   return c+ux*(.135f*edge(co))+uz*(.102f*edge(si));};
 for(int j=0;j<2;j++)stroke([&](F u){return border(u)+side*(j*.027f);},j?.023:.039,j?0xffbf50:0x2f1925,28,0);
 stroke([&](F u){return border(.178f+.22f*u)+side*.051f;},.012f,0xfff7bf,8,.71);
 line(c+side*.028+ux*.152,c+side*.042-ux*.029,.017,{0xffd673,2});
 // The length of the tail follows the pelvis with increasing delay.
 auto pt=[&](F x){
  F lift=.48f*strain*x*x+.163f*sinf(6*t-x*2.5f)*x*x;
  return P(-1.212f-1.344f*x-.116f*sinf(2*piA*x)+.1f*lift,.326f-1.172f*sm(.03,.825,x)+lift+.274f*sm(.766,1,x),-.113+.207*sinf(t*3.6-.93*x)*x);
 };
 loft({{pt(0),.128,.129},{pt(.161),.146,.129},{pt(.356),.127,.118},{pt(.591),.175,.154},{pt(.809),.228,.196},{pt(.947),.118,.109},{pt(1),.006,.005}},side,plum,186,.024,3,14);
 stroke([&](F a){F x=.149+.736*a;return pt(x)+side*(.132+.055*sm(.387,.781,x));},.015,0xa15e56,13,.73);
 return ring+side*.098f;
}
}
