#include "common.h"
struct Q {float x,y,z,w;};
Q vec(V a,F w){return Q{a.x,a.y,a.z,w};}
struct Cam{Q eye,fw,rt,up,center,light,lr,lu,ctl;};
int width=540,height=960,aa=1;float timeS;
map<string,int> tex;
void sprite(string name,V p,V u,V v,F w,F h,F rad=0,F px=.5,F py=.5){
 if(!tex.count(name)){fprintf(stderr,"missing %s\n",name.c_str());exit(5);}
 int k=(name.rfind("set_",0)==0?200:100)+tex[name];
 F c=cosf(rad),s=sinf(rad);V R=u*c+v*s,U=v*c-u*s,N=norm(cr(u,v));
 auto add=[&](F x,F y){verts.push_back({p+R*(w*(x-px))+U*(h*(py-y)),N,0xffffff,k,x,y});};
 add(0,0);add(1,0);add(1,1);add(1,1);add(0,1);add(0,0);
}
Cam cam; V fwd,screenR,screenU,eye,aim;
void lens(V target,V e,F wide,F dof=.014,F light=1,F rol=0,F focal=0,F span=12){
 eye=e; aim=target;V d=norm(target-e);F z=len(target-e);V U=norm(cr(d,Z)),Vv=cr(U,d);screenR=U*cosf(rol)+Vv*sinf(rol);screenU=cr(screenR,d);fwd=d;
 V L=norm({-.52f,.57f,1.f}),A=norm(cr(L,Z)),B=cr(A,L);
 cam={vec(e,timeS),vec(d,focal?focal:z),vec(screenR,z*2/wide),vec(screenU,z*2/wide*9/16),vec(target,light),vec(L,0),vec(A*(1/span),0),vec(B*(1/span),0),Q{dof,0,0,.020f/span}};
}
// Local coordinates on a round skull, with a tilted eye line. Eyebrows,
 // irises and mouths use one common 3D frame so the far eye can turn out of sight.
void inkShell(string name,V H,V R,V U,V N,F size,F yaw,F pitch,F relief,F dx=0,F dy=0,F sx=1,F sy=1,F r=.321f,F recess=.158f,bool wide=false,F part=0.f){
 const int cols=part>0?36:16,rows=part>0?20:12;
 const F cs=cosf(yaw),sn=sinf(yaw),cp=cosf(pitch),sp=sinf(pitch);
 const V A=R*cs-N*sn,B=N*cs+R*sn,C=B*cp+U*sp,D=U*cp-B*sp;
 const int key=tex.at(name)+100;

 auto mark=[&](int i,int j){
  F a=.5f+.5f*(i/float(cols)-.5f),b=.55f+.49f*(j/float(rows)-.5f);
  if(wide){a=.54f+.768f*(i/float(cols)-.5f);b=.5f+.72f*(j/float(rows)-.5f);}
  F x=((a-.5f)*sx+dx)/r,y=(((wide?.5f:.55f)-b)*sy+dy)/r;
  if(part>0) x+=part*std::clamp((a-.49f)/.035f,-1.f,1.f)*sm(.671f,.599f,b)/r;
  V dir=A*x+D*y+C*sqrtf(max(.001f,1.f-x*x-y*y));
  V p=H+(dir*(r+relief)-N*recess)*size;
  verts.push_back({p,dir,0xffffff,key,a,b});
 };
 for(int i=0;i<cols;i++)for(int j=0;j<rows;j++){
  mark(i,j);mark(i+1,j);mark(i+1,j+1);
  mark(i+1,j+1);mark(i,j+1);mark(i,j);
 }
}

#include "nib.h"
#include "scene.h"
#include "world.h"
#include "market.h"
#ifdef _WIN32
#define PUB extern "C" __declspec(dllexport)
#else
#define PUB extern "C" __attribute__((visibility("default")))
#endif
PUB void texture_id(const char* name,int i) {tex[name]=i;}
PUB int prepare(int story,float t){
  verts.clear(); seed=143; timeS=t;
  if(story==0){build(t);witnesses();} else world(story,t);
  cam.ctl.y=story;
  // Keep a fixed world-space key as the camera moves around the boat.
  // The boom, sails, rope and character cast through the same depth pass.
  if(story==2 && t<17.817f){
    V L=norm({1.057f,-.496f,1.f}),R=norm(cr(L,Z)),U=cr(R,L);
    F inv=len(V{cam.lr.x,cam.lr.y,cam.lr.z});
    cam.light=vec(L,0);cam.lr=vec(R*inv,0);cam.lu=vec(U*inv,0);
  }
  return (int)verts.size();
}
PUB void* geometry(){return verts.data();}
PUB void* camera(){return &cam;}

#include "b6.h"
