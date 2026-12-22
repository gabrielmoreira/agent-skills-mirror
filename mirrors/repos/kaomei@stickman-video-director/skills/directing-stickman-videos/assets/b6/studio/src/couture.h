// The tailor's head is a single local frame. Hairline, part, pencil and
// spectacles are registered on that frame, independent of the camera dolly.
namespace seam {
using bay::Shape;
constexpr int graphite=0x211924;
V polar(const Expression &s,F a,F b){
 return (s.N*cosf(a)+s.R*sinf(a))*cosf(b)+s.U*sinf(b);
}
F fringe(F q){
 // Asymmetric wave, part over the right brow and a short left sideburn.
 F front=sm(1.34,.61,abs(q-.08f));
 F temple=sm(1.234,.781,abs(q-.03f));
 F part=.109f*expf(-sq((q-.356f)/.158f));
 F fall=.354f*expf(-sq((q-.815f)/.369f));
 return -.128f+.928f*front-.118f*expf(-sq((q+.178f)/.419f))+.142f*temple+part-fall-.089f*expf(-sq((q+1.18f)/.192f))
        +.021f*sinf(5*q+.177f)+.007f*sinf(14*q+.58f);
}
void coiffure(const Expression& s,F flick){
 V C=s.H;F r=s.size*s.r;
 auto face=[&](F u,F v){
   V d=polar(s,(u*2-1)*piA,(v-.5f)*piA);
   return Shape{C+d*r,d,u,v};
 };
 bay::sheet(face,76,44,0xfffcf8,220,2);
 auto wave=[&](F u,F v){
   F q=(2*u-1)*piA;
   F base=fringe(q),b=base+v*(.5f*piA-base);
   // The swept lock springs a little later than the head on the double take.
   V d=polar(s,q,b);
   F volume=.053f+.089f*sm(.01f,.36f,v)+cosf(b)*(.021f*sinf(6*q+5.1f*v)+.012f*sinf(13*q-3*v));
   volume+=.141f*expf(-sq((q-.914f)/.534f)-sq((v-.273f)/.318f))*(1+.44f*flick);
   return Shape{C+d*(r*(1+volume)),d,q,v};
 };
 bay::sheet(wave,120,29,0x71402f,221,2);
 // Turn the outer edge back down to the head. The return is visible at both temples.
 bay::sheet([&](F u,F v){
   Shape w=wave(u,0);w.p=lerp(w.p,C+w.n*(r*.989f),v);w.v=-.01f;return w;
 },120,1,graphite,222,bay::flat);
 // One side part. Two tapered strokes swept in the same direction.
 auto tuft=[&](F x,F y,F z){return C+(s.R*x+s.U*y+s.N*z)*r;};
 bay::loft({{tuft(.57,.801,.32),.094f*r,.136f*r},{tuft(.501,.987+.034*flick,.323),.078f*r,.095f*r},
            {tuft(.392,1.082+.071*flick,.35),.051f*r,.068f*r},{tuft(.267,1.112+.045*flick,.374),.002,.005}},
            s.N,0x623927,223,.015f*r,6);
 bay::loft({{tuft(.491,.886,.194),.094f*r,.084f*r},{tuft(.405,1.044+.024*flick,.246),.044f*r,.041f*r},
            {tuft(.167,1.103+.018*flick,.314),.002f,.003f}},s.N,0x774834,223,.011f*r,5);
}
void pencil(const Expression& s,F jump,F angle){
 F r=s.size*s.r;
 V n=polar(s,-1.276,.456);
 V P=s.H+n*(r*1.127f)+(s.R*(.164f*jump)+s.U*(.525f*jump)+s.N*(.178f*jump))*s.size;
 V B=s.U*cosf(angle+.364f)-s.R*sinf(angle+.364f);
 V D=s.R*cosf(angle+.364f)+s.U*sinf(angle+.364f);
 bay::sheet([&](F u,F v){
   F q=v*2*piA;
   F body=.0245f*min(1.f,.034f+u*6.71f)*(1.f+.17f*sm(.756,.772,u));
   V radial=D*cosf(q)+s.N*sinf(q);
   F along=.445f*u-.191f;
   return Shape{P+(B*along+radial*body)*s.size,radial,u,q};
 },40,14,0xffb62f,224,2);
 bay::oval(P+B*(.254f*s.size),D*(.0278f*s.size),s.N*(.0278f*s.size),B*(.009f*s.size),graphite,225,0,bay::flat);
}
Expression portrait(V head,V R,V U,V N,F scale,F yaw,F pitch,F lag,F jump,F spin){
 // At a finite lens distance the tangent of a sphere is nearer than
 // its centre. Keep the projected diameter across the close-up cut.
 V C=head+N*(.217f*scale);
 F r=.437f*scale;
 r*=len(eye-C)/hypotf(len(eye-head),r);
 Expression s(C,R,U,N,r/.43f,.43f,yaw,pitch,0,true);
 s.offsetX=.006f;s.offsetY=.006f;s.scaleX*=.915f;s.scaleY*=.927f;
 coiffure(s,lag);
 pencil(s,jump,spin);
 return s;
}
void waistcoat(V chest,V H,V Vv,V Fw,F turn,F bend,F width=1){
 V R=H*cosf(turn)-Fw*sinf(turn),N=Fw*cosf(turn)+H*sinf(turn);
 V c=chest-Fw*.185f;
 auto tailorForm=[&](F q,F u){
   F h=.5f-.5f*cosf(piA*u);
   F ends=powf(max(1e-8f,4*h*(1-h)),.176f);
   F drift=.117f*bend*(h-.38f)*(1-h);
   F w=(.863f-.236f*h)*ends*(1.f-.061f*sm(.562,.91,h));
   F depth=(.535f-.093f*h)*ends;
   return c+Vv*((h-.5f)*2.111f)+R*(width*w*sinf(q)+drift)+N*(depth*cosf(q));
 };
 bay::sheet([&](F u,F v){
   F q=piA*(u*2-1);
   V p=tailorForm(q,v);
   V dr=tailorForm(q+.007f,v)-tailorForm(q-.007f,v);
   V dv=tailorForm(q,min(1.f,v+.003f))-tailorForm(q,max(0.f,v-.003f));
   V n=v<=.0001f?-Vv:v>=.9999f?Vv:norm(cr(dr,dv));
   return Shape{p,n,q,.5f-.5f*cosf(piA*v)};
 },64,32,0xc16f3c,226,2);
}
// A brass loupe carried by the left hand. Its ring, lens reflections,
// magnified iris and handle occupy the same plane in the head frame.
V magnifier(Expression s,F look,F t){
 F r=s.size*s.r;
 F squint=hit(11.137f,11.284f,11.41f);
 s.mark(51,-41,24,5,-3,-3);
 s.mark(51,1,24,25-17*squint);
 s.mark(51,1,19,19-17*squint,0,0,.5,0xfffffc,.0065);
 s.mark(53+9*look,5+4*look,7,9-7*squint,0,0,.5,graphite,.0085);
 s.offsetY-=.034f;s.mouth(t<11.347?"gasp":"sly",.713,.691,4);
 V d=polar(s,-.336f-.033f*look,.143f-.031f*look);
 V C=s.H+d*(r*1.061f);
 V A=norm(cr(s.U,d)),B=cr(d,A);
 auto spot=[&](F x,F y,F z){return C+(A*x+B*y+d*z)*r;};
 // Shallow convex lens with an optically expanded eye painted inside it.
 bay::oval(C,A*(r*.348f),B*(r*.356f),d*(r*.038f),0xfff8ea,227,0,bay::flat);
 bay::oval(spot(.046+.077*look,-.078-.065*look,.039),A*(r*.088f),B*(r*.124f),d*(r*.012f),graphite,227,0,bay::flat);
 bay::sheet([&](F u,F v){
   F q=u*2*piA,p=v*2*piA;
   V out=A*cosf(q)+B*sinf(q),n=out*cosf(p)+d*sinf(p);
   return Shape{C+(out*.363f+n*.045f)*r,n,q,p};
 },62,16,0xeeb348,228,bay::coat,.017f*r);
 for(F a:{.74f,1.22f})
   bay::stroke([&](F u){F x=a+(a<1?.303f:.814f)*u;return spot(.291f*cosf(x),.291f*sinf(x),.054);},.023*r,0xffffff,12,.62);
 V start=spot(-.234,-.268,0),grip=spot(-.731,-.848,0);
 bay::loft({{start,.059f*r,.059f*r},{grip,.075f*r,.075f*r}},d,0x88512a,229,.024f*r,4);

 return grip;
}
}
