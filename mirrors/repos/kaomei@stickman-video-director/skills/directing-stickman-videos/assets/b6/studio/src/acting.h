// Hand-inked features on a sphere. Each mark is a curved, tapered strip.
// Distances are expressed in pen units so close-ups don't require a sprite sheet.
struct Expression {
 V H,R,U,N,axis; F recess;
 F size,r,scaleX,scaleY,offsetX,offsetY;
 unsigned ink=0x281f2a;
 Expression(V h,V rightAxis,V up,V normal,F sz,F radius,F yaw=0,F pitch=0,F inset=0,bool tailor=false){
   axis=normal;recess=inset;H=h-normal*(inset*sz);size=sz;r=radius;
   R=rightAxis*cosf(yaw)-normal*sinf(yaw);
   V A=normal*cosf(yaw)+rightAxis*sinf(yaw);
   N=A*cosf(pitch)+up*sinf(pitch);U=up*cosf(pitch)-A*sinf(pitch);
   scaleX=tailor?.00312f:.00236f;scaleY=tailor?.00319f:.00235f;
   offsetX=tailor?.031f:-.017f;offsetY=tailor?.014f:.004f;
   if(tailor)ink=0x211825;
 }
 Vertex xy(F x,F y,F d,unsigned color){
   F a=(x*scaleX+offsetX)/r,b=(offsetY-y*scaleY)/r;
   V n=R*a+U*b+N*sqrtf(max(.001f,1-a*a-b*b));
   V pen=n*(r+d);
   if(recess>0){
     F nearPlane=recess+.002f+d, tangency=nearPlane-dot(axis,pen);
     pen=pen+axis*(.5f*(tangency+sqrtf(tangency*tangency+.000021f)));
   }
   return {H+pen*size,n,0xbc000000u|color,12,x/400.f,y/400.f};
 }
 // signed curve through left end, midpoint and right end, with pressure at the belly
 void mark(F x,F y,F w,F h,F curve=0,F rise=0,F taper=.5f,unsigned color=0,F depth=.0045f){
   if(h<.06||w<.1)return;
   if(!color)color=ink;
   int across=w>19?18:12,along=1+int(h/6);
   Vertex a[12],b[12];
   for(int i=0;i<=across;i++){
     F q=-cosf(piA*i/across),v=max(0.f,1.f-q*q);
     F thick=h*sqrtf(v)*((1-taper)+taper*sqrtf(v))*(1.f-.044f*q);
     F center=y+rise*q+curve*v;
     for(int j=0;j<=along;j++){
       b[j]=xy(x+w*q,center+thick*(2.f*j/along-1),depth,color);
       if(i&&j){
         verts.push_back(a[j-1]);verts.push_back(b[j-1]);verts.push_back(b[j]);
         verts.push_back(b[j]);verts.push_back(a[j]);verts.push_back(a[j-1]);
       }
     }
     for(int j=0;j<=along;j++)a[j]=b[j];
   }
 }
 void eyes(string mood,F open,F look,F down,F raise,F skew,F punch,F span=34.f,F scale=1.f){
   bool wide=mood=="doubt"||mood=="smile"||mood=="gasp"||mood=="idea";
   bool happy=mood=="tip"||mood=="laugh"||mood=="proud";
   for(int s:{-1,1}){
     F cx=s*span,y=0,arc=(mood=="sly"?4.6f:mood=="doubt"?-6:1)*(-s);
     F lift=(wide?-51.f:-37.f)-raise*.815f-s*skew;
     if(mood=="doubt")lift+=s*6;
     if(mood=="dry"){lift-=2.9f;arc=-s*.38f+1.55f;}
     if(mood=="strain")arc=-s*11;
     if(mood=="dry")mark(cx-.9f,lift,20.4f*scale,4.86f,-3.15f,arc+.61f*skew,.36f);
     else mark(cx-.9f,lift,22.7f*scale,5.97f,-4.32f,arc+.61f*skew,.76f);
     F op=sat(open+.07f*s*sm(.001,.21,open)*(1-sm(.6,.98,open)));
     if(happy||(mood=="wink"&&s==1)){
        mark(cx,y+5,22.8f,3.81f,-11.5f-punch*2.f,s*1.2f,-.47f);
     }else if(mood=="strain"){
        mark(cx,y-10,20,4.3f,1,s*-9.f,-.65f);
        mark(cx,y+7,20,4.3f,-.4f,s*8.f,-.65f);
     }else if(op<.12f){
        mark(cx,y,22.9f*scale,3.81f,-.2f,1.16f,-.95f);
     }else if(wide){
        F rx=scale*(mood=="idea"&&s>0?23:29.8f)+punch*1.9f;
        F ry=(31.9f+punch*2.1f)*op;
        mark(cx,y,rx,ry,0,.32f,0);
        mark(cx,y,rx-4.75f,max(.01f,ry-5.2f),0,.32f,0,0xfffdfc,.0062f);
        F ax=look*11.4f,ay=(down*11.3f-2)*op,rad=min(8.8f,max(.1f,ry-4.6f-abs(ay)));
        mark(cx+ax,y+ay,8.1f-.99f*punch,rad,0,0,0,ink,.0081f);
     }else{
        F lid=-10.9f*op;
        mark(cx+look*5.9f,lid+12.2f*op,11.3f,14.3f*op,0,0,0);
        mark(cx-.7f,lid,23.4f*scale,3.9f,-.9f,1.46f,-.88f,ink,.0063f);
     }
   }
 }
 void mouth(string mood,F grin,F jaw,F slip=0){
    F x=2.1f+slip;
    if(mood=="caught"){
      mark(x+8,51,22,7,-3,-5.6,.58f);
      mark(x+11,54.2,9.2,2.3,-1,-1.4,.39,0xc76063,.0066);
    }else if(mood=="doubt")mark(x,52,21,3.42f,-5,-2.1,-.48f);
    else if(mood=="gasp"||mood=="idea")mark(x,53,9.36+3.81*jaw,10.59+6.76*jaw,0,0,0);
    else if(mood=="flat")mark(x,44,10.9,4.54,0,.8,0);
    else if(mood=="strain"||mood=="teeth"){
       bool tense=mood=="strain";
       F arc=tense?-6.88f:1.53f;
       mark(x,53,45,13.1,arc,-1.28,-.64);
       mark(x,53,39,7.75,arc,-1.28,-.74,0xfffdfb,.0064);
       for(F i:{-1.f,0.f,1.f})mark(x+19*i,53+.85f*arc,1.65f,8.42f,0,0,-.86,ink,.0079);
    }else if(mood=="laugh"||mood=="proud"||mood=="grin"){
       bool laugh=mood=="laugh";
       F w=38+6.9*grin,h=(laugh?16:10)+jaw*6,mid=(laugh?35:39)+h;
       F bend=8.f+jaw*3.f;
       mark(x,mid-bend,w,h,bend,-3,.91);
       if(!laugh)mark(x,mid-bend,w-8,h-4.83,bend,-2.4,1.,0xfffcf6,.0065);
       else{
         mark(x,mid+h*.50f,18.f+4.68f*jaw,h*.33f,-.86,-1,.54,0xc64854,.0065);
         mark(x,mid-h*.65f-5.74f,30,4.1,2.9,-1.91,-.33,0xfff9ee,.0066);
       }
    }else{
       F slant=mood=="sly"?-4.7f:-2.97f;
       mark(x,(mood=="smile"?46:39)-4.2f*grin,19+8.21f*grin,4.2+2.77f*grin,8.88+1.7*grin,slant-.8f*grin,.98f);
    }
 }
};
F shut(F t,F peak,F hold=.063f){
 F dt=t-peak;
 return sm(-.048f,0.f,dt)*(1-sm(hold,hold+.049f,dt));
}
