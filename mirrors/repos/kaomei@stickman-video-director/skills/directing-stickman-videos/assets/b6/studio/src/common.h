#include <cstdint>
#include <map>
#include <string>
#include <cmath>
#include <cstdio>
#include <vector>
#include <cstdlib>
#include <algorithm>
#include <thread>
#include <atomic>
#include <chrono>
using namespace std;
using F=float;
const F piA=3.14159265f;
F sq(F x){return x*x;}
F sat(F x){return max(0.f,min(x,1.f));}
F sm(F a,F b,F x){x=sat((x-a)/(b-a));return x*x*(3-2*x);}
struct V {
 F x=0,y=0,z=0;
 F operator[](int i)const{return (&x)[i];}
 V operator+(V v)const{return {x+v.x,y+v.y,z+v.z};}
 V operator-(V v)const{return {x-v.x,y-v.y,z-v.z};}
 V operator-()const{return {-x,-y,-z};}
 V operator*(F t)const{return {x*t,y*t,z*t};}
 V operator*(V v)const{return {x*v.x,y*v.y,z*v.z};}
 V div(V v)const{return {x/v.x,y/v.y,z/v.z};}
};
const V X{1,0,0},Y{0,1,0},Z{0,0,1}, W{1,1,1};
V lo(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V hi(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cr(V a,V b){return {a.y*b.z-b.y*a.z,a.z*b.x-a.x*b.z,a.x*b.y-b.x*a.y};}
F len(V v){return sqrtf(dot(v,v));}
V norm(V v){return v*(1/max(1e-12f,len(v)));}
V lerp(V a,V b,F t){return a+(b-a)*t;}
V col(int i){V c=V{F(i>>16),F((i>>8)&255),F(i&255)}*(1.f/255);return c*c;}
thread_local unsigned seed;
F rnd(){seed=seed*1664525+1013904223;return (seed>>8)*5.9604645e-8f;}
V sphere(){F a=rnd()*2*piA,z=rnd()*2-1,r=sqrtf(1-z*z);return {r*cosf(a),r*sinf(a),z};}
enum {MAT,INK,CEL,GOLD,STEEL,WOOD,PAPER,WEB,GLASS,LEAF,THREAD,GLOW,FACE};
struct Mat{int c=0xffffff,kind=MAT;};
const Mat ink={0x291c27,INK},gold={0xe89a30,GOLD},sun={0xffcf57,GOLD},chrome={0xabb9ce,STEEL};

const V rightward=X, front={0,-1,0};
struct Vertex{V p,n;unsigned color;int kind;float u,v;};
static_assert(sizeof(Vertex)==40);
vector<Vertex> verts;
void tri(V p,V a,V b,Mat m,V n={},V j={},V k={}){
 if(dot(n,n)<1e-11)n=j=k=norm(cr(a-p,b-p));
 for(auto v:{Vertex{p,n,(unsigned)m.c,m.kind},Vertex{a,j,(unsigned)m.c,m.kind},Vertex{b,k,(unsigned)m.c,m.kind}})verts.push_back(v);
}
void quad(V a,V b,V c,V d,Mat m){tri(a,b,c,m);tri(a,c,d,m);}
void line(V a,V b,F r,Mat m);
void orb(V p,F r,Mat m);
void ball(V p,V r,Mat m);
void bow(V a,V b,V c,F r,Mat m,int n=14,F taper=0){
 V p=a;for(int i=1;i<=n;i++){F t=F(i)/n;V q=lerp(lerp(a,b,t),lerp(b,c,t),t);line(p,q,r*(1-t*taper),m);p=q;}
}
void box(V p,V s,Mat m,V u=X,V v=Y,V w=Z,F r=0){
 V a=u*(s.x*.5f-r),b=v*(s.y*.5f-r),c=w*(s.z*.5f-r);
 for(int i=0;i<3;i++){
  for(float sign:{-1.f,1.f}){V q=p+(c+w*r)*sign;quad(q-a-b,q+a-b,q+a+b,q-a+b,m);}
  if(r>0)for(float l:{-1.f,1.f})for(float k:{-1.f,1.f})line(p+a*l+b*k-c,p+a*l+b*k+c,r,m);
  swap(a,b);swap(b,c);swap(u,v);swap(v,w);
 }
}
void cyl(V p,V q,F r,F R,Mat m,int N=36){
 V d=norm(q-p),u=norm(cr(d,fabsf(d.z)>.9f?X:Z)),v=cr(u,d);
 for(int i=0;i<N;i++){
  F a=2*piA*i/N,b=2*piA*(i+1)/N;
  V x=u*cosf(a)+v*sinf(a),y=u*cosf(b)+v*sinf(b),A=p+x*r,B=p+y*r,C=q+y*R,D=q+x*R;
  V f=norm(x+d*((r-R)/len(q-p))),g=norm(y+d*((r-R)/len(q-p)));
  tri(A,B,C,m,f,g,g);tri(A,C,D,m,f,g,f);tri(p,A,B,m);tri(q,C,D,m);
 }
}
void loop(V p,V u,V v,F r,Mat m,int N=48){
 V a=p+u;for(int i=1;i<=N;i++){F t=2*piA*i/N;V b=p+u*cosf(t)+v*sinf(t);line(a,b,r,m);a=b;}
}

void line(V a,V b,F r,Mat m){
 if(len(a-b)<.000001f)return;
 V d=norm(b-a),u=norm(cr(d,abs(d.z)>.91?X:Z)),v=cr(u,d);
 V prev=u; int count=r>.033?10:6;
 for(int i=1;i<=count;++i){
 F t=i*2*piA/count;V cur=u*cosf(t)+v*sinf(t);
 tri(a+prev*r,a+cur*r,b+cur*r,m,prev,cur,cur);tri(a+prev*r,b+cur*r,b+prev*r,m,prev,cur,prev);
 tri(a,a+prev*r,a+cur*r,m);tri(b,b+prev*r,b+cur*r,m);prev=cur;}
}
void ball(V p,V r,Mat m){
 int N=r.x>.15||m.kind==37||m.kind==38?24:12;V last[26];
 for(int i=0;i<=N/2;i++){F t=i*2*piA/N; V left={};
 for(int j=0;j<=N;j++){F g=j*2*piA/N;V h={sinf(t)*cosf(g),sinf(t)*sinf(g),cosf(t)};
 if(i&&j){V a=left,b=last[j-1],c=last[j]; tri(p+a*r,p+b*r,p+c*r,m,a,b,c);tri(p+a*r,p+c*r,p+h*r,m,a,c,h);}
 left=h;}
 for(int j=0;j<=N;j++){F g=j*2*piA/N;last[j]={sinf(t)*cosf(g),sinf(t)*sinf(g),cosf(t)};}
 }}
void orb(V p,F r,Mat m){ball(p,W*r,m);}
